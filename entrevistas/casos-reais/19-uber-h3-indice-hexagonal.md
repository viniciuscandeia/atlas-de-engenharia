---
categoria: casos-reais
slug: uber-h3-indice-hexagonal
titulo: "Como o Uber indexa o mapa com hexágonos (H3)"
empresa: "Uber"
ano: 2018
dificuldade: senior
frequencia: alta
atlas: [geoespacial-e-localizacao/03-sistemas-de-referencia-de-coordenadas-e-projecoes, geoespacial-e-localizacao/06-indexacao-espacial-por-arvores, geoespacial-e-localizacao/07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco, geoespacial-e-localizacao/08-consultas-de-proximidade-e-vizinhos-mais-proximos, geoespacial-e-localizacao/10-juncoes-espaciais-e-particionamento-espacial, geoespacial-e-localizacao/23-agregacao-espacial-para-visualizacao, geoespacial-e-localizacao/25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais]
---

# Como o Uber indexa o mapa com hexágonos (H3)

## Contexto e escala

O Uber é uma plataforma de corridas cujo preço, despacho e visualização dependem de dados geográficos: onde estão motoristas e passageiros, quanta oferta e demanda há em cada região. O post de engenharia "H3: Uber's Hexagonal Hierarchical Spatial Index" (2018) apresenta o H3, um sistema de grade global que a empresa abriu como código aberto no mesmo ano. O post não traz números de escala de produção (volume de corridas, QPS de consultas); o que ele quantifica é a estrutura da grade.

## O problema

A empresa precisa responder, o tempo todo, perguntas por região: qual a oferta e a demanda aqui, qual o preço dinâmico (*surge*) nesta área, quais motoristas estão perto deste ponto. Isso exige dividir o mapa em unidades que:

1. tenham tamanho comparável em qualquer cidade;
2. não mudem por razões alheias ao problema;
3. permitam vizinhança e agregação baratas.

Segundo o post, a precificação por oferta e demanda é calculada medindo-se esses valores dentro de cada hexágono de uma cidade, e o tamanho comparável das células ajuda a tratar mercados diferentes de forma consistente.

## Por que a solução óbvia falhou

**Solução óbvia 1: zonas administrativas (CEP, bairros).** O post diz que zonas de código postal têm formas irregulares e mudam por razões sem relação com o problema; zonas desenhadas pela operação exigem atualização frequente e definem fronteiras de modo arbitrário. Células de grade, ao contrário, têm tamanho comparável entre cidades e não mudam de forma arbitrária, e aglomerados de células aproximam bairros (a pertinência a um aglomerado é uma busca em conjunto).

**Solução óbvia 2: grade quadrada sobre uma projeção plana.** O post aponta dois defeitos: uma projeção de Mercator com células quadradas tem grande distorção de tamanho (a área das células varia muito) e uma grade quadrada tem **dois tipos de vizinho** (por aresta e por vértice, com distâncias diferentes), o que exige conjuntos de coeficientes distintos nas análises. O hexágono tem os seis vizinhos à mesma distância do centro; o post diz que isso simplifica muito a análise e a suavização de gradientes (quadrados têm duas distâncias de vizinhança e triângulos, três).

## Solução recomendada

O que o Uber fez: uma grade hexagonal hierárquica global sobre um poliedro.

- **Projeção.** Em vez de uma projeção plana única, o H3 usa projeções gnomônicas centradas nas faces de um icosaedro (20 faces) e assenta a grade direto sobre cada face, sem planificar, formando um sistema de grade global discreto geodésico.
- **Células.** Há 122 células-base (10 por face; algumas atravessam mais de uma face). Hexágonos não fecham uma esfera: são inevitáveis 12 pentágonos, nos 12 vértices do icosaedro. O icosaedro é orientado (à maneira de Buckminster Fuller) para que os vértices caiam na água, mantendo pentágonos longe de áreas de operação.
- **Resolução e hierarquia.** São 16 resoluções (0 a 15), cada uma com área igual a um sétimo da anterior. Como um hexágono não se divide exatamente em sete hexágonos, o filho está só *aproximadamente* contido no pai: truncar o identificador para um ancestral mais grosso introduz uma distorção fixa de forma. Indexar uma coordenada numa dada resolução, porém, dá os limites exatos da célula.
- **Índice.** Cada célula é um inteiro de 64 bits (a documentação do índice mostra campos de modo, resolução, célula-base e um dígito por nível de resolução); arestas dirigidas entre células também são inteiros de 64 bits.
- **API.** `geoToH3(lat, lng, resolução)` devolve o índice; `h3ToGeo` e `h3ToGeoBoundary` devolvem centro e contorno; `kRing` devolve todas as células a distância de grade até k da origem (anéis de vizinhos aproximam círculos); `compact` junta células finas em células grossas quando possível.

Números da documentação oficial da grade (tabela de resoluções do H3): a resolução 0 tem 122 células (110 hexágonos e 12 pentágonos) com área média de cerca de 4,36 milhões de km² e aresta média de cerca de 1.281 km; a resolução 15 tem cerca de 5,7 x 10^14 células, com área média de cerca de 0,9 m² e aresta de cerca de 0,58 m (a aresta da resolução 15 é extrapolação, segundo a própria tabela).

```mermaid
flowchart LR
    A["Evento: lat e lng"] --> B["geoToH3 com resolução r"]
    B --> C["Índice H3 de 64 bits"]
    C --> D["Agregar por célula: contar oferta e demanda"]
    C --> E["kRing k: células vizinhas"]
    D --> F["Preço dinâmico, mapa de calor, métricas por região"]
    E --> F
    C --> G["Truncar para resolução menor: ancestral aproximado"]
    G --> D
```

