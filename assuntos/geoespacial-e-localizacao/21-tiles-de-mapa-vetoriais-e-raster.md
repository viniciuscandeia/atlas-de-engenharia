---
assunto: geoespacial-e-localizacao
topico: tiles-de-mapa-vetoriais-e-raster
resumo: "Pirâmide de blocos de mapa por zoom: vetorial versus imagem, geração e generalização por zoom, pré-geração versus sob demanda, arquivo único com leitura parcial, invalidação incremental e blocos de dados de negócio com controle de acesso."
quando_ler: "ao projetar como um mapa base ou uma camada de dados próprios chega ao cliente em blocos, ao escolher entre blocos de imagem e vetoriais, ao decidir pré-gerar ou gerar sob demanda, ou ao expor dados privados sobre o mapa"
relacionados: [geoespacial-e-localizacao/03-sistemas-de-referencia-de-coordenadas-e-projecoes, geoespacial-e-localizacao/07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco, geoespacial-e-localizacao/13-dados-geograficos-de-referencia, geoespacial-e-localizacao/22-mapas-interativos-no-cliente, geoespacial-e-localizacao/23-agregacao-espacial-para-visualizacao, geoespacial-e-localizacao/24-privacidade-de-dados-de-localizacao, geoespacial-e-localizacao/25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais, escalabilidade-e-performance, identidade-e-acesso, ciclo-de-vida-dos-dados]
---
# Tiles de mapa vetoriais e raster

## Conceitos

**Bloco (tile)**: fatia retangular de um mapa, endereçada por três inteiros (zoom, coluna, linha). Servir o mapa em blocos transforma "desenhar uma região" em "buscar N recursos imutáveis por chave", o que permite cache, pré-computação e leitura parcial de armazenamento.

**Pirâmide e esquema de endereçamento**. O mundo projetado num quadrado (projeção em [03](./03-sistemas-de-referencia-de-coordenadas-e-projecoes.md)) é dividido recursivamente: no zoom `z` existem `2^z × 2^z` blocos, ou seja, `4^z` no total; cada bloco do zoom `z` tem quatro filhos no zoom `z+1`. A conversão de longitude e latitude para coluna e linha é fechada: `n = 2^z`, `col = n·(lon+180)/360`, `linha = n·(1 − asinh(tan(lat))/π)/2`, com `lon` em graus na primeira e `lat` em **radianos** na segunda, truncadas para inteiro. Limite a latitude a ±85,0511° e o resultado a `[0, n−1]`: `lon = 180` daria `col = n`. Dois esquemas de numeração de linha coexistem: o de origem no canto superior esquerdo (linha cresce para o sul, dominante na web) e o de origem no canto inferior esquerdo (linha cresce para o norte). Misturá-los inverte o mapa verticalmente. Um esquema mais geral descreve a pirâmide como um conjunto de "matrizes de blocos" (um por escala) sobre qualquer sistema de coordenadas, com limites de cobertura por nível; é o que permite pirâmides fora da projeção da web.

**Dois paradigmas de conteúdo**:

- **Bloco de imagem (raster)**: o servidor desenha o mapa (estilo aplicado no servidor) e entrega pixels. O cliente só os posiciona. Tamanho típico 256 ou 512 pixels por lado; 512 serve telas de alta densidade com a mesma quantidade de bytes por área visível.
- **Bloco vetorial**: o servidor entrega geometrias e atributos já recortados e quantizados para o bloco; o cliente aplica um estilo e desenha. A geometria usa coordenadas inteiras numa grade local de lado `extent` (valor usual 4096), com origem no canto superior esquerdo do bloco, e pode ultrapassar `[0, extent]` como margem de sobreposição. O formato é organizado em camadas nomeadas; chaves e valores de atributos são listas compartilhadas por camada, referenciadas por índice. O bloco não carrega seus limites nem sua projeção: o decodificador os deduz do endereço e do esquema. Só há ponto, linha e polígono; não há coleções de geometrias heterogêneas.

