---
assunto: geoespacial-e-localizacao
topico: antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais
resumo: "Síntese de decisão do assunto: erros geoespaciais recorrentes que passam em teste e quebram em produção, critérios para escolher entre extensão espacial do banco, células como chave e motor especializado, para construir ou contratar geocodificação, rotas e mapa base, e como verificar correção em cálculo aproximado."
quando_ler: "ao revisar ou desenhar qualquer sistema que guarda, calcula ou exibe posição, ao escolher componente espacial ou fornecedor de geocodificação/rotas/mapa, e ao escrever testes de código geoespacial"
relacionados: [geoespacial-e-localizacao/01-fundamentos-de-dados-geoespaciais, geoespacial-e-localizacao/03-sistemas-de-referencia-de-coordenadas-e-projecoes, geoespacial-e-localizacao/04-distancia-e-geometria-na-esfera-e-no-plano, geoespacial-e-localizacao/05-predicados-e-operacoes-espaciais, geoespacial-e-localizacao/06-indexacao-espacial-por-arvores, geoespacial-e-localizacao/07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco, geoespacial-e-localizacao/11-modelagem-e-normalizacao-de-enderecos, geoespacial-e-localizacao/12-geocodificacao-direta-e-reversa, geoespacial-e-localizacao/15-tempo-de-deslocamento-matrizes-e-isocronas, geoespacial-e-localizacao/17-fontes-de-posicao-e-exatidao, geoespacial-e-localizacao/20-armazenamento-e-analise-de-trajetorias, geoespacial-e-localizacao/23-agregacao-espacial-para-visualizacao, geoespacial-e-localizacao/24-privacidade-de-dados-de-localizacao, testes-e-qualidade, custo-e-eficiencia, integracao-e-legado, resiliencia-e-tolerancia-a-falhas, decisoes-e-documentacao]
---
# Antipadrões e critérios de escolha em sistemas geoespaciais

Este tópico não reexplica as técnicas: aponta, para cada erro, o tópico que o previne, e fixa os critérios de decisão. Estratégia geral de teste: [testes-e-qualidade](../testes-e-qualidade/). Custo e negociação com fornecedores em geral: [custo-e-eficiencia](../custo-e-eficiencia/). Integração e resiliência com terceiros: [integracao-e-legado](../integracao-e-legado/) e [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/). Registro da decisão tomada: [decisoes-e-documentacao](../decisoes-e-documentacao/).

## Conceitos

**Por que erro geoespacial é silencioso.** Quase todo dado de posição é um par de números decimais. Qualquer par de números é aceito por qualquer função, e o resultado também é um número plausível. Latitude e longitude trocadas, grau tratado como metro ou sistema de referência errado produzem saída sem exceção, sem tipo violado e sem falha de teste que use poucos pontos "comuns". O defeito só aparece quando um dado cai perto de um limite (linha de mudança de data, polos, borda de célula, fronteira de polígono), em outra latitude, em outro país ou em volume.

**Três famílias de erro.**
1. *Erro de representação*: o dado não diz o que é (ordem dos eixos, sistema de referência, unidade, exatidão, precisão falsa). Previne-se nos tipos e no esquema ([01](./01-fundamentos-de-dados-geoespaciais.md), [03](./03-sistemas-de-referencia-de-coordenadas-e-projecoes.md)).
2. *Erro de modelo*: a abstração usada não corresponde à pergunta (linha reta como tempo de viagem, caixa envolvente como resposta, endereço como ponto, contagem bruta como densidade). Previne-se escolhendo a operação certa ([04](./04-distancia-e-geometria-na-esfera-e-no-plano.md), [05](./05-predicados-e-operacoes-espaciais.md), [15](./15-tempo-de-deslocamento-matrizes-e-isocronas.md), [23](./23-agregacao-espacial-para-visualizacao.md)).
3. *Erro de escolha de componente*: o componente certo para o problema errado (motor especializado sem necessidade, ou extensão do banco além do limite, ou fornecedor cujos termos proíbem o uso). Previne-se com os critérios da seção Decisões.

**Aproximação não é erro, desde que declarada.** Distância esférica, simplificação de geometria, células no lugar de polígonos e posição de dispositivo têm erro intrínseco. O defeito é não saber a ordem de grandeza do erro, ou usar a aproximação onde a decisão de negócio é sensível a ela. A tolerância aceitável é requisito, definido antes do código.

