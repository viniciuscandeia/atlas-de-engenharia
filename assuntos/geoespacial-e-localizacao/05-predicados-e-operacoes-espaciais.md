---
assunto: geoespacial-e-localizacao
topico: predicados-e-operacoes-espaciais
resumo: "Relações topológicas (DE-9IM), operações construtivas, ponto em polígono, simplificação, robustez numérica e custo de geometrias com muitos vértices."
quando_ler: "ao escolher qual relação espacial responde a uma pergunta de negócio, ao tratar pontos sobre a fronteira, ao simplificar geometrias ou ao investigar testes lentos ou inconsistentes contra polígonos grandes"
relacionados: [geoespacial-e-localizacao/01-fundamentos-de-dados-geoespaciais, geoespacial-e-localizacao/02-modelos-de-dados-geograficos, geoespacial-e-localizacao/03-sistemas-de-referencia-de-coordenadas-e-projecoes, geoespacial-e-localizacao/04-distancia-e-geometria-na-esfera-e-no-plano, geoespacial-e-localizacao/06-indexacao-espacial-por-arvores, geoespacial-e-localizacao/09-cercas-geograficas, geoespacial-e-localizacao/10-juncoes-espaciais-e-particionamento-espacial, geoespacial-e-localizacao/21-tiles-de-mapa-vetoriais-e-raster, geoespacial-e-localizacao/25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais]
---
# Predicados e operações espaciais

## Conceitos

**Predicado espacial** é uma função booleana sobre duas geometrias (interseciona, contém, toca, cruza, sobrepõe, é disjunta). **Operação construtiva** devolve uma geometria nova (buffer, união, interseção, diferença, envoltória convexa, centroide, ponto garantido no interior). Os dois grupos operam em plano cartesiano: geometrias em coordenadas geográficas (graus) são tratadas como se fossem planas, e o resultado só é fisicamente correto em escala local ou após projeção adequada (ver [03](./03-sistemas-de-referencia-de-coordenadas-e-projecoes.md) e [04](./04-distancia-e-geometria-na-esfera-e-no-plano.md)). Índices que aceleram esses predicados estão em [06](./06-indexacao-espacial-por-arvores.md); monitoramento de entrada e saída de áreas está em [09](./09-cercas-geograficas.md); generalização por zoom para tiles está em [21](./21-tiles-de-mapa-vetoriais-e-raster.md). Este tópico não os explica.

### Interior, fronteira e exterior

Toda relação topológica é definida sobre três conjuntos de pontos de cada geometria:

| Tipo | Interior | Fronteira | Exterior |
|---|---|---|---|
| Ponto | o próprio ponto | vazia | todo o resto |
| Linha aberta | linha sem as extremidades | as duas extremidades | todo o resto |
| Linha fechada (anel) | a linha toda | vazia | todo o resto |
| Multilinha | união dos interiores, mais extremidades compartilhadas por número par de partes | pontos que são extremidade de número ímpar de partes | todo o resto |
| Polígono | área dentro dos anéis | os anéis (casca e furos) | todo o resto |

Consequência central: **um polígono não contém a própria fronteira**. Uma linha que repousa inteira sobre a borda de um polígono não está "contida" nele no sentido estrito, embora esteja "coberta" por ele.

### Matriz de interseção de nove células (DE-9IM)

A matriz compara (interior, fronteira, exterior) de A com (interior, fronteira, exterior) de B. Cada célula guarda a **dimensão** da interseção: `F` (vazia), `0` (pontos), `1` (linhas), `2` (áreas). Lida por linhas, forma uma cadeia de 9 caracteres na ordem interior-interior, interior-fronteira, interior-exterior, fronteira-interior, fronteira-fronteira, fronteira-exterior, exterior-interior, exterior-fronteira, exterior-exterior; a posição define o significado. **Máscaras** usam `T` (qualquer dimensão não vazia), `F`, `*` (indiferente) e dígitos.