**Separação entre dado e estilo**. No modelo vetorial o bloco contém *o quê*; uma folha de estilo (documento declarativo) diz *como desenhar*: quais camadas, filtros por atributo, faixas de zoom, cores, larguras, fontes e ícones. Trocar o visual não regenera blocos. Glifos (formas de caracteres) são servidos em lotes por faixa de codepoints e por pilha de fontes, carregados sob demanda conforme o texto exibido; ícones vêm de uma imagem-atlas (sprite) com um índice de recortes.

**Generalização por zoom**. Um bloco tem orçamento finito de bytes e de pixels. Em zoom baixo, uma região enorme precisa caber no mesmo orçamento do zoom alto; logo, cada nível exige um subconjunto e uma versão simplificada dos dados: remover vértices invisíveis na resolução do bloco, descartar feições pequenas ou pouco importantes, fundir vizinhas, agrupar pontos. A quantização para inteiros já remove vértices abaixo da resolução, mas pode produzir polígono inválido ou inverter o sentido de enrolamento de anéis; a geração precisa validar e reparar.

**Sobreampliação (overzoom)**: acima do zoom máximo gerado, o cliente reutiliza o bloco do zoom máximo e o amplia, desenhando as mesmas geometrias maiores. Vale para vetorial (o desenho continua nítido, só não ganha detalhe novo) e é inútil para imagem (fica borrada). Define-se o zoom máximo gerado como o ponto em que mais detalhe não existe nos dados de origem.

**Dado de negócio sobre o mapa base**. Pontos, rotas, zonas e métricas do produto podem ser servidos em blocos próprios, sobrepostos ao mapa base no cliente. Diferem do mapa base em três pontos: mudam com frequência, podem ser privados por usuário ou tenant, e têm esquema próprio de atributos (identificador estável para destacar e consultar a feição, ver [22](./22-mapas-interativos-no-cliente.md)).

## Regras