**Verificar sistema espacial** significa: (a) conjunto de casos de borda geográficos fixos, (b) asserções com tolerância calculada a partir do erro esperado, (c) propriedades invariantes verificadas em entradas geradas, (d) conjuntos de referência com resposta conhecida para medir qualidade de geocodificação, rota e casamento com o mapa.

## Regras

### Representação
1. **DEVE** fixar uma convenção única de ordem dos eixos no limite do sistema (longitude, latitude é a de formatos de intercâmbio abertos) e usar tipo ou nome de campo que impeça a troca. Porque: a troca é aceita por toda função, e para a maior parte do globo ainda produz um ponto válido, sem erro.
2. **DEVE** persistir o sistema de referência junto de cada coordenada (coluna tipada ou campo explícito) e rejeitar dado sem ele. Porque: o sistema implícito vira suposição de quem lê, e a conversão errada desloca pontos por centenas de metros ou mais, sem sinal.
3. **DEVE** validar faixa na entrada: latitude em [-90, 90], longitude em [-180, 180] (ou normalizada), rejeitando `NaN`, infinito e o par (0, 0) quando ele significar "sem dado". Porque: coordenada zerada por falha de captura aparece como ponto válido no oceano.
4. **DEVE** registrar, junto do dado de posição, a origem e a exatidão (raio de incerteza ou nível do resultado de geocodificação) quando a decisão depender dela ([17](./17-fontes-de-posicao-e-exatidao.md)). Porque: coordenada sem incerteza é tratada como exata e alimenta decisões que ela não sustenta.
5. **DEVE** distinguir endereço de posição: endereço é identificador textual com semântica variável; posição é medida ou estimativa. Guardar os dois, com a relação entre eles (método, nível de exatidão, data) ([11](./11-modelagem-e-normalizacao-de-enderecos.md), [12](./12-geocodificacao-direta-e-reversa.md)). Porque: um endereço não prende o destinatário a um ponto (caixa postal, entrada de serviço, propriedade rural com acesso longo), e códigos postais podem cobrir de poucos a centenas de milhares de pessoas.
6. **DEVERIA** limitar a precisão armazenada ao que a fonte sustenta (a literatura de intercâmbio aberto aponta seis casas decimais em graus, cerca de 10 cm, como já além da exatidão de posicionamento comum). Porque: precisão máxima sem fonte que a justifique transmite falsa exatidão, aumenta armazenamento e, em dado de pessoas, amplia risco de privacidade ([24](./24-privacidade-de-dados-de-localizacao.md)).
7. **EVITAR** guardar histórico de posições em precisão máxima, taxa máxima e retenção indefinida sem requisito que o exija. Porque: custo cresce com volume e precisão, e o valor analítico quase sempre se mantém com resolução reduzida e agregação por janela ([20](./20-armazenamento-e-analise-de-trajetorias.md)).