| Predicado | Máscara (A em relação a B) | Significado operacional |
|---|---|---|
| Interseciona | qualquer das 4 células interior/fronteira cruzadas não vazia (`T********`, `*T*******`, `***T*****`, `****T****`) | compartilham ao menos um ponto; é a negação de disjunto |
| Disjunto | `FF*FF****` | nenhum ponto em comum |
| Toca | `FT*******`, `F**T*****` ou `F***T****` | só as fronteiras se encontram; interiores não se intersecionam |
| Dentro (within) | `T*F**F***` | interiores se intersecionam e nenhum ponto de A está no exterior de B; A não pode estar apenas na fronteira de B |
| Contém | `T*****FF*` | transposta de dentro |
| Cobre | `T*****FF*`, `*T****FF*`, `***T**FF*` ou `****T*FF*` | nenhum ponto de B fora de A; pontos na borda contam |
| Coberto por | transposta de cobre | nenhum ponto de A fora de B; borda conta |
| Igual (topologicamente) | `T*F**FFF*` | mesmo conjunto de pontos, independente de ordem e de vértices redundantes |
| Cruza | `T*T******` (dim A < dim B), `T*****T**` (dim A > dim B), `0********` (linha com linha) | interseção parcial com dimensão menor que a de ao menos uma entrada |
| Sobrepõe | `T*T***T**` (pontos ou áreas), `1*T***T**` (linhas) | mesma dimensão, interseção parcial com a mesma dimensão |

Duas armadilhas de definição: "cruza" só se aplica a dimensões diferentes ou a linha com linha (interior com interior em ponto); "sobrepõe" só se aplica a dimensões iguais. Para pares de dimensões que não satisfazem essas condições, o predicado é falso, nunca erro.

### Operações construtivas

- **Buffer**: região a distância ≤ d da geometria. Em plano, círculos são aproximados por segmentos (parâmetro de segmentos por quarto de círculo), logo o buffer é uma **aproximação inscrita** do disco exato; o erro máximo cai com o número de segmentos. Distância negativa encolhe polígonos e pode esvaziá-los; para pontos e linhas, buffer negativo é vazio. Estilos de junção (arredondada, mitre, chanfro) e de ponta (redonda, reta, quadrada) mudam a forma em quinas e extremidades. A distância está na unidade do sistema de coordenadas: buffer de "500" em graus não são 500 metros.
- **União, interseção, diferença, diferença simétrica** (operações de sobreposição, *overlay*): resultam em geometria cuja dimensão pode ser menor que a das entradas (interseção de dois polígonos que se tocam é uma linha ou um ponto).
- **Envoltória convexa**: menor polígono convexo que contém a geometria; barata (O(n log n)) e útil como pré-filtro e para medir dispersão.
- **Centroide**: centro de massa. **Pode cair fora** de polígonos côncavos, em furos ou entre partes de multipolígonos.
- **Ponto garantido no interior**: ponto que sempre está no interior da superfície; é a escolha correta para rótulo, âncora e "localização representativa".

### Ponto em polígono

Pergunta: o ponto está no interior, na fronteira ou no exterior? Dois algoritmos clássicos, ambos O(n) em vértices:

- **Contagem de cruzamentos (raio)**: lança um raio horizontal do ponto; paridade ímpar de arestas cruzadas indica interior. Funciona com furos (cada anel contribui). O caso difícil é o raio passar exatamente por um vértice: a regra de **semi-aberto** (uma aresta conta se um extremo está estritamente acima e o outro está na altura do ponto ou abaixo, assimetricamente) evita contar duas vezes ou zero vezes.
- **Número de voltas (winding number)**: soma as voltas das arestas ao redor do ponto; diferente de zero indica interior. Concorda com a paridade em polígonos simples e pode discordar em polígonos autointerseccionados (inválidos), onde nenhuma das duas respostas é confiável.

O algoritmo de raio, sozinho, **não decide fronteira de forma confiável**: pontos sobre arestas caem ora dentro, ora fora conforme a orientação da aresta. A classificação em três estados exige um teste de "ponto sobre segmento" **antes** da contagem, baseado em orientação exata (ver robustez).

Para um ponto contra muitos polígonos, ou muitos pontos contra um polígono, o custo O(n) por teste domina. Técnicas: pré-processar o polígono em uma estrutura de busca por arestas (a geometria "preparada", que cacheia um índice de segmentos e torna cada teste sub-linear), e subdividir o polígono (abaixo).