1. **DEVE** escolher bloco vetorial quando o cliente precisa de estilo dinâmico (tema, rotação, inclinação, destaque ao passar o cursor, filtro por atributo), de texto nítido em qualquer orientação ou de interação com feições. Porque: o desenho no cliente reaproveita o mesmo bloco para qualquer visual e escala sem borrar.
2. **DEVE** escolher bloco de imagem quando o conteúdo já é pixel (fotografia aérea, imagem de satélite, grade contínua como temperatura ou elevação sombreada), quando o cliente é incapaz de desenhar vetores, ou quando o estilo é cartograficamente complexo e fixo. Porque: converter pixel em vetor perde informação e o desenho no servidor entrega resultado idêntico em qualquer cliente.
3. **DEVE** definir o endereçamento (origem da linha, tamanho do bloco, projeção) uma vez, no contrato do serviço, e nunca inferi-lo por convenção implícita. Porque: a inversão do eixo vertical e a diferença entre 256 e 512 pixels aparecem como mapa de ponta-cabeça ou como zoom deslocado em uma unidade.
4. **DEVE** impor um teto de bytes por bloco vetorial (ordem de algumas centenas de KB descomprimidos; também limite de número de feições) e falhar a geração ou degradar de forma determinística quando excedido. Porque: bloco gigante trava download, decodificação e desenho no cliente, e o problema só aparece em regiões densas.
5. **DEVE** decidir, por camada, o intervalo de zoom em que ela existe (zoom mínimo e máximo) e a regra de seleção de feições em cada nível (atributo de importância, tamanho, densidade). Porque: sem regra explícita o conteúdo é arbitrário e cai em ordem de leitura do banco.
6. **DEVE** descartar feições segundo uma regra que seja coerente entre blocos vizinhos (limiar global por zoom, não por bloco). Porque: descarte decidido bloco a bloco cria bordas visíveis em que uma feição some de um lado e permanece do outro.
7. **DEVE** gerar com margem de sobreposição (buffer) em coordenadas do bloco, tipicamente algumas unidades de tela. Porque: linhas largas, rótulos e contornos dos polígonos cruzam a borda; sem margem aparecem cortes e emendas.
8. **DEVE** quantizar a geometria para a grade do bloco e validar polígonos após simplificar e recortar (anéis válidos, sentido de enrolamento correto, sem autointerseção). Porque: a quantização gera polígonos inválidos que o cliente desenha como buracos ou preenchimento inverso.
9. **DEVE** manter identificador estável de feição e nomes de camada e atributo versionados. Porque: o cliente depende do nome da camada para o estilo e do identificador para estado de destaque; renomear quebra o estilo silenciosamente.
10. **DEVE** servir blocos de dado privado somente depois de aplicar a autorização *antes* da geração do conteúdo (filtro de linhas e de atributos na origem), e incluir o escopo de acesso na chave de cache. Porque: um bloco é um recurso cacheável; se o filtro vier depois ou a chave ignorar o escopo, um usuário recebe o bloco de outro.
11. **DEVE** definir zoom máximo gerado e deixar o cliente sobreampliar acima dele, em vez de gerar zooms sem detalhe novo. Porque: cada nível extra multiplica por quatro o número de blocos sem ganho de informação.
12. **DEVERIA** pré-gerar a pirâmide para dados que mudam raramente e são consultados por muitos clientes (mapa base, limites administrativos), e gerar sob demanda com cache para dado volátil ou com cardinalidade de estilos/filtros alta. Porque: o custo total é geração × (blocos gerados) contra latência × (acessos); a escolha depende da razão leitura/escrita.
13. **DEVERIA** empacotar uma pirâmide pré-gerada em um único arquivo imutável com índice interno e servi-la por leitura parcial (faixa de bytes). Porque: milhões de arquivos pequenos custam em inode, upload e requisições; um arquivo único é transferível, versionável e hospedável em armazenamento de objetos simples.
14. **DEVERIA** ordenar os blocos dentro do arquivo por curva de preenchimento de espaço (ver [07](./07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco.md)) e deduplicar blocos idênticos (oceano, vazio). Porque: a localidade espacial reduz o número de leituras parciais ao navegar e a deduplicação encolhe o arquivo drasticamente em mapas base.
15. **DEVERIA** separar a folha de estilo, os glifos e o atlas de ícones em recursos versionados, referenciados por URL estável e cacheáveis independentemente dos blocos. Porque: o estilo muda mais que os dados e não deve forçar regeneração nem invalidar blocos.
16. **DEVERIA** gerar apenas a região coberta pelos dados (limites do conjunto) e declarar a cobertura por zoom nos metadados. Porque: evita requisições a blocos que nunca existirão e distingue "bloco vazio" de "fora da cobertura".
17. **DEVERIA** definir uma resposta explícita para "bloco sem feição": resposta vazia válida (código de sucesso com corpo vazio ou código de "sem conteúdo", conforme o contrato), nunca erro. Porque: o cliente desenha milhares de blocos vazios (oceano, deserto) e trata erro como falha de camada.
18. **EVITAR** gerar toda a pirâmide até o zoom máximo para dados de baixa densidade e cobertura pequena. Porque: o custo de blocos cresce com `4^z` na área coberta; a maioria dos blocos de zoom alto é cópia do pai ampliada.
19. **EVITAR** blocos de imagem para dados que o usuário filtra, destaca ou clica. Porque: cada combinação de filtro vira um novo conjunto de blocos e a interação exige uma consulta extra por ponto.
20. **EVITAR** atualizar um arquivo único de pirâmide no local. Porque: o formato assume escrita única e índice contíguo; atualização no local corrompe o índice ou exige reescrita completa.
21. **EVITAR** colocar dados pessoais ou sensíveis em atributos de bloco "para uso futuro". Porque: tudo que está no bloco chega ao cliente e a quem inspecionar a rede, mesmo que o estilo não o desenhe.

### Geração: como cada nível escolhe o que fica

Pipeline típico, em ordem:

1. **Selecionar** feições da camada que intersectam o bloco (com margem), usando índice espacial ([06](./06-indexacao-espacial-por-arvores.md)).
2. **Filtrar por zoom** segundo a regra da camada: limiar de importância, área mínima, comprimento mínimo, classe da via, população, ou amostragem espacial por densidade.
3. **Simplificar** com tolerância proporcional à resolução do zoom (algoritmos de reta como Douglas-Peucker preservam forma; os baseados em área, como Visvalingam, preservam volume visual). Polígonos menores que alguns pixels são removidos ou reduzidos a um ponto.
4. **Recortar** ao retângulo do bloco mais margem e **quantizar** para a grade inteira.
5. **Validar** geometrias, remover vértices repetidos e anéis degenerados.
6. **Codificar** em camadas, com tabela compartilhada de chaves e valores, e **comprimir**.
7. **Verificar orçamento**: se excedeu bytes ou número de feições, aplicar degradação progressiva: (a) reduzir detalhe de coordenadas (menor `extent` efetivo); (b) descartar feições pela regra da camada; (c) fundir feições vizinhas de mesmo atributo (útil para polígonos); (d) agrupar pontos (ver [23](./23-agregacao-espacial-para-visualizacao.md)). Interromper com erro registrado se ainda assim não couber.