### Cálculo
8. **DEVE** medir distância e área com função que conheça a unidade: tipo geodésico, ou sistema projetado adequado à região, nunca diferença de graus tratada como distância. Porque: o grau de longitude encolhe com a latitude, e a "distância em graus" parece plausível mas não corresponde a nenhuma medida real ([04](./04-distancia-e-geometria-na-esfera-e-no-plano.md)).
9. **DEVE** tratar o modelo esférico como aproximação com erro da ordem de décimos de por cento (até cerca de 0,5 % em casos desfavoráveis) e decidir, por requisito, se isso basta. Porque: para entrega urbana basta, para cobrança por trecho, demarcação legal ou aviação pode não bastar.
10. **DEVE** usar índice espacial próprio (árvore ou grade) em campos de posição; índice comum (B-tree) sobre latitude e longitude separadas **NÃO DEVE** ser a base de consulta por área ou proximidade. Porque: um índice unidimensional só filtra um eixo, devolve faixa em vez de região e degrada com a densidade ([06](./06-indexacao-espacial-por-arvores.md)).
11. **DEVE** tratar a caixa envolvente como filtro grosseiro (primeira fase), seguida de teste exato ([05](./05-predicados-e-operacoes-espaciais.md)). Porque: a caixa de um polígono em L, de uma costa ou de uma rota cobre muita área que não pertence a ele.
12. **DEVE** tratar explicitamente a linha de mudança de data e os polos: dividir geometrias que a cruzam, ou usar tipo que a trate, e não calcular média nem mínimo/máximo de longitude de pontos que a atravessem. Porque: a média de 179° e −179° é 0°, no lado oposto do planeta, e uma caixa mínima ingênua cobre o mundo todo.
13. **DEVE** tratar tempo de viagem como resultado de grafo viário, com perfil de modo e, quando relevante, de horário, e **NÃO DEVE** estimá-lo por distância em linha reta multiplicada por velocidade fixa para decisões de promessa de prazo, preço ou alocação ([14](./14-grafos-viarios-e-calculo-de-rotas.md), [15](./15-tempo-de-deslocamento-matrizes-e-isocronas.md)). Porque: rios, vias de sentido único, retornos e barreiras fazem a razão rota/linha reta variar muito entre locais; use a linha reta apenas como filtro inicial de candidatos, nunca como resposta.
14. **DEVE** normalizar contagem por área, população ou exposição antes de exibir em mapa de calor ou coroplético, e escolher a unidade de agregação conscientemente ([23](./23-agregacao-espacial-para-visualizacao.md)). Porque: contagem bruta reproduz onde há mais gente ou mais sensores, não onde o fenômeno é mais intenso, e o resultado muda com o tamanho e a posição das células.
15. **DEVERIA** tratar células hierárquicas como aproximação: a pertinência a uma célula tem erro de borda, filhos não se encaixam exatamente no pai em algumas grades, e vizinhança por anéis de células não é círculo ([07](./07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco.md)). Porque: usada como resposta final em vez de filtro, produz exclusões e inclusões erradas na borda.

### Geocodificação e fornecedores
16. **DEVE** gravar com o resultado de geocodificação: nível de exatidão (rooftop, interpolado, via, centroide de CEP/bairro/cidade), pontuação de correspondência, fonte, versão e data. **DEVE** rejeitar ou marcar para revisão o que ficar abaixo do nível exigido pelo uso. Porque: o mesmo texto devolve ponto no telhado ou o centro da cidade, e ambos parecem coordenadas igualmente válidas.
17. **DEVE** ler e registrar, antes de escolher o fornecedor, os termos sobre armazenamento (prazo de cache, uso de identificador em vez de coordenada), exibição (obrigação de usar o mapa do próprio fornecedor, atribuição), uso em lote, uso em produto concorrente e limite de taxa. Porque: um desenho que persiste coordenadas por tempo indefinido ou mistura resultado de um fornecedor com mapa de outro pode violar contrato e só falha em auditoria ou em bloqueio.
18. **DEVERIA** isolar o fornecedor atrás de interface própria (entrada: endereço estruturado; saída: ponto + exatidão + fonte) e guardar o identificador do lugar do fornecedor separado da coordenada. Porque: troca de fornecedor, mudança de preço ou de termos deixa de reescrever o domínio.
19. **EVITAR** geocodificar em lote ou em tempo real em serviço público gratuito de comunidade. Porque: serviços mantidos por voluntários impõem taxa baixa (da ordem de uma requisição por segundo para todo o aplicativo), exigem cache e identificação e bloqueiam uso massivo.
20. **EVITAR** chamar fornecedor pago a cada renderização, a cada digitação ou a cada reprocessamento sem deduplicação e cache permitido. Porque: custo por chamada escala com tráfego e com laços, não com valor entregue.

### Verificação
21. **DEVE** manter um conjunto fixo de casos de borda geográficos (seção Exemplo) executado em toda mudança de código ou de dependência espacial. Porque: são os casos que passam nos testes por amostra comum e quebram em produção.
22. **DEVE** escrever asserções numéricas com tolerância derivada do erro esperado do método (metros para distância, grau para ângulo), nunca igualdade exata de ponto flutuante, e documentar a origem da tolerância. Porque: a mesma conta difere entre bibliotecas, ordens de operação e arquiteturas, e tolerância arbitrária esconde regressão ou gera falso alarme.
23. **DEVERIA** usar testes baseados em propriedades para geometria, com geradores que produzam deliberadamente valores de borda (±180°, ±90°, quase-polos, anéis degenerados, polígonos vazios, auto-interseções). Porque: a combinação de casos de borda é grande demais para lista manual, e o gerador encontra e reduz contraexemplo.
24. **DEVERIA** medir qualidade (geocodificação, rota, casamento com mapa, posição) contra conjunto de referência com resposta conhecida e relatar distribuição de erro (mediana, percentis altos, taxa de falha), não só média. Porque: o erro é de cauda longa, e a média esconde os casos que o usuário percebe.
25. **DEVERIA** repetir a verificação por região (latitude alta, hemisfério sul, país com convenção de endereço distinta) e não só na região do desenvolvedor. Porque: o código "funciona" onde foi testado.