### Robustez numérica

Predicados geométricos reduzem-se a **sinais de determinantes**. O principal é o teste de orientação: o sinal do determinante 2×2 formado por (b − a) e (c − a) diz se c está à esquerda, à direita ou sobre a reta a→b. Ponto em polígono, interseção de segmentos, envoltória convexa e triangulação dependem dele.

Em ponto flutuante binário, o determinante calculado tem erro de arredondamento. Quando o valor verdadeiro está próximo de zero, o **sinal pode estar errado**. Consequências observáveis: ponto quase sobre uma aresta classificado como dentro numa chamada e fora em outra; segmentos que "se cruzam" segundo um teste e "não se cruzam" segundo outro; algoritmos que entram em laço ou lançam exceção de topologia; ponto calculado como interseção de duas retas que **não** satisfaz o predicado "está sobre a reta" contra elas, porque coordenadas representáveis em precisão finita não pertencem exatamente à reta matemática.

Três famílias de resposta:

1. **Aritmética exata sobre as coordenadas de entrada**: coordenadas em ponto flutuante são números racionais exatos; o determinante pode ser calculado sem erro com expansões de ponto flutuante (somas de componentes não sobrepostos). Predicados **adaptativos** calculam primeiro a versão rápida com um limite de erro (filtro); só se o valor cair dentro da incerteza avançam para estágios mais precisos. Custo médio próximo ao de ponto flutuante simples, resposta sempre correta. Isso torna **predicados** (que só devolvem sinal) exatos; não torna exatas as **coordenadas construídas** por operações como interseção.
2. **Grade de precisão (arredondamento por snapping)**: força todas as coordenadas de entrada e saída a múltiplos de um passo (ex.: 1e-6 de unidade). Em grade fixa a operação passa a ter propriedades de fechamento, e resultados de sobreposição ficam consistentes. Preço: vértices que caem na mesma célula se fundem, polígonos finos colapsam e podem ser removidos ou divididos; é preciso usar uma versão que **garanta validade** da saída, não um simples arredondamento coordenada a coordenada (que pode produzir autointerseção).
3. **Tolerância**: tratar "perto o bastante" como igual (ex.: ponto a menos de ε de uma aresta está "sobre"). É útil em regras de negócio (GPS tem metros de erro), mas **não é transitiva** (a≈b e b≈c não implicam a≈c), então não deve ser embutida dentro dos predicados geométricos. Aplique-a como pré-processamento (snapping, grade) ou como pergunta de distância explícita ("a menos de 5 m de").

Predicados são calculados em precisão total sem tolerância; operações de sobreposição e buffer seguem o modelo de precisão escolhido. Mesmo assim, operações de sobreposição sobre entradas com 14 a 16 dígitos significativos ou segmentos quase coincidentes são a fonte principal de falha de robustez (exceção ou resultado errado).

### Simplificação e generalização

Reduzir vértices de linhas e polígonos para armazenamento, transferência ou testes mais rápidos.

- **Douglas-Peucker**: mantém extremidades; acha o ponto mais distante do segmento que as liga; se a distância ≤ tolerância, descarta todos os intermediários; senão, mantém o ponto e recursa nas duas metades. Tolerância é **distância máxima** do resultado ao original (erro limitado e interpretável). Pior caso O(n²) (cada divisão remove um ponto), melhor O(n log n); variantes com envoltória convexa dinâmica chegam a O(n log n) no pior caso. Preserva bem a forma geral, mas pode gerar **autointerseção** em trechos sinuosos.
- **Visvalingam-Whyatt**: o "peso" de cada vértice é a área do triângulo com os vizinhos; remove o menor repetidamente (fila de prioridade), recalculando os dois vizinhos. Tolerância é **área**, aproximadamente o quadrado de um comprimento. Suaviza de modo mais cartográfico, mas pode remover espigões (picos agudos mas estreitos) importantes e não limita o deslocamento máximo.
- **Preservação de topologia**: variantes que impedem cruzamentos entre trechos e colapso de anéis (casca e furos mantidos). Garantem validade **por geometria individual**, mas **não** mantêm fronteiras compartilhadas entre polígonos vizinhos: cada vizinho é simplificado independentemente e surgem frestas e sobreposições.
- **Simplificação de cobertura**: simplifica o conjunto de polígonos adjacentes de uma vez, tratando cada aresta compartilhada uma única vez, de modo que continuem sem frestas nem sobreposição. Exige que a entrada já seja uma cobertura válida.