Estratégias de descarte, da mais à menos preservadora de aparência: por atributo de importância > por tamanho (menores primeiro) > por fração uniforme > por espaçamento mínimo entre feições (aumentado até caber) > por bloco isolado (evitar, causa bordas inconsistentes). O limiar encontrado para fazer caber o bloco mais denso do zoom vale para o zoom inteiro.

### Pré-gerar versus gerar sob demanda

| Fator | Inclina para pré-gerar | Inclina para sob demanda |
|---|---|---|
| Frequência de mudança do dado | rara (dias ou mais) | alta (minutos) ou contínua |
| Razão leitura/escrita | muito alta | baixa |
| Cobertura e zoom máximo | moderados, custo total aceitável | muito grandes (global em zoom alto) |
| Complexidade do estilo e filtros no servidor | nenhuma (estilo no cliente) | filtros por usuário, tenant, data, atributos |
| Latência exigida no primeiro acesso | baixa e previsível | tolera cache frio |
| Capacidade do banco de origem | não pode absorver pico de leitura | absorve com índice e paralelismo |
| Custo operacional | armazenamento barato, geração em lote | banco e CPU dimensionados para pico |

Modelo híbrido dominante: pré-gerar zooms baixos e médios (poucos blocos, muita leitura, generalização cara) e gerar sob demanda os zooms altos (muitos blocos, cada um barato porque contém pouca geometria), com cache de resultado.

### Geração sob demanda a partir do banco

Cada requisição converte o endereço do bloco em retângulo na projeção da pirâmide e executa uma consulta que faz: seleção por interseção com índice espacial, transformação de coordenadas se necessário, recorte e quantização, codificação em formato de bloco. O serviço de aplicação pode ser fino (traduz URL em consulta). Cuidados:

- **Orçamento de tempo por bloco** com tempo-limite e resposta degradada ao estourar.
- **Zooms baixos sob demanda são caros**: percorrem muita geometria. Usar tabelas ou visões materializadas já generalizadas por faixa de zoom (várias resoluções da mesma camada) em vez de simplificar em tempo de consulta.
- **Paralelismo**: o agregador de codificação pode ser paralelizado quando há muita geometria de entrada.
- **Isolamento**: a geração compete com a carga transacional; preferir réplica de leitura.
- **Cache à frente** (CDN e cabeçalhos: ver [escalabilidade-e-performance](../escalabilidade-e-performance/)); a chave inclui versão do dado e escopo de acesso.

### Atualização incremental e invalidação

Unidade de invalidação é o bloco. Uma feição alterada afeta todos os blocos que ela intersecta, em **todos os zooms** em que está presente.