## Decisões

### Onde guardar e consultar dado espacial

| Se | Faça | Senão |
|---|---|---|
| O banco já em uso tem extensão espacial madura, o volume cabe em um nó (ou em réplicas de leitura) e as consultas são por região, proximidade e junção com dado relacional | Use a extensão espacial do banco, com índice espacial, tipos com sistema de referência e testes de plano de execução | Avalie célula como chave ou motor especializado |
| A consulta dominante é "o que está na vizinhança desta célula" em escrita muito alta (posições de milhões de dispositivos), com precisão tolerante a erro de borda | Use célula hierárquica como chave de partição/índice, com filtro exato posterior quando a borda importar ([07](./07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco.md)) | Mantenha índice espacial do banco |
| Dado precisa de junção espacial pesada, topologia, raster ou operações geodésicas completas | Use a extensão espacial do banco (cobertura de funções) | Motor especializado só se o volume ou a latência o exigir |
| A escrita de posições excede o que o banco transacional sustenta, ou o padrão é série temporal por entidade | Separe: armazenamento temporal para a trajetória, banco espacial para a "última posição" e geometrias de referência ([19](./19-rastreamento-em-tempo-real-e-ingestao-de-posicoes.md), [20](./20-armazenamento-e-analise-de-trajetorias.md)) | Um único armazenamento |
| A consulta é por raio sobre poucos milhares de pontos | Varredura com filtro por caixa e cálculo exato; nenhum índice especial | Índice espacial |
| Precisa de busca por vizinhos mais próximos com recall ajustável em alta dimensão ou milhões de pontos com latência de milissegundos | Motor especializado ou índice aproximado, com teste de recall contra resposta exata ([08](./08-consultas-de-proximidade-e-vizinhos-mais-proximos.md)) | Índice espacial com ordenação por distância |
| Dado cobre região pequena e precisa de métrica plana e desempenho | Tipo planar com sistema projetado local | Tipo geodésico para escopo global |
| Dado é global, ou cruza fusos e a linha de mudança de data, e o conjunto de operações disponíveis cobre o caso | Tipo geodésico (esférico/elipsoidal) | Tipo planar projetado, dividindo geometrias que cruzam a linha |

Sinais de que a extensão do banco **deixou** de bastar: plano de execução com varredura sequencial apesar do índice; latência de escrita limitada por manutenção do índice; geometrias grandes que exigem subdivisão sistemática; carga de leitura espacial que compete com a transacional e não se resolve com réplica; necessidade de vizinhança aproximada em escala fora do que o índice suporta. Antes de trocar: subdividir geometrias grandes, manter estatísticas atualizadas, reordenar fisicamente a tabela pelo índice e medir.

### Construir ou contratar

| Componente | Contrate quando | Opere quando |
|---|---|---|
| Geocodificação | Volume baixo/médio, cobertura multi-país, qualidade de endereço sem equipe de dados, termos de armazenamento aceitáveis | Volume alto e estável, dado aberto de boa cobertura no país-alvo, necessidade de guardar resultado sem prazo, endereço próprio (base de clientes, condomínios) ou exigência de dado não sair da empresa ([12](./12-geocodificacao-direta-e-reversa.md)) |
| Rotas e matrizes | Poucos modos, tráfego em tempo real ou histórico é requisito, volume previsível por chamada | Modo ou regra própria (restrição de veículo, zona, balsa), volume alto de matrizes, necessidade de previsibilidade de custo e latência ([14](./14-grafos-viarios-e-calculo-de-rotas.md), [15](./15-tempo-de-deslocamento-matrizes-e-isocronas.md)) |
| Mapa base (tiles, estilo) | Interface com pouco tráfego, necessidade de cobertura global e atualização contínua | Tráfego alto (custo por visualização), estilo próprio, uso offline ou requisito de soberania de dados ([21](./21-tiles-de-mapa-vetoriais-e-raster.md), [22](./22-mapas-interativos-no-cliente.md)) |
| Dados de referência (limites, vias, pontos de interesse) | Licença permite o uso e a atualização está incluída | Dado aberto cobre o país, equipe sustenta o ciclo de atualização e a licença de compartilhamento é aceitável ([13](./13-dados-geograficos-de-referencia.md)) |