O fluxo de uso (agregar eventos por célula, consultar vizinhança com `kRing`, subir de resolução) segue a descrição do post; o desenho do pipeline em si é **inferência** minha, já que o post não detalha a infraestrutura de agregação.

## Resultados

O post não traz ganhos de latência, precisão ou custo. A única medida quantitativa é a de compactação: o conjunto de hexágonos que cobre a Califórnia cai de 10.633 hexágonos na resolução 6 para 901 hexágonos em resoluções até 6 depois do `compact`. O restante é qualitativo: tamanhos comparáveis entre cidades, vizinhos equidistantes e fronteiras estáveis. A biblioteca é em C com bindings em Java e JavaScript no momento do post (Python e Go anunciados como "em breve").

## Lição reaproveitável

**Padrão:** troque o polígono de negócio (CEP, bairro, zona desenhada à mão) por um índice espacial discreto, de resolução ajustável, como chave de partição e de agregação. Dados geográficos viram um inteiro: *group by* por célula, *join* por igualdade de chave, vizinhança por tabela de adjacência. A escolha do formato da célula (hexágono) otimiza o que a análise mais usa: vizinhos equidistantes e pouca distorção de área.

**Quando aplicar:** agregação e análise por região em grande volume (demanda, oferta, densidade, heatmap); precificação ou métricas por zona; busca por proximidade aproximada; particionar dados geográficos em chaves de sharding.

**Quando não aplicar:** quando a fronteira legal ou administrativa é o requisito (impostos por município, regras por CEP): aí a célula não substitui o polígono. Quando a resposta precisa de geometria exata (ponto dentro de polígono, interseção precisa), o índice serve só como filtro grosso antes da conta exata. A hierarquia é aproximada, então "pertence ao pai" por truncamento tem erro de borda. E há 12 pentágonos com vizinhança diferente. Comparações com geohash ou S2 não aparecem no post; qualquer comparação aqui é conhecimento geral, e o tópico de grades do Atlas trata disso.

## Como usar numa entrevista

Cite em: "projete um serviço de ride-sharing", "busca de motoristas ou lugares próximos", "preço dinâmico por região", "mapa de calor de pedidos" e "como particionar dados geográficos".

Frase pronta: "Eu não agregaria por CEP ou bairro, porque a forma muda e é arbitrária. Usaria uma grade hexagonal hierárquica como o H3 do Uber: cada coordenada vira um índice de 64 bits na resolução escolhida, agrego por célula, e os seis vizinhos ficam à mesma distância, o que simplifica suavizar o preço entre células e fazer busca por anel. Como o hexágono não subdivide exato, uso a célula como filtro e refino com geometria exata quando precisar."

Aprofundamentos que o entrevistador pode puxar: como escolher a resolução (tamanho da célula versus número de células e cardinalidade); o que acontece na borda entre células (consultar a célula e o anel de vizinhos); os pentágonos e as faces do icosaedro; como armazenar o índice (inteiro de 64 bits como chave de partição e de cache).

## Ligações com o Atlas

- [Sistemas de referência de coordenadas e projeções](../../assuntos/geoespacial-e-localizacao/03-sistemas-de-referencia-de-coordenadas-e-projecoes.md): por que a projeção distorce áreas e o que o icosaedro evita.
- [Indexação espacial por árvores](../../assuntos/geoespacial-e-localizacao/06-indexacao-espacial-por-arvores.md): a alternativa de árvore contra a grade discreta.
- [Grades hierárquicas e curvas de preenchimento de espaço](../../assuntos/geoespacial-e-localizacao/07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco.md): a família de técnicas a que o H3 pertence.
- [Consultas de proximidade e vizinhos mais próximos](../../assuntos/geoespacial-e-localizacao/08-consultas-de-proximidade-e-vizinhos-mais-proximos.md): o uso de anéis de células como busca por raio.
- [Junções espaciais e particionamento espacial](../../assuntos/geoespacial-e-localizacao/10-juncoes-espaciais-e-particionamento-espacial.md): célula como chave de junção e de partição.
- [Agregação espacial para visualização](../../assuntos/geoespacial-e-localizacao/23-agregacao-espacial-para-visualizacao.md): contar por célula para mapas de calor.
- [Antipadrões e critérios de escolha em sistemas geoespaciais](../../assuntos/geoespacial-e-localizacao/25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais.md): quando a grade não é a ferramenta certa.
- Perguntas relacionadas: [Ride-sharing](../system-design/06-ride-sharing.md), [Busca por proximidade](../system-design/25-busca-por-proximidade.md).

## Referências

**Blogs**
- Uber Engineering, *H3: Uber's Hexagonal Hierarchical Spatial Index*, 2018 — https://www.uber.com/blog/h3/ — embasa: motivação, projeção gnomônica no icosaedro, 122 células-base, 12 pentágonos, 16 resoluções, índice de 64 bits, hierarquia aproximada, API e exemplo de compactação 10.633 para 901 (fonte primária da empresa)

**Sites/guias de referência**
- Documentação oficial do H3, *Table of Cell Statistics Across Resolutions* — https://h3geo.org/docs/core-library/restable/ — embasa: número de células, área e aresta médias nas resoluções 0 e 15, 12 pentágonos por resolução
- Documentação oficial do H3, *H3 Indexing* — https://h3geo.org/docs/core-library/h3Indexing/ — embasa: o índice de 64 bits carrega modo (célula, aresta dirigida, vértice), resolução, célula-base e dígitos por nível (a página não dá larguras de bits)