1. Ao mudar (inserir, mover, apagar, alterar atributo) uma feição, calcular a geometria *antes e depois* e o conjunto de blocos que intersectam a **união** das duas, mais margem, para cada zoom da camada em que a feição passa pelo filtro. Esse conjunto cresce com o tamanho da feição; uma feição pequena afeta poucos blocos por zoom, uma região grande afeta milhares.
2. Para zooms em que a generalização é *global* (limiar por zoom, fusão de vizinhos, agrupamento de pontos), uma mudança pode alterar blocos vizinhos que não a intersectam. Aceitar essa aproximação com reconstrução periódica completa, ou recalcular a vizinhança.
3. Registrar os blocos afetados numa **fila de blocos sujos** (endereço + versão) e regenerá-los de forma assíncrona. A versão do bloco sobe na transação que altera o dado, e o pedido passa a usar a chave nova na hora; para não estourar a origem com o cache vazio, agrupar pedidos simultâneos do mesmo bloco numa só geração e, se o caso tolerar atraso, responder com a versão anterior enquanto a nova é gerada (nunca quando a mudança foi de permissão).
4. Mudanças em lote grandes: regenerar a camada inteira em área (recorte por polígono de alteração) ou reconstruir a pirâmide e trocar atomicamente a versão.
5. **Arquivo único**: atualizar significa gerar um arquivo novo (reconstrução completa) ou combinar um arquivo da região inalterada com um arquivo da região regenerada; trocar o ponteiro de versão de forma atômica. Ferramentas de junção copiam blocos sem reprocessar geometrias, logo um bloco que já estourou o teto de bytes na união é descartado: aplicar o mesmo limite e zoom máximo nos dois conjuntos.
6. **Versionar a URL** do bloco (ou um sufixo de versão no caminho ou no cabeçalho de validação), em vez de depender de expiração. Porque: versão nova invalida todo o cache sem expurgo explícito.
7. Para dado de negócio muito volátil (posições), não usar bloco: usar fluxo de eventos e atualizar camada no cliente; o bloco serve o histórico ou o estado estável.

### Blocos de dados de negócio e controle de acesso

Autorização geral: ver [identidade-e-acesso](../identidade-e-acesso/). Aqui, o que é específico de bloco:

- **O bloco é um recurso compartilhável pelo cache.** Se o conteúdo varia por usuário, a variação deve estar na chave (identificador do escopo: tenant, papel, conjunto de permissões) ou o bloco não pode ser cacheado em camada pública.
- **Filtrar na origem**: aplicar a política de acesso na consulta que seleciona feições e atributos, e remover atributos não autorizados antes de codificar. Estilo do cliente não é controle de acesso.
- **Escopo pequeno e estável por chave**: preferir poucos escopos distintos (por tenant, por papel) a um escopo por usuário, para manter eficiência de cache.
- **Credencial no pedido de bloco**: o cliente envia token em cada requisição; o servidor valida *antes* de consultar a origem; tokens com validade curta; blocos não carregam credenciais.
- **Vazamento por existência**: o próprio bloco existir ou não, ou seu tamanho, pode revelar presença de feição. Quando a existência é sensível, devolver o mesmo formato vazio para "não existe" e "não autorizado".
- **Vazamento por zoom**: níveis baixos agregam ou generalizam; confirmar que a generalização não revela uma posição individual protegida (ver [24](./24-privacidade-de-dados-de-localizacao.md)).
- **Vazamento pelo pedido**: o endereço do bloco diz ao servidor de mapas que área a pessoa olha; se o servidor é de terceiro, vale a regra 24 do [24](./24-privacidade-de-dados-de-localizacao.md).
- **Camada privada sobre mapa base público**: servir em endpoints e domínios de política de cache separados.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Cliente estiliza, rotaciona, inclina, destaca ou filtra por atributo | Bloco vetorial | Bloco de imagem |
| Dado é imagem (satélite, aéreo) ou grade contínua | Bloco de imagem | Vetorial |
| Estilo fixo, cliente simples, desenho cartográfico complexo no servidor | Bloco de imagem desenhado no servidor | Vetorial com folha de estilo |
| Dado muda raramente, muita leitura | Pré-gerar e empacotar em arquivo único | Sob demanda com cache |
| Dado muda em minutos ou depende de usuário, tenant ou filtro | Sob demanda a partir do banco | Pré-gerar por versão |
| Zoom baixo, muita geometria por bloco | Pré-gerar, ou ler de tabela já generalizada | Sob demanda direto |
| Zoom alto, pouca geometria por bloco | Sob demanda com cache | Pré-gerar só se tráfego justificar |
| Detalhe dos dados acaba no zoom Z | Gerar até Z e sobreampliar acima | Gerar mais níveis |
| Bloco estoura o teto de bytes | Degradar por importância, fundir, agrupar, reduzir detalhe | Aumentar zoom máximo para dividir a área |
| Mudança afeta poucas feições | Fila de blocos sujos e regeneração incremental | Reconstruir a pirâmide e trocar versão |
| Mudança em massa ou generalização global | Reconstrução completa com troca atômica | Incremental por área |
| Camada com dado privado por escopo | Autorizar na origem, escopo na chave de cache | Camada pública sem escopo |
| Dado altamente volátil (posições ao vivo) | Fluxo de eventos, sem blocos | Bloco com versão curta |
| Bloco vazio | Resposta vazia válida | Nunca erro |