Critérios que pesam, em ordem prática:
1. **Termos de uso**: prazo de armazenamento de coordenada, obrigação de exibir apenas em mapa do fornecedor, atribuição, proibição de uso em lote ou para construir base concorrente, regras de compartilhamento de dado aberto derivado. É requisito eliminatório, não detalhe.
2. **Custo por chamada × volume projetado**, incluindo a chamada de reprocessamento, de reintento e de autocompletar. Modele o pior mês, não o médio.
3. **Limite de taxa e de cota** versus pico de demanda; sem limite adequado, exige fila e controle de vazão.
4. **Qualidade medida no seu próprio conjunto de referência** (seus endereços, suas regiões), não na amostra do fornecedor.
5. **Dependência**: o que muda se o preço, os termos ou a cobertura mudarem; custo de migração; se o identificador do fornecedor vaza para o seu domínio.
6. **Custo de operar**: atualização dos dados de base, capacidade, monitoramento da qualidade e pessoal. Operar sem equipe responsável pelos dados é pior que contratar.

Modo intermediário recomendado: contratar no início atrás de interface própria, medir volume e qualidade, e migrar o componente de maior custo quando o ponto de equilíbrio estiver evidente.

> Nota (posição minoritária): parte da prática defende começar sempre com motor especializado "porque vai crescer". A posição dominante, adotada aqui, é começar pela capacidade do banco já em uso e migrar com métrica, porque o custo operacional de um componente a mais é certo e o ganho é hipotético.

> Nota (posição minoritária): algumas equipes tratam coordenada como dado transitório de fornecedor e nunca a persistem, guardando só identificador. Funciona com termos restritivos, mas impede análise, join espacial offline e continuidade se o fornecedor sair. A posição dominante é persistir o que os termos permitem, ou geocodificar com fonte cujo termo permita.

## Checklist

**Ao planejar**
- [ ] Convenção de ordem dos eixos e sistema de referência definidos e documentados no contrato de dados.
- [ ] Exatidão requerida por caso de uso (metros) e tolerância de teste derivada dela.
- [ ] Tipo de dado espacial escolhido com sistema de referência obrigatório e faixa validada.
- [ ] Decidida a operação correta para cada pergunta (distância geodésica, rota, predicado exato) em vez da conveniente.
- [ ] Comparação entre extensão do banco, célula como chave e motor especializado registrada, com o volume e a latência medidos ou estimados.
- [ ] Para cada fornecedor candidato: termos de armazenamento, exibição, lote e concorrência lidos; custo no pior mês; limites de taxa; plano de saída.
- [ ] Retenção e resolução de histórico de posições definidas por requisito, com tratamento de privacidade.
- [ ] Conjunto de casos de borda e conjunto de referência de qualidade previstos como entregáveis.