### Custo com muitos vértices e subdivisão

O custo de um predicado contra um polígono cresce com o número de vértices, e o retângulo envolvente de polígonos grandes e irregulares cobre muita área vazia, produzindo muitos falsos candidatos no filtro por retângulo. **Subdividir** o polígono por cortes retilíneos em pedaços de, no máximo, K vértices (ordem de 128 a 256) reduz os dois custos: cada pedaço tem retângulo mais justo e poucos vértices. Em teste de um milhão de pontos contra fronteiras de países, a mesma consulta caiu de cerca de 9 s sem preparo para cerca de 1,8 s com subdivisão (uma medida isolada, em um conjunto sintético); com poucos pontos, o ganho some. Subdividir cria linhas artificiais: o resultado vira N linhas por entidade, então contagens e agregações precisam deduplicar por chave da entidade.

## Regras

1. **DEVE** escolher o predicado pela pergunta de negócio e pelo tratamento da borda, antes de escrever consulta: "ponto na borda conta como dentro?" decide entre cobre/coberto por (borda conta) e contém/dentro (borda não conta). Porque: o par estrito falha silenciosamente para pontos na fronteira e para linhas sobre a borda.
2. **DEVE** documentar a política de fronteira de cada regra (dentro, fora ou "ambígua, tratar como X"). Porque: sem política escrita, dois serviços respondem diferente para o mesmo ponto.
3. **DEVERIA** preferir cobre/coberto por a contém/dentro quando a pergunta é "está em A, inclusive no limite". Porque: a definição não depende da distinção entre interior e fronteira e é mais simples de explicar.
4. **DEVE** usar interseciona (ou sua negação, disjunto) como filtro grosso e um predicado mais específico só quando a diferença importa. Porque: é o predicado mais barato e o único que um índice espacial responde diretamente.
5. **DEVE** usar predicados com orientação exata (aritmética adaptativa) na biblioteca de geometria escolhida e **DEVE** verificar que ela não aplica tolerância dentro dos predicados. Porque: sinal errado de determinante quase nulo gera respostas inconsistentes entre chamadas.
6. **DEVE** classificar ponto em polígono em três estados (dentro, borda, fora) quando a borda tem significado de negócio, testando "sobre segmento" antes da contagem de cruzamentos. Porque: o algoritmo de raio sozinho dá resultado arbitrário na borda.
7. **DEVE** tratar a regra de vértice do raio por semi-aberto ou usar número de voltas. Porque: contar um vértice duas vezes inverte a paridade.
8. **DEVE** validar geometrias na entrada (anéis fechados, sem autointerseção, orientação consistente, sem anel de área zero) e rejeitar ou reparar antes de armazenar. Porque: predicados e sobreposição sobre geometria inválida têm resultado indefinido ou lançam exceção.
9. **DEVERIA** padronizar a precisão de coordenadas armazenadas (grade fixa compatível com a exatidão real do dado, por exemplo ordem de centímetros). Porque: reduz dígitos espúrios, que são a causa mais comum de falha de sobreposição, e torna comparações reproduzíveis.
10. **DEVE** usar uma versão de redução de precisão que garanta saída válida, e tratar componentes colapsados (removidos) como caso esperado. Porque: arredondar coordenada a coordenada produz autointerseção.
11. **DEVE** calcular buffer e distância em sistema de coordenadas projetado apropriado à região, com unidade em metros, não em graus. Porque: distância em graus varia com a latitude e a forma do buffer fica elíptica.
12. **DEVE** definir o número de segmentos do buffer a partir do erro máximo aceitável (erro de sagita = r·(1 − cos(π/(4·n))) para n segmentos por quarto de círculo), e lembrar que o buffer inscrito é menor que o disco exato. Porque: buffer pouco refinado pode deixar pontos de fora que estão a menos de r.
13. **DEVE** usar ponto garantido no interior, não centroide, para rótulos, âncoras e qualquer "ponto representativo" que será testado contra o polígono. Porque: centroide cai fora de formas côncavas e em furos.
14. **DEVE** usar simplificação com preservação de topologia (ou de cobertura) para qualquer geometria que será combinada, testada ou sobreposta depois; usar a versão simples só em dado descartável de exibição. Porque: a simples gera autointerseção e anéis degenerados.
15. **DEVE** simplificar um conjunto de polígonos adjacentes (divisões administrativas, lotes, zonas) como cobertura única. Porque: simplificar cada um separadamente abre frestas e sobreposições nas bordas compartilhadas.
16. **DEVERIA** simplificar com tolerância calculada a partir da precisão necessária (ex.: metade da menor distância relevante) e **DEVE** manter a geometria original como fonte; usar a simplificada só como cópia derivada para pré-filtro ou exibição. Porque: simplificação perde informação de forma irreversível e erros se acumulam em simplificações encadeadas.
17. **DEVERIA** usar uma cópia simplificada apenas como pré-filtro e confirmar o caso duvidoso na geometria original. Porque: o erro máximo da simplificação (≤ tolerância) só permite decidir com certeza pontos mais longe que a tolerância da borda simplificada.
18. **DEVERIA** subdividir polígonos acima de limiar de vértices (ordem de poucas centenas) quando eles serão alvo de muitos testes. Porque: reduz vértices por teste e falsos candidatos do filtro por retângulo.
19. **DEVE** deduplicar por chave da entidade original depois de consultas sobre pedaços subdivididos, e decidir a regra para ponto exatamente em corte artificial. Porque: ponto sobre a linha de corte intersecta dois pedaços e seria contado duas vezes.
20. **DEVERIA** usar geometrias preparadas (estrutura de segmentos reaproveitada) quando um polígono é testado contra muitos pontos. Porque: o custo de construção é pago uma vez, e cada teste deixa de varrer todas as arestas.
21. **EVITAR** comparar geometrias por igualdade exata de coordenadas ou de texto. Porque: a mesma forma pode ter vértices em ordem, início de anel ou orientação diferentes; use igualdade topológica.
22. **EVITAR** embutir tolerância "ε" dentro de testes geométricos de negócio. Porque: não é transitiva e esconde política; faça snapping prévio ou consulta de distância explícita.
23. **EVITAR** reparo cego por buffer de distância zero em dado de produção. Porque: pode descartar partes ou mudar a forma de maneira inesperada; prefira reparo de validade dedicado e registre o que foi alterado.
24. **EVITAR** usar o resultado de uma operação construtiva como entrada de predicado de igualdade ou "sobre" contra suas próprias entradas. Porque: coordenadas calculadas não ficam exatamente sobre as linhas originais.
25. **EVITAR** aplicar predicados planares em geometrias que cruzam o antimeridiano ou abrangem grandes extensões sem tratamento. Porque: o plano em graus quebra nesses casos (ver [04](./04-distancia-e-geometria-na-esfera-e-no-plano.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Borda deve contar como dentro | Cobre / coberto por | Contém / dentro (e documente que a borda não conta) |
| Só importa "há algum contato" | Interseciona | Predicado específico (toca, cruza, sobrepõe) |
| Interessa só contato por borda, sem invadir | Toca | Sobrepõe (mesma dimensão) ou cruza (dimensões diferentes) |
| Linha atravessa polígono ou outra linha | Cruza | Interseca e inspeciona dimensão do resultado |
| Dois polígonos compartilham área parcial | Sobrepõe | Contém/cobre se um está dentro do outro |
| Padrão de relação que nenhum predicado nomeado expressa | Matriz com máscara DE-9IM própria | Combinar predicados nomeados |
| Borda do polígono tem significado de negócio (ex.: tarifa na divisa) | Ponto em polígono em três estados + regra explícita (desempate por ordem de camadas, por exemplo) | Dois estados com política documentada |
| Ponto deve estar a até d de algo | Consulta de distância (dentro de d) | Buffer + predicado só quando a região buffer precisa ser armazenada ou reutilizada |
| Ponto representativo para rótulo | Ponto garantido no interior | Centroide, apenas se o fora do polígono for aceitável (ex.: estatística de dispersão) |
| Geometria será combinada ou testada depois | Simplificação com preservação de topologia | Simplificação simples apenas para exibição |
| Vários polígonos adjacentes | Simplificação de cobertura | Preservação de topologia individual só se bordas compartilhadas não importam |
| Erro máximo deve ser limitado e explicável | Douglas-Peucker | Visvalingam-Whyatt para aparência cartográfica suave |
| Muitos vértices e muitas consultas | Subdividir + geometria preparada | Preparada apenas, se o polígono é testado poucas vezes |
| Poucos pontos ou poucas consultas | Teste direto | Otimizar só após medir |
| Falhas de robustez em sobreposição | Grade de precisão com saída válida | Reduzir dígitos na ingestão |
| Dado vem de GPS ou digitalização com erro de metros | Snapping para grade compatível com a exatidão, depois predicados exatos | Consulta de distância com tolerância explícita |
| Geometria colapsa após redução de precisão | Aceitar remoção e registrar | Aumentar o passo da grade ou reparar a origem |

> Nota (posição minoritária): parte da literatura e de motores adota tolerância (*epsilon*) dentro dos predicados e das operações em vez de aritmética exata. Isso simplifica o raciocínio local, mas quebra transitividade e produz resultados dependentes da ordem de operações; a posição dominante, adotada aqui, é predicados exatos e política de tolerância fora deles (snapping e consultas de distância).

> Nota (posição minoritária): o par contém/dentro continua definido como estrito em padrões históricos, e muitos sistemas existentes o usam por padrão. Mantenha-o somente quando "borda não conta" for requisito deliberado.

## Checklist

**Ao planejar**
- [ ] A pergunta de negócio está escrita em linguagem de predicado (dentro, na borda, toca, cruza) e a política de borda está definida.
- [ ] Sabe-se a exatidão real do dado (GPS, digitalização) e a grade de precisão foi escolhida a partir dela.
- [ ] Os sistemas de coordenadas estão definidos e as operações métricas (buffer, distância) ocorrem em sistema projetado.
- [ ] Há regra para pontos exatamente sobre a fronteira entre duas áreas (qual vence, ou se retornam ambas).
- [ ] Há limiar de vértices para subdividir e plano de deduplicação por entidade.
- [ ] Há decisão sobre qual geometria é a fonte da verdade e quais cópias são derivadas (simplificadas, subdivididas).
- [ ] Orçamento de erro de simplificação e de aproximação de buffer definido em unidades reais.

**Ao revisar**
- [ ] Nenhum "contém" ou "dentro" onde a borda deveria contar.
- [ ] Nenhuma comparação de igualdade por coordenadas ou texto entre geometrias.
- [ ] Validação de geometria na entrada e reparo registrado.
- [ ] Predicados em geometrias não projetadas ou que cruzam o antimeridiano foram justificados.
- [ ] Simplificação de vizinhos feita como cobertura, não um a um.
- [ ] Contagens e agregações sobre pedaços subdivididos deduplicam por entidade.
- [ ] Pontos de teste incluem casos na borda, em vértice, em furo, quase na borda e em polígonos côncavos.
- [ ] Nenhum centroide é usado onde se precisa de ponto dentro do polígono.
- [ ] Comentários e testes cobrem polígonos colapsados após redução de precisão.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Ponto sobre a divisa não aparece em nenhuma das duas áreas (ou em ambas) | Usar cobre/coberto por e regra explícita de desempate |
| Linha sobre a borda "não está dentro" do polígono | Trocar dentro por coberto por |
| Mesma consulta devolve resultados diferentes em máquinas ou versões distintas | Predicados exatos, grade de precisão, geometrias válidas |
| Exceção de topologia em união ou interseção de dados reais | Reduzir precisão de entrada com saída válida; validar antes |
| Buffer de "100" em coordenadas geográficas | Projetar e usar metros |
| Rótulo de polígono aparece no mar ou fora do bairro | Ponto garantido no interior |
| Frestas e sobreposições entre vizinhos após simplificar | Simplificação de cobertura |
| Simplificação gera polígono autointersectante | Variante com preservação de topologia |
| Simplificações encadeadas deterioram o mapa | Simplificar sempre a partir da fonte original |
| Ponto em polígono lento para fronteira de país ou região costeira | Subdividir + preparada |
| Contagem de entidades dobra após subdividir | Deduplicar por chave da entidade |
| Ponto calculado por interseção "não está sobre" a linha original | Não comparar com igualdade; testar por distância com tolerância explícita |
| Reparo com buffer de zero some com partes do polígono | Reparo de validade dedicado e auditoria |
| Tolerância ε espalhada pelo código de negócio | Centralizar como snapping de ingestão ou consulta de distância |
| Teste de igualdade falha para formas visualmente iguais | Igualdade topológica |
| Polígono fino desaparece após reduzir precisão | Escolher passo menor ou tratar colapso como caso esperado |
| Predicado planar errado perto do antimeridiano ou em extensões continentais | Dividir geometria ou usar cálculo esférico |

## Exemplo agnóstico

Classificação em três estados com orientação exata, e política de borda explícita:

```
função orientacao(a, b, c):
    // sinal exato de (b-a) x (c-a); implementar com aritmética adaptativa
    retorna sinal_exato(det2x2(b - a, c - a))      // -1, 0, +1

função sobre_segmento(p, a, b):
    retorna orientacao(a, b, p) == 0
       e min(a.x,b.x) <= p.x <= max(a.x,b.x)
       e min(a.y,b.y) <= p.y <= max(a.y,b.y)

função classificar(p, poligono):        // DENTRO, BORDA, FORA
    // 1. borda primeiro, sobre todos os anéis (casca e furos)
    para cada anel em poligono.aneis:
        para cada (a, b) em arestas(anel):
            se sobre_segmento(p, a, b): retorna BORDA

    // 2. paridade de cruzamentos, regra semi-aberta no vértice
    dentro = falso
    para cada anel em poligono.aneis:
        para cada (a, b) em arestas(anel):
            se (a.y > p.y) != (b.y > p.y):          // aresta cruza a altura de p
                // p está à esquerda da aresta orientada de baixo para cima?
                se orientacao(a, b, p) tem o mesmo sinal que (b.y - a.y):
                    dentro = não dentro
    retorna dentro ? DENTRO : FORA

// política de negócio, escrita uma vez
função esta_na_area(p, area):
    retorna classificar(p, area) em {DENTRO, BORDA}     // "cobre": borda conta
```

Pré-filtro com simplificação e confirmação na geometria original:

```
// derivada: simplificada com tolerância t e retângulo envolvente
// original: fonte da verdade
função pertence(p, entidade):
    s = entidade.simplificada
    se distancia(p, fronteira(s)) > t:               // longe da borda: decisão segura
        retorna classificar(p, s) == DENTRO
    retorna classificar(p, entidade.original) em {DENTRO, BORDA}

// pedaços subdivididos: dedupe por entidade
resultado = agrupar(
    juncao(pontos, pedacos, intersecta),
    por = pedaco.entidade_id)                        // um ponto em corte artificial conta uma vez
```

## Referências

**Livros**
- Joseph O'Rourke, *Computational Geometry in C* (2ª ed.), cap. 7 "Search and Intersection" (seções 7.2 interseção de segmentos, 7.4 ponto em polígono) — https://www.cambridge.org/core/books/computational-geometry-in-c/search-and-intersection/C6F1EC3B8FA75FB4FADC3DBA35DE4D6C — embasa: ponto em polígono como problema clássico com implementações sobre testes de interseção e orientação (página aberta: resumo do capítulo; texto integral não aberto; regra do raio e semi-aberto citados por conhecimento consolidado, confirmados pela leitura do resumo do capítulo e por Shewchuk).
- de Berg, Cheong, van Kreveld, Overmars, *Computational Geometry: Algorithms and Applications* (não aberto: citado por conhecimento consolidado), caps. 1 (envoltória convexa e problemas de robustez) e 2 (interseção de segmentos) — embasa: envoltória convexa em O(n log n) e dependência de predicado de orientação; confirmado pelo artigo de Shewchuk.
- Regina Obe e Leo Hsu, *PostGIS in Action* (não aberto: citado por conhecimento consolidado), capítulos sobre relações espaciais e geometria — embasa: uso prático de predicados e simplificação; confirmado pela documentação do PostGIS abaixo.

**Artigos/papers**
- Jonathan Shewchuk, *Adaptive Precision Floating-Point Arithmetic and Fast Robust Geometric Predicates* (1997), página do autor com código e resumo — https://www.cs.cmu.edu/~quake/robust.html — embasa: orientação e círculo-inscrito como sinais de determinante, erro de arredondamento perto de zero, aritmética exata adaptativa que só trabalha quando necessário.
- Douglas e Peucker (1973) e Visvalingam e Whyatt (1993): lidos pelos resumos enciclopédicos abaixo (artigos originais não abertos).
- Egenhofer e Franzosa, *Point-set topological spatial relations* (1991) (não aberto: citado por conhecimento consolidado) — embasa: modelo de interseção interior/fronteira/exterior; a descrição do modelo e das máscaras foi confirmada pelo artigo abaixo.

**Blogs**
- Paul Ramsey, *PostGIS Performance: Improve Bounding Boxes with Decompose and Subdivide* (Crunchy Data) — https://www.crunchydata.com/blog/postgis-performance-improve-bounding-boxes-with-decompose-and-subdivide — embasa: subdivisão reduz falsos candidatos do retângulo envolvente e vértices por teste; medidas de 9 s, 3,8 s e 1,8 s em um milhão de pontos.

**Sites/guias de referência**
- DE-9IM (Wikipedia) — https://en.wikipedia.org/wiki/DE-9IM — embasa: matriz, dimensões, regra de fronteira e máscaras dos predicados.
- Ramer–Douglas–Peucker (Wikipedia) — https://en.wikipedia.org/wiki/Ramer%E2%80%93Douglas%E2%80%93Peucker_algorithm — embasa: algoritmo, complexidade O(n²) no pior caso, autointerseção e variantes que a evitam.
- Visvalingam–Whyatt (Wikipedia) — https://en.wikipedia.org/wiki/Visvalingam%E2%80%93Whyatt_algorithm — embasa: área do triângulo como importância, remoção por fila de prioridade, fraqueza com espigões.
- Documentação do PostGIS, ST_Subdivide — https://postgis.net/docs/ST_Subdivide.html — embasa: corte retilíneo, limite mínimo de 5 vértices, benefício para ponto em polígono, cuidado com cast para geography.
- Documentação do PostGIS, ST_SimplifyPreserveTopology — https://postgis.net/docs/ST_SimplifyPreserveTopology.html — embasa: garantias de validade e número de anéis, e a limitação de não preservar bordas compartilhadas.
- Documentação do PostGIS, ST_CoverageSimplify — https://postgis.net/docs/ST_CoverageSimplify.html — embasa: simplificação de cobertura baseada em Visvalingam-Whyatt, exigência de cobertura válida.
- Documentação do PostGIS, ST_ReducePrecision — https://postgis.net/docs/ST_ReducePrecision.html — embasa: grade de precisão com saída válida e remoção de componentes colapsados.
- Documentação do PostGIS, ST_Buffer — https://postgis.net/docs/ST_Buffer.html — embasa: segmentos por quarto de círculo, estilos de junção e ponta, buffer negativo, unidade da distância.
- Documentação do PostGIS, ST_Covers — https://postgis.net/docs/ST_Covers.html — embasa: recomendação de cobre sobre contém e comportamento na borda.
- Documentação do PostGIS, ST_PointOnSurface — https://postgis.net/docs/ST_PointOnSurface.html — embasa: ponto garantido no interior versus centroide.
- FAQ do JTS — https://locationtech.github.io/jts/jts-faq.html — embasa: falhas de robustez em sobreposição, predicados exatos sem tolerância, modelo de precisão.
- FAQ do GEOS — https://libgeos.org/usage/faq/ — embasa: ponto calculado não fica exatamente sobre a linha por limite de precisão finita.