> Nota (posição minoritária): parte das fontes sugere sempre gerar sob demanda a partir do banco por simplicidade operacional e por evitar uma etapa de lote; a posição dominante em mapas base e dados estáveis é pré-gerar, porque a latência é previsível e o custo de leitura cai. Outra posição minoritária defende bloco de imagem de 256 pixels como padrão; a dominante em clientes atuais é 512 pixels com desenho no cliente, mantendo 256 para compatibilidade com serviços legados de imagem.

> Nota (posição minoritária): alguns pipelines desativam a simplificação ou o descarte no zoom máximo para preservar geometria original; a posição dominante é manter simplificação apenas no que a resolução do bloco não resolve, e conservar a geometria completa no zoom máximo (detalhe máximo), cortando por tamanho de bloco.

## Checklist

**Ao planejar**
- [ ] Decidiu vetorial ou imagem por camada, com base em estilo dinâmico, interação e natureza do dado.
- [ ] Fixou esquema de endereçamento, origem da linha, tamanho do bloco e projeção, e registrou no contrato.
- [ ] Definiu zoom mínimo e máximo por camada e regra de seleção de feições por zoom (atributo de importância).
- [ ] Definiu teto de bytes e de número de feições por bloco e política de degradação.
- [ ] Definiu margem de sobreposição e `extent` da grade.
- [ ] Escolheu pré-gerar, sob demanda ou híbrido, justificado por frequência de mudança e razão leitura/escrita.
- [ ] Decidiu formato de entrega da pirâmide pré-gerada (arquivo único com índice interno e leitura parcial, ou diretório de arquivos).
- [ ] Planejou propagação de mudanças: cálculo de blocos afetados, fila de blocos sujos, versionamento de URL.
- [ ] Separou estilo, glifos e ícones em recursos versionados.
- [ ] Para camadas privadas: política de acesso aplicada na origem, escopo na chave de cache, tratamento de existência e de generalização.
- [ ] Estimou o número de blocos (`4^z` na área coberta) e o custo de geração e armazenamento.

**Ao revisar**
- [ ] Nenhum bloco ultrapassa o teto de bytes; as regiões mais densas foram testadas.
- [ ] O descarte usa limiar global por zoom; não há bordas com feição presente de um lado e ausente do outro.
- [ ] Polígonos continuam válidos após simplificar e quantizar; sentido de enrolamento correto.
- [ ] Bloco vazio responde com sucesso e corpo vazio.
- [ ] Blocos acima do zoom máximo são sobreampliados no cliente, não gerados.
- [ ] A chave de cache contém versão do dado e escopo de acesso; camada privada nunca servida por cache público sem escopo.
- [ ] Atributos sensíveis não aparecem no bloco, mesmo sem uso no estilo.
- [ ] Um teste de atualização regenera exatamente os blocos esperados, em todos os zooms afetados.
- [ ] Mudar o estilo não exige regenerar nem invalidar blocos.
- [ ] Origem de eixos conferida (mapa não aparece invertido).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Mapa de ponta-cabeça ou deslocado um nível de zoom | Fixar origem da linha e tamanho de bloco no contrato; converter na borda do serviço |
| Bloco de centenas de KB ou mais em áreas urbanas e cliente lento | Regra de importância por zoom, descarte, fusão, redução de detalhe, teto de bytes |
| Feições somem ao longo da borda entre blocos | Margem de sobreposição; descarte global por zoom, não por bloco |
| Linhas e rótulos cortados na emenda | Aumentar margem de sobreposição |
| Polígonos preenchidos ao contrário ou com buracos após simplificar | Validar e reparar após quantizar; conferir sentido de enrolamento |
| Pirâmide global gerada até zoom máximo para dado regional | Gerar só a cobertura dos dados e zoom máximo real; sobreampliar |
| Banco saturado no zoom baixo sob demanda | Tabelas já generalizadas por faixa de zoom, ou pré-gerar zooms baixos |
| Milhões de arquivos pequenos no armazenamento | Arquivo único com índice interno e leitura parcial |
| Atualizar arquivo único no local | Reconstruir e trocar versão de forma atômica |
| Regenera pirâmide inteira a cada alteração pequena | Calcular blocos afetados (antes e depois) e regenerar só eles |
| Usuário vê feições de outro tenant | Autorizar na origem; escopo na chave de cache; teste de isolamento |
| Atributo sensível presente no bloco, escondido só pelo estilo | Remover do bloco; estilo não é controle de acesso |
| Erro para bloco sem feição | Resposta vazia válida |
| Imagem borrada ao ampliar | Vetorial, ou gerar mais zooms de imagem |
| Estilo embutido nos dados; mudar cor exige regenerar | Folha de estilo separada e versionada |
| Cache nunca invalida ou expurga tudo a cada mudança | URL com versão; invalidação por bloco sujo |
| Pontos individuais em bloco de zoom baixo viram milhares | Agrupar ou amostrar por zoom (ver [23](./23-agregacao-espacial-para-visualizacao.md)) |