**Ao revisar**
- [ ] Nenhuma função recebe latitude e longitude em ordem posicional ambígua sem tipo ou nome que a explicite.
- [ ] Nenhuma distância é calculada em graus; nenhuma média de longitude é feita sem tratar a linha de mudança de data.
- [ ] Toda consulta espacial usa índice espacial; plano de execução verificado em dados de volume realista.
- [ ] Caixa envolvente é filtro, não resultado; célula hierárquica é filtro quando a borda importa.
- [ ] Resultado de geocodificação guarda exatidão, pontuação, fonte e data; nível insuficiente é tratado.
- [ ] Endereço e posição são campos distintos; o ponto não substitui o endereço.
- [ ] Tempo de viagem vem de roteamento, ou o uso de linha reta está declarado como filtro.
- [ ] Mapa de calor normaliza por área ou população e declara a unidade de agregação.
- [ ] Asserções numéricas têm tolerância justificada; não há igualdade exata de ponto flutuante.
- [ ] Testes cobrem os casos de borda geográficos; há ao menos um teste de propriedade para geometria.
- [ ] O fornecedor está atrás de interface; chamadas têm cache permitido, deduplicação e limite de custo.
- [ ] Histórico de posições tem resolução, taxa e retenção justificadas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Pontos aparecem na costa da África, na Antártida ou no oceano; clientes "no mar" | Ordem de eixos trocada ou par zerado: tipo ou campo nomeado, validação de faixa, rejeitar (0, 0) |
| Mesmo ponto aparece deslocado dezenas a centenas de metros entre telas ou sistemas | Sistema de referência implícito ou misturado: coluna de sistema obrigatória, conversão explícita na fronteira |
| Busca "a até 5 km" devolve elipses achatadas ou resultados absurdos em latitudes altas | Distância em graus: usar função geodésica ou sistema projetado local, parâmetro em metros |
| Consulta por proximidade lenta, índice criado "em latitude e longitude" | Índice comum em duas colunas: trocar por índice espacial sobre o tipo de ponto |
| Resultado "está dentro da área" contém pontos fora do polígono | Caixa envolvente usada como resposta: segunda fase com predicado exato |
| Posição mostrada como "exata", fluxo toma decisão a 3 m de um limite com sinal de dispositivo de 30 m | Coordenada tratada como exata: carregar incerteza, decidir com margem ou zona de dúvida |
| Entrega "em casa" geocodificada no centro do bairro ou da cidade | Endereço tratado como posição ou resultado sem nível de exatidão: gravar o nível, rejeitar abaixo do mínimo, pedir confirmação do ponto |
| Promessa de prazo errada em rio, ponte, via expressa ou zona restrita | Linha reta como tempo de viagem: tempo por grafo viário com perfil, linha reta só como pré-filtro |
| Mapa de calor reproduz o mapa de população; regiões pequenas somem | Contagem bruta: normalizar por área ou exposição, testar tamanho de célula, declarar unidade |
| Rota ou área "dá a volta ao mundo" ao cruzar a linha de mudança de data | Geometria não dividida ou média de longitude: dividir na linha, usar tipo que a trate, testar ±180° |
| Cobrança de fornecedor 10 vezes acima do orçado | Chamada por digitação, sem cache, com reintento: deduplicar, cache dentro dos termos, limitar taxa, alerta de custo |
| Auditoria ou bloqueio de fornecedor por armazenar coordenadas ou exibir em outro mapa | Termos não lidos: guardar o permitido, interface própria, política por fornecedor |
| Tabela de posições com bilhões de linhas em precisão máxima, consultas lentas e custo alto | Histórico sem política: reduzir precisão e taxa, janelas, retenção e agregação ([20](./20-armazenamento-e-analise-de-trajetorias.md)) |
| Teste de distância usa `==` e quebra ao trocar de máquina ou biblioteca | Igualdade exata de ponto flutuante: tolerância derivada do erro do método |
| Todos os testes passam com pontos da capital do desenvolvedor | Falta de casos de borda: conjunto fixo (polos, ±180°, hemisfério sul, antimeridiano, vazio) |
| Polígono com anel invertido é interpretado como "o resto do mundo" | Ordem de anel não validada: normalizar orientação, validar e rejeitar polígono inválido |
| Motor especializado adotado e metade das consultas é junção com tabela relacional | Escolha sem requisito medido: reavaliar contra a capacidade espacial do banco |
| Base de células usada para decidir "dentro da cerca" regulatória | Aproximação onde a regra exige exatidão: célula como filtro, predicado exato na decisão |

## Exemplo agnóstico

### Casos de borda geográficos que todo conjunto de testes deve conter

```text
Categoria                 Entrada                                        Verifica
------------------------- ---------------------------------------------- --------------------------------------
Ordem de eixos            (lat=-23.55, lon=-46.63) vs. trocado           rejeição ou detecção; tipos distintos
Faixa                     lat=90.0001, lon=180.0001, NaN, inf, (0,0)    validação na fronteira
Linha de mudança de data  pontos em lon=179.9 e -179.9                  distância ~20 km, não ~40.000 km
                          polígono cruzando ±180                         dividido em duas partes; área correta
                          caixa envolvente com oeste > leste            interpretada como cruzando a linha
Polos                     lat=±90 com qualquer lon                       lon irrelevante; sem divisão por zero
                          polígono que contém um polo                    área, pertinência e orientação corretas
Equador e meridiano zero  lat=0, lon=0 como dado real e como "sem dado"  distinção explícita
Hemisfério sul/oeste      sinais negativos em tudo                       sem valor absoluto indevido
Latitude alta             lat=70 a 80                                    grau de lon ~ 10-40 km; "5 km" correto
Pontos coincidentes       a == b                                         distância 0, sem NaN
Antípodas                 a e oposto                                     distância ~ metade da circunferência
Pontos na borda           ponto no limite de polígono; na borda da célula resultado definido e documentado
Geometria degenerada      linha de 1 ponto, anel < 4 pontos, vazia       erro claro ou vazio tratado
                          polígono com autointerseção, anel invertido    inválido detectado, não calculado
                          coordenadas repetidas, buracos tocando borda   validação ou reparo explícitos
Precisão                  1e-9 de diferença, 1e9 m de coordenada         tolerância; sem perda catastrófica
Sistema de referência     mesmo ponto em dois sistemas                   deslocamento esperado; sem mistura
Unidade                   entrada em graus onde se espera metros         tipo rejeita ou converte explicitamente
Endereço                  CEP genérico, caixa postal, sem número         nível de exatidão rebaixado, não ponto exato
```

### Asserção com tolerância

```text
funcao distancia_correta(a, b, esperado_m, erro_relativo, erro_absoluto_m):
    d = distancia_geodesica(a, b)
    tol = max(erro_absoluto_m, esperado_m * erro_relativo)
    afirmar abs(d - esperado_m) <= tol

# erro_relativo vem do método (esférico vs. elipsoidal), documentado no teste;
# esperado_m vem de referência independente do código sob teste.
```

### Propriedades para geometria (gerador com valores de borda)

```text
gerador ponto():      mistura de (aleatório, polos, ±180, 0, quase-limites ± epsilon)
gerador poligono():   anéis válidos, quase-degenerados, que cruzam ±180, que contêm polos

propriedade 1  simetria:          dist(a, b) == dist(b, a)
propriedade 2  identidade:        dist(a, a) == 0
propriedade 3  desigualdade:      dist(a, c) <= dist(a, b) + dist(b, c) + tolerância
propriedade 4  periodicidade:     resultado inalterado ao somar 360° à longitude de qualquer ponto
propriedade 5  idempotência:      normalizar(normalizar(g)) == normalizar(g)
propriedade 6  filtro ⊇ exato:    todo ponto que passa no predicado exato passa na caixa envolvente
propriedade 7  consistência:      índice espacial e varredura completa devolvem o mesmo conjunto
propriedade 8  ida e volta:       converter sistema A -> B -> A, erro <= tolerância
propriedade 9  área não negativa; área(união) <= soma das áreas; divisão na linha preserva a área total
propriedade 10 vizinhança:        resposta aproximada (célula) contém a resposta exata ± margem declarada
```

### Conjunto de referência de qualidade (geocodificação)

```text
conjunto = lista de (endereço_de_entrada, ponto_verdadeiro, nível_esperado, região)

para cada fornecedor candidato:
    para cada item:
        r = geocodificar(item.endereço)
        erro_m = distancia_geodesica(r.ponto, item.ponto_verdadeiro)
        registrar (erro_m, r.nível, r.pontuação, item.região)
    relatar por região e por nível:
        taxa de falha, taxa de nível abaixo do exigido,
        erro mediano, p90, p99
    escolher o que atende o requisito na pior região relevante, não na média
```

### Decisão de escolha registrada

```text
Decisão:        guardar posição de entidades móveis
Requisito:      consulta "entidades a até R metros", 50.000 escritas/s, p95 < 100 ms
Alternativas:   (A) extensão espacial do banco  (B) célula como chave  (C) motor especializado
Medido:         A sustenta N escritas/s com índice; B sustenta M; C sustenta K
Termos:         onde aplicável: prazo de cache, exibição, taxa, custo no pior mês
Decisão final:  <alternativa>, com gatilho de reavaliação (ex.: p95 > X ou escrita > Y)
```