## Exemplo agnóstico

Camada de "lojas" (pontos) e "zonas de entrega" (polígonos) servidas em blocos vetoriais sob demanda, com escopo por tenant e fila de invalidação.

```text
# Configuração da camada (dado + regra de zoom; estilo fica fora)
camada "zonas":
  zoom_min = 4, zoom_max = 16
  importancia = atributo "prioridade" (maior primeiro)
  area_minima_px(z) = 4                    # abaixo disso, remove ou vira ponto
  teto_bytes = 400_000, teto_feicoes = 50_000
  extent = 4096, margem = 64               # em unidades da grade do bloco

# Endereço -> retângulo
funcao retangulo(z, col, linha):
  n = 2^z
  # esquema com origem no canto superior esquerdo; col, linha em [0, n-1]
  retornar retangulo_na_projecao(col/n, linha/n, (col+1)/n, (linha+1)/n)

# Requisição
funcao obter_bloco(z, col, linha, credencial):
  escopo = autorizar(credencial)                       # falha => resposta vazia padrão
  versao = versao_bloco(camada, z, col, linha)          # lida ANTES dos dados e do mesmo armazenamento (réplica atrasada não serve); ausente = 0
  chave  = (camada, z, col, linha, versao, escopo.id)
  se cache.tem(chave): retornar cache.get(chave)

  caixa    = retangulo(z, col, linha) expandido por margem
  tol      = resolucao(z) * 0.5
  feicoes  = SELECT * FROM zonas
             WHERE geom INTERSECTS caixa
               AND tenant IN escopo.tenants          # filtro na origem
               AND prioridade >= limiar_prioridade(z) # limiar global por zoom
  feicoes  = simplificar(feicoes, tol)
  feicoes  = recortar_e_quantizar(feicoes, caixa, extent)
  feicoes  = validar_poligonos(feicoes)
  feicoes  = remover_atributos_nao_autorizados(feicoes, escopo)

  bloco = codificar(feicoes, nome="zonas", extent=extent)
  enquanto tamanho(bloco) > teto_bytes e passos < 4:
    feicoes = degradar(feicoes)                      # menos detalhe, descarta menores, funde vizinhas
    bloco   = codificar(feicoes, ...)
  se tamanho(bloco) > teto_bytes: registrar_erro(z, col, linha); retornar vazio

  cache.set(chave, bloco, validade_longa)              # se o dado mudou no meio, isto fica sob a versão antiga, que ninguém mais pede
  retornar bloco

# Invalidação incremental
ao_alterar(feicao_antes, feicao_depois):
  zona = uniao(geom(feicao_antes), geom(feicao_depois))
  para z em [zoom_min .. zoom_max] onde feicao passa no filtro de z:
    para (col, linha) em blocos_que_intersectam(zona, z, com_margem):
      versao_bloco(camada, z, col, linha) += 1         # na MESMA transação da alteração do dado
      fila_blocos_sujos.adicionar(camada, z, col, linha)
  # só a chave dos blocos afetados muda; os demais continuam válidos (versão do conjunto mudaria todas)
  # trabalhador regenera os blocos sujos mais pedidos na chave nova; a antiga expira sozinha

# Mapa base pré-gerado
pre_gerar(zoom 0..14, area_coberta) -> arquivo_unico (indice interno, blocos ordenados por curva,
                                                      blocos idênticos deduplicados)
servir: ler indice (faixa inicial de bytes) + faixa de bytes do bloco; acima de 14, cliente sobreamplia
```

## Referências

**Livros**
- Regina Obe e Leo Hsu, *PostGIS in Action* (3ª ed.), capítulo 17 (uso em aplicações web) — https://www.manning.com/books/postgis-in-action-third-edition — embasa: geração de blocos vetoriais a partir do banco, simplificação de geometrias para mapas web. (Página da editora aberta; o texto do capítulo não foi aberto: citado por conhecimento consolidado, confirmado pela documentação do PostGIS e pelas fontes abaixo.)

**Artigos/papers**
- (nenhum artigo acadêmico aberto para este tópico)

**Blogs**
- Crunchy Data, "Serving Dynamic Vector Tiles from PostGIS" — https://www.crunchydata.com/blog/dynamic-vector-tiles-from-postgis — embasa: recorte e quantização no banco, serviço fino que traduz endereço em consulta, filtro por interseção.
- Paul Ramsey, "Waiting for PostGIS 3: ST_AsMVT Performance" (Crunchy Data) — https://www.crunchydata.com/blog/waiting-for-postgis-3-st_asmvt-performance — embasa: etapas do custo de geração (coletar, simplificar, recortar, codificar) e paralelismo do agregador.

**Sites/guias de referência**
- Mapbox Vector Tile Specification 2.1 — https://github.com/mapbox/vector-tile-spec/tree/master/2.1 — embasa: estrutura de camadas, extent, coordenadas inteiras, geometria fora do bloco como margem, tipos de geometria.
- OpenStreetMap Wiki, Slippy map tilenames — https://wiki.openstreetmap.org/wiki/Slippy_map_tilenames — embasa: fórmulas de endereçamento, 4^z blocos por nível, esquema de origem superior versus inferior.
- Documentação do Tippecanoe — https://github.com/felt/tippecanoe — embasa: estratégias de descarte, tetos de tamanho e feições, simplificação, fusão, zoom máximo e atualização incremental com junção de conjuntos.
- Documentação do PMTiles (Protomaps) — https://docs.protomaps.com/pmtiles/ — embasa: arquivo único de pirâmide com leitura por faixa de bytes, deduplicação, limitação de arquivo somente leitura.
- Especificação PMTiles v3 — https://github.com/protomaps/PMTiles/blob/main/spec/v3/spec.md — embasa: identificador por curva de Hilbert, diretório raiz nos primeiros 16 KiB, deduplicação por deslocamento, compressão separada de blocos e diretórios.
- OGC API – Tiles, Parte 1 — https://docs.ogc.org/is/20-057/20-057.html — embasa: conjunto de matrizes de blocos, limites de cobertura, endereçamento por matriz/linha/coluna, formatos de bloco.
- Documentação de ST_AsMVT (PostGIS) — https://postgis.net/docs/ST_AsMVT.html — embasa: agregador de codificação, extent padrão, múltiplas camadas por concatenação, restrição de coleções de geometrias.
- MapLibre Style Spec, fontes — https://maplibre.org/maplibre-style-spec/sources/ — embasa: fontes vetorial e imagem, zoom máximo e sobreampliação, tamanho de bloco, ordem de linha xyz/tms.
- MapLibre Style Spec, glifos — https://maplibre.org/maplibre-style-spec/glyphs/ — embasa: glifos por pilha de fontes e faixa de 256 codepoints, carregados sob demanda.
- Documentação da Mapbox, padrões de blocos vetoriais — https://docs.mapbox.com/data/tilesets/guides/vector-tiles-standards/ — embasa: margem de sobreposição, simplificação que inverte enrolamento ou invalida polígonos.
- Documentação da Mapbox, nível de zoom — https://docs.mapbox.com/help/glossary/zoom-level/ — embasa: resolução por zoom, tamanho de bloco 256 versus 512.