## Referências

**Livros**
- Regina Obe e Leo Hsu, *PostGIS in Action* (3ª edição), cap. 2 "Spatial data types" — https://livebook.manning.com/book/postgis-in-action-third-edition/chapter-2/v-6 — embasa: tipos geométricos nativos do banco têm quase nenhum suporte funcional para uso geográfico; organização do capítulo em SRID, geometria e geografia (trecho de amostra; o texto sobre a escolha geometria versus geografia não está no trecho aberto, e essa regra é confirmada pelas fontes de documentação abaixo). Página do livro: https://www.manning.com/books/postgis-in-action-third-edition — embasa: escopo (tipos, consultas, otimização, simplificação de geometria).
- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 1 e 11 — https://dataintensive.net/ (página oficial, sem o texto dos capítulos; livro não aberto: citado por conhecimento consolidado) — embasa: escolher sistemas por requisitos e trade-offs, não por moda, e tratar dados derivados (índices, caches) como redundância com custo de manutenção; a regra é reforçada pela documentação do PostGIS acima.

**Artigos/papers**
- H. Butler et al., *RFC 7946: The GeoJSON Format* — https://www.rfc-editor.org/rfc/rfc7946 — embasa: ordem longitude-latitude, WGS 84 como único sistema, corte de geometria na linha de mudança de data, caixa envolvente cruzando a linha (oeste maior que leste), caixa com polo, seis casas decimais ≈ 10 cm, regra da mão direita, proibição de latitude fora de ±90.

**Blogs**
- Michael Tandy, *Falsehoods programmers believe about addresses* — https://www.mjt.me.uk/posts/falsehoods-programmers-believe-about-addresses/ — embasa: endereço não é posição, código postal cobre áreas muito diferentes, numeração e nomes de rua ambíguos, dados de endereço desatualizados, endereços sem número ou código postal.
- Paul Ramsey, blog (cleverelephant.ca), *WKB EMPTY* — http://blog.cleverelephant.ca/ — embasa: geometria vazia é caso de borda real com tratamento divergente entre sistemas (a página principal listava o post de 2025; aberta a página inicial, não o post).
- Uber Engineering, *H3: Uber's Hexagonal Hierarchical Spatial Index* — https://www.uber.com/blog/h3/ — embasa: células como aproximação (pentágonos, filhos não encaixam exatamente, vizinhança por anéis aproxima círculo), distorção de área na projeção plana, agregação por célula para custo de análise.
- Hypothesis (documentação) — https://hypothesis.readthedocs.io/en/latest/ — embasa: definição de teste baseado em propriedades (a página aberta não detalha redução de contraexemplo).

**Sites/guias de referência**
- PostGIS, documentação, *Using PostGIS: Data Management and Queries* — https://postgis.net/docs/using_postgis_dbmanagement.html — embasa: geometria (plano, mais funções, mais rápida) versus geografia (esfera/elipsoide, menos funções, mais custo); distância em graus sem significado; unidade em metros no tipo geodésico; subdivisão de geometrias grandes; arcos maiores que 180 graus não modelados.
- PostGIS, FAQ *geometry or geography* — https://postgis.net/documentation/faq/geometry-or-geography/ — embasa: geografia para dado de extensão global, geometria para dado em sistema plano, subconjunto de funções e custo de cálculo no esferoide.
- PostGIS, documentação, *Performance tips* — https://postgis.net/docs/performance_tips.html — embasa: caixa envolvente em coluna própria para filtro, estatísticas após carga em massa, reordenação física pelo índice, custo de conversão de dimensões.
- Movable Type Scripts, *Calculate distance, bearing and more between latitude/longitude points* — https://www.movable-type.co.uk/scripts/latlong.html — embasa: erro do modelo esférico tipicamente até 0,3 % (até ~0,55 %), normalização de longitude, cuidados perto de polos e linha de mudança de data, alternativa elipsoidal para exatidão milimétrica.
- OpenStreetMap Foundation, *Nominatim Usage Policy* — https://operations.osmfoundation.org/policies/nominatim/ — embasa: limite de uma requisição por segundo por aplicativo, identificação obrigatória, cache, desencorajamento de geocodificação em lote, atribuição e compartilhamento pela mesma licença.
