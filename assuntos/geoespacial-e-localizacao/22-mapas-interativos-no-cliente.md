---
assunto: geoespacial-e-localizacao
topico: mapas-interativos-no-cliente
resumo: "Como arquitetar um mapa dentro de uma aplicação: câmera, camadas, renderização por GPU versus elementos de documento, carregamento por viewport, sincronização com lista e URL, animação, seleção, edição, rótulos, offline e acessibilidade."
quando_ler: "ao projetar ou revisar a tela de mapa de uma aplicação web ou móvel, ao decidir como exibir muitas feições, ou ao ligar mapa, lista e estado da página"
relacionados: [geoespacial-e-localizacao/21-tiles-de-mapa-vetoriais-e-raster, geoespacial-e-localizacao/23-agregacao-espacial-para-visualizacao, geoespacial-e-localizacao/19-rastreamento-em-tempo-real-e-ingestao-de-posicoes, geoespacial-e-localizacao/09-cercas-geograficas, geoespacial-e-localizacao/03-sistemas-de-referencia-de-coordenadas-e-projecoes, geoespacial-e-localizacao/17-fontes-de-posicao-e-exatidao, arquitetura-de-clientes, escalabilidade-e-performance]
---
# Mapas interativos no cliente

## Conceitos

**Mapa como visão de um estado, não como dono dele.** O componente de mapa é uma projeção de dados (feições) através de uma **câmera**. A câmera é um pequeno conjunto de parâmetros: centro, zoom, rotação (bearing) e inclinação (pitch), mais um recuo (padding) para áreas ocupadas por painéis sobrepostos. O **viewport** é a região do terreno visível para uma câmera e um tamanho de tela. Com rotação ou inclinação diferente de zero, o viewport não é um retângulo alinhado aos eixos; a caixa envolvente (bounding box) que o descreve é a menor que o contém e inclui área que o usuário não vê.

**Fontes, camadas e estilo declarativo.** Um mapa moderno separa três coisas:
- **Fonte** (source): de onde vêm os dados (tiles de vetor ou raster, coleção de feições em memória, imagem, vídeo).
- **Camada** (layer): como uma fonte é desenhada (preenchimento, linha, círculo, símbolo, raster, extrusão, calor). Toda camada, exceto o fundo, referencia uma fonte. Camada de tiles vetoriais exige nomear a subcamada interna do tile; camada de feições em memória a proíbe.
- **Estilo**: documento declarativo com a lista ordenada de fontes e camadas, além de recursos (fontes tipográficas, ícones). A ordem da lista é a ordem de desenho: a última fica por cima. Dentro de uma camada, uma chave de ordenação por feição controla qual aparece acima.

Propriedades de **layout** afetam geometria e posicionamento do que será desenhado (visibilidade, campo de texto, ícone). Propriedades de **paint** afetam apenas aparência (cor, opacidade, raio) e muitas aceitam interpolação por zoom, expressões por dado e **estado por feição**. Mudar paint é barato; mudar layout ou dados exige recomputar geometria.

**Dois modelos de renderização.**
- **Aceleração por GPU (canvas único):** o mapa inteiro, incluindo marcadores como feições, é desenhado num único elemento gráfico por buffers e shaders. Custo cresce com vértices e pixels preenchidos, não com o número de elementos de documento. Suporta dezenas ou centenas de milhares de feições, e milhões quando os dados vêm como arrays tipados.
- **Elementos de documento (DOM ou SVG) por marcador:** cada marcador é um nó no documento, posicionado por transformação de estilo. É fácil estilizar, receber foco, ter nome acessível e ser tratado por eventos nativos. O custo cresce com o número de nós: layout, estilo, memória e eventos. Na prática, centenas já pesam em celular; milhares travam o arrasto.

Existe um meio-termo: desenhar vetores num canvas 2D em vez de SVG (menos nós, sem GPU). Escala melhor que nós individuais, pior que GPU.

**Carregamento guiado pelo viewport.** Nem todo dado cabe no cliente. O cliente pede ao servidor só o que a câmera mostra: caixa envolvente, nível de zoom e filtros. Tiles (tópico [21](./21-tiles-de-mapa-vetoriais-e-raster.md)) são a forma padronizada; para dados dinâmicos de domínio (veículos, pedidos), a consulta por caixa envolvente é a forma comum.

**Seleção (picking).** Descobrir qual feição está sob um ponto da tela. Duas técnicas: consultar a geometria projetada das feições já desenhadas (com tolerância em pixels) ou renderizar uma passada fora da tela com identificadores no lugar de cores. A segunda custa uma renderização extra por camada selecionável.

**Rótulos e colisão.** Rótulos e ícones são posicionados por um algoritmo de colisão sobre um índice espacial em tela (grade). O objetivo: sem sobreposição, respeito à prioridade, estabilidade durante gestos de câmera e tratamento global entre fontes. A colisão é recomputada ao longo do movimento, com pequena latência aceitável na detecção de nova colisão.

**Offline.** Pacotes de região: o cliente baixa, para uma caixa envolvente e uma faixa de zoom, todos os tiles, fontes tipográficas e ícones que o estilo exige, e os guarda localmente. O número de tiles quadruplica a cada nível de zoom (de z10 a z16, o último nível tem 4.096 vezes mais), então o pacote precisa ser limitado.

**Acessibilidade.** O canvas do mapa é conteúdo não textual. Quem não vê, usa leitor de tela, teclado ou comando por voz não consegue extrair feições dele. A solução arquitetural é oferecer **o mesmo conteúdo por outro caminho** (lista, tabela, texto), mais controles operáveis sem ponteiro.

## Regras

### Arquitetura e renderização
1. **DEVE** tratar o mapa como visão de um estado da aplicação (consulta atual, seleção, câmera), e não como fonte da verdade. Porque: duas fontes da verdade (mapa e lista) divergem, e o mapa não se serializa em URL sozinho.
2. **DEVE** representar feições como camadas do mapa, e não como um elemento de documento por feição, quando o número esperado passar de algumas centenas. Porque: o custo de nós de documento cresce linearmente e trava o arrasto em dispositivos modestos.
3. **DEVE** reservar elementos de documento para poucos elementos ricos (o item selecionado, um popup, um cartão com ação), mantendo o resto na camada de GPU. Porque: dá a riqueza de estilo e de acessibilidade onde importa sem pagar o custo geral.
4. **DEVE** definir estilo declarativo: fontes e camadas descritas por dados, com a ordem de desenho explícita. Porque: permite trocar tema, alternar camadas e testar sem código imperativo espalhado.
5. **DEVE** inserir camadas de domínio em posição explícita da pilha (acima do mapa-base e abaixo dos rótulos do mapa-base, quando for o caso). Porque: inserir "no fim" cobre rótulos e estradas por acaso.
6. **DEVERIA** limitar cada camada por faixa de zoom (zoom mínimo e máximo) e por filtro. Porque: evita avaliar filtros e desenhar feições onde não há pixels suficientes para mostrá-las.
7. **DEVERIA** agrupar camadas que diferem só em paint e usar expressões por dado, em vez de uma camada por categoria. Porque: camadas com mesma fonte, filtro e layout são desenhadas em lote.
8. **DEVERIA** reduzir vértices e precisão: simplificar geometria por tolerância, limitar casas decimais (6 equivalem a cerca de 10 cm, além da exatidão de qualquer receptor comum), remover propriedades não usadas. Porque: reduz memória, transferência e tempo de desenho.
9. **EVITAR** desenhar mais pontos do que pixels úteis. Em zoom baixo, agregue (tópico [23](./23-agregacao-espacial-para-visualizacao.md)). Porque: milhares de pontos sobrepostos custam preenchimento e não informam.

### Dados dinâmicos e estáticos
10. **DEVE** separar dados estáticos de dinâmicos em fontes distintas. Porque: atualizar uma fonte em memória reprocessa a fonte inteira; isolar o dinâmico reduz o trabalho a cada atualização.
11. **DEVE** usar tiles (ou fonte fatiada em tiles no cliente) para conjuntos grandes e quase estáticos, em vez de entregar um documento único. Porque: carrega só o visível e usa geometria simplificada por zoom.
12. **DEVERIA** para dados dinâmicos grandes, enviar atributos em formato binário compacto (arrays tipados) e preparar o buffer em thread de segundo plano. Porque: evita milhões de objetos pequenos e pausas de coleta de lixo.
13. **DEVERIA** limitar o zoom máximo de geração de tiles para pontos e usar margem zero de tile quando as feições são pontos isolados. Porque: reduz tiles e tamanho sem perda visível.

### Carregamento por viewport
14. **DEVE** disparar a busca ao fim do movimento (evento de fim de movimento da câmera), nunca a cada quadro do arrasto. Porque: o arrasto gera dezenas de eventos por segundo.
15. **DEVE** aplicar atraso de estabilização (debounce) de algumas centenas de milissegundos ao fim do movimento, e ignorar mudanças de câmera menores que um limiar (por exemplo, menos de uma fração do viewport sem mudança de zoom). Porque: gestos curtos e encadeados não precisam de nova consulta.
16. **DEVE** cancelar a requisição em voo quando outra mais nova começa, usando um sinal de cancelamento, e descartar respostas que cheguem fora de ordem pela comparação de um número de geração da consulta. Porque: sem isso, uma resposta lenta e antiga sobrescreve a atual.
17. **DEVERIA** consultar uma caixa levemente maior que o viewport (margem de 10 a 30 por cento) e reaproveitar o resultado enquanto a câmera ficar dentro dela. Porque: o primeiro arrasto pequeno não dispara nova busca.
18. **DEVERIA** quando a consulta é por viewport, normalizar a caixa para uma grade (arredondar a limites de células), para melhorar acerto de cache HTTP e de cache de servidor. Porque: caixas arbitrárias nunca se repetem.
19. **DEVE** manter os dados antigos visíveis (com indicador discreto de carregamento) até os novos chegarem, e trocar tudo de uma vez. Porque: limpar antes e redesenhar depois faz o conteúdo piscar.
20. **DEVE** definir limite de feições por resposta e, ao exceder, devolver agregado ou informar "mais resultados, aproxime o zoom". Porque: consulta sem limite derruba servidor e cliente.
21. **DEVE** aplicar rate limit e orçamento de requisições no servidor mesmo com debounce no cliente. Porque: o cliente pode ser alterado ou ter bugs.
22. **DEVE** tratar coordenadas que cruzam a linha do antimeridiano como duas caixas. Porque: caixa com oeste maior que leste, enviada ingenuamente, retorna vazio ou o mundo todo (ver [04](./04-distancia-e-geometria-na-esfera-e-no-plano.md)).

### Sincronização entre mapa, lista e URL
23. **DEVE** ter um único estado da tela (consulta, filtros, identificador selecionado, câmera) do qual mapa e lista derivam. Porque: assim, selecionar na lista e no mapa percorre o mesmo caminho.
24. **DEVE** distinguir câmera movida pelo usuário de câmera movida pelo código, para não gerar laço (mapa move, filtra a lista, lista recentra o mapa). Porque: eventos de movimento disparam nos dois casos.
25. **DEVE** decidir explicitamente a regra de coerência: "lista mostra o que está no viewport" ou "mapa mostra o que está na lista". Porque: as duas coisas ao mesmo tempo causam o laço do item anterior.
26. **DEVERIA** gravar na URL centro, zoom e identificador selecionado, com atualização por substituição (não empilhando histórico a cada pixel) e arredondada (centro com poucas casas, zoom com uma casa). Porque: permite compartilhar o link e restaurar a visão, sem poluir o botão voltar.
27. **DEVERIA** gravar o estado na URL com atraso de estabilização, no mesmo ponto do fim do movimento. Porque: gravar a cada quadro derruba o desempenho de navegação.
28. **DEVERIA** restaurar a câmera a partir da URL antes do primeiro desenho, sem animação. Porque: evita voo inicial do mundo até o ponto.
29. **DEVERIA** ao selecionar item da lista, mover a câmera apenas se o item estiver fora do viewport útil (descontado o recuo de painéis). Porque: mover sempre desorienta.

### Animação de objetos em movimento
30. **DEVE** desacoplar a taxa de chegada das posições da taxa de desenho: posições chegam em intervalos irregulares; o desenho acontece a cada quadro. Porque: ligar um ao outro gera saltos.
31. **DEVE** interpolar a posição exibida entre as duas últimas posições conhecidas, com a duração igual ao intervalo observado entre elas (ou ao intervalo médio), calculada com o relógio do quadro. Porque: duração fixa dá parada ou salto quando o intervalo varia.
32. **DEVERIA** exibir o objeto com pequeno atraso fixo em relação ao tempo real (buffer de interpolação de 1 a 2 intervalos típicos). Porque: sempre há duas posições para interpolar; extrapolar prediz e depois corrige com salto.
33. **DEVERIA** ao extrapolar (quando o dado atrasou), limitar a extrapolação a poucos segundos, reduzir a velocidade gradualmente e marcar o objeto como desatualizado. Porque: continuar a velocidade indefinidamente mostra o veículo atravessando quarteirões que ele não atravessou.
34. **DEVERIA** quando o salto de correção for grande (acima de um limiar de distância), teleportar em vez de animar. Porque: deslizar centenas de metros em um quadro parece movimento real e engana.
35. **DEVERIA** quando houver rota casada à malha viária (tópico [18](./18-casamento-de-trajetoria-com-o-mapa.md)), interpolar ao longo da linha da rota por distância percorrida, não em linha reta entre os pontos. Porque: o objeto não corta esquinas.
36. **DEVERIA** interpolar o rumo pelo menor arco angular (considerando a volta em 360 graus). Porque: de 350 para 10 graus, o ícone não gira 340 graus.
37. **DEVE** pausar a animação quando a aba fica oculta e cancelar o laço ao desmontar o componente. Porque: laço órfão consome CPU e bateria, e acumula na troca de telas.
38. **DEVE** respeitar a preferência do sistema por movimento reduzido: sem transições longas de câmera e com atualização direta de posição. Porque: faz parte da acessibilidade e vale para movimento automático por mais de 5 segundos (pausa, parar, ocultar).
39. **DEVERIA** atualizar só a fonte dos objetos em movimento, e só a cada quadro necessário (limite de 30 por segundo costuma bastar). Porque: cada atualização de fonte em memória reprocessa seus dados.

### Seleção e toque
40. **DEVE** consultar feições renderizadas num retângulo de poucos pixels ao redor do toque (raio de 8 a 12 pixels no dedo, menor no mouse), ordenadas pela ordem de desenho. Porque: um ponto exato no dedo erra o alvo.
41. **DEVE** restringir a consulta às camadas selecionáveis. Porque: evita retornar feições do mapa-base e custa menos.
42. **DEVERIA** guardar a seleção e o destaque como **estado por feição** (identificador estável da feição → marcado) em vez de reescrever dados ou camadas. Porque: muda só o paint, sem reprocessar geometria.
43. **DEVE** garantir identificador estável e único por feição (promovido de uma propriedade de domínio quando o tile não traz id numérico). Porque: sem id, estado por feição, deduplicação em fronteira de tile e sincronização com a lista não funcionam.
44. **DEVERIA** quando uma feição foi cortada em vários tiles, deduplicar pelo identificador antes de contar ou listar. Porque: o mesmo objeto aparece uma vez por tile que o toca.
45. **EVITAR** destaque por hover como única forma de revelar informação. Porque: toque e teclado não têm hover.
46. **DEVERIA** para alvos pequenos (pontos densos), oferecer área de toque maior que o desenho e seleção por lista dos itens sob o ponto quando mais de um cair no raio. Porque: desambiguação é melhor que acerto aleatório.

### Desenho e edição de geometrias
47. **DEVE** manter a geometria em edição como estado separado do dado persistido, com ações de aplicar e descartar. Porque: edição parcial não deve vazar para a consulta nem para o servidor.
48. **DEVE** validar a geometria antes de enviar: anel fechado, sem autointerseção, orientação, número mínimo de vértices, limites de área e de vértices (ver [05](./05-predicados-e-operacoes-espaciais.md)). Porque: a validação do servidor é a final, mas o feedback imediato evita viagem perdida.
49. **DEVE** oferecer teclado e entrada alternativa (digitar coordenadas, lista de vértices com mover e remover) para criar e editar formas. Porque: desenhar por arrasto de ponteiro exclui quem não o usa e viola a exigência de alternativa ao arrasto.
50. **DEVERIA** oferecer desfazer e refazer por pilha de estados da geometria. Porque: o erro de um vértice não deve custar o desenho inteiro.
51. **DEVERIA** aplicar encaixe (snap) a vértices e arestas de outras feições com tolerância em pixels, desligável. Porque: fronteiras sem vãos nem sobreposições.
52. **DEVERIA** exibir o perímetro, a área e a contagem de vértices ao vivo, e limitar o tamanho de áreas de cerca geográfica (tópico [09](./09-cercas-geograficas.md)). Porque: formas enormes ou com milhares de vértices tornam a consulta cara.
53. **DEVERIA** simplificar o resultado de desenho à mão livre antes de salvar. Porque: o gesto produz centenas de vértices redundantes.

### Rótulos
54. **DEVE** deixar a colisão de rótulos a cargo do motor do mapa, com prioridade definida por atributo de negócio (por exemplo, importância), não por ordem de chegada. Porque: o resultado depende de prioridade e fica estável durante a navegação.
55. **DEVERIA** permitir âncoras alternativas de rótulo (acima, abaixo, esquerda, direita) para o motor tentar antes de ocultar. Porque: mostra mais rótulos sem sobrepor.
56. **DEVERIA** colocar camadas de rótulos de fontes diferentes no mesmo conjunto de colisão (mesma fonte composta ou mesmo mecanismo de colisão entre fontes). Porque: rótulos de fontes separadas só colidem entre si se o motor os trata juntos.
57. **EVITAR** forçar sobreposição de ícones e rótulos em camadas densas como correção de "sumiço". Porque: aumenta desempenho e esconde a ilegibilidade; só vale quando a sobreposição é desejada (pontos densos sem rótulo).

### Offline
58. **DEVE** tratar o pacote de região como cache: pode ser apagado pelo sistema, estar incompleto ou desatualizado. Verifique completude antes de usar e permita baixar de novo. Porque: armazenamento sob pressão remove dados.
59. **DEVE** estimar o número de tiles e o tamanho antes de baixar, recusar acima de um limite configurado, e exibir progresso, pausa e retomada. Porque: tiles crescem rápido com o zoom e o download falha ou consome o armazenamento do usuário.
60. **DEVERIA** limitar região (área pequena, faixa de zoom curta) e priorizar estilo leve (poucas camadas, fontes tipográficas essenciais). Porque: pacote pequeno baixa, atualiza e cabe.
61. **DEVERIA** versionar o pacote e o estilo juntos; trocar estilo exige novo pacote. Porque: o estilo define quais tiles, fontes e ícones são necessários.
62. **DEVE** testar o cliente sem rede: sem tile, o mapa mostra fundo e dados de domínio locais, nunca tela quebrada. Porque: falha de rede é regra, não exceção, em campo.
63. **DEVE** nos dados de domínio offline, seguir a persistência e a sincronização do cliente (assunto [arquitetura-de-clientes](../arquitetura-de-clientes/)). Porque: este tópico cobre só o mapa.

### Acessibilidade
64. **DEVE** oferecer o conteúdo do mapa em forma não gráfica: lista ou tabela dos mesmos itens, com os mesmos filtros e a mesma seleção, na mesma página. Porque: é a alternativa textual exigida para conteúdo não textual e o único acesso a feições para leitor de tela.
65. **DEVE** garantir que todas as funções do mapa funcionem por teclado: mover, ampliar, reduzir, selecionar item, abrir detalhes, fechar, e criar ou editar geometria. Porque: é requisito de nível A de acessibilidade.
66. **DEVE** oferecer alternativa de gesto simples (botões de ampliar e reduzir, botões de mover) para gestos de pinça, de multitoque e de arrasto. Porque: usuários com limitação motora não conseguem esses gestos.
67. **DEVE** dar a cada controle e marcador interativo nome acessível único e descritivo, ordem de foco lógica e indicador de foco visível. Porque: o nome acessível é o que o leitor de tela anuncia.
68. **DEVE** anunciar mudanças relevantes (resultados atualizados, item selecionado, "N resultados na área") numa região viva educada, esperando o fim do movimento e limitando a frequência. Porque: anunciar a cada quadro inunda o leitor de tela.
69. **DEVE** respeitar contraste mínimo de 3:1 para componentes gráficos e de 4,5:1 para texto, e não usar cor como único meio de informação (forma, ícone, padrão, rótulo). Porque: daltônicos e baixa visão perdem a categoria.
70. **DEVE** garantir alvos de toque de tamanho mínimo (24 por 24 pixels CSS no mínimo; 44 por 44 como alvo recomendado) ou espaçamento suficiente. Porque: pontos minúsculos são inatingíveis com o dedo.
71. **DEVERIA** listar os atalhos de teclado perto do mapa e expô-los ao software assistivo. Porque: o mapa não anuncia que tem atalhos.
72. **DEVERIA** evitar marcar o mapa inteiro como aplicação (papel que suspende o modo de leitura) a menos que haja suporte completo de teclado. Porque: o papel de aplicação muda a navegação do leitor de tela e exige que tudo esteja coberto.
73. **DEVERIA** nos mapas decorativos, ocultar do software assistivo e remover da ordem de foco. Porque: um mapa sem função informativa não deve gerar ruído.
74. **DEVERIA** dar ao usuário escape do mapa (tecla de saída do foco) e opção de tela cheia. Porque: o foco não pode ficar preso e o teclado precisa chegar ao resto da página.
75. **DEVE** testar com teclado apenas e com ao menos um leitor de tela, a cada plugin ou camada nova. Porque: extensões costumam degradar a acessibilidade silenciosamente.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Até algumas centenas de marcadores, com conteúdo rico por marcador | Elementos de documento por marcador (nome acessível e foco nativos) | Camada de GPU |
| Milhares a centenas de milhares de feições | Camada de GPU com tiles ou fonte em memória fatiada | Agregar antes (tópico [23](./23-agregacao-espacial-para-visualizacao.md)) |
| Mais de ~1 milhão de pontos, ou atualização contínua pesada | Biblioteca de camadas de GPU com atributos binários e várias camadas em partes | Tiles gerados no servidor |
| Dado quase estático e grande | Tiles vetoriais pré-gerados (tópico [21](./21-tiles-de-mapa-vetoriais-e-raster.md)) | Fonte em memória com tolerância e margem ajustadas |
| Dado muda a cada segundos (veículos) | Fonte separada só com o dinâmico, atualizada em lote por intervalo | Fonte única, aceitando reprocessar tudo |
| Dado dinâmico de domínio com filtro (pedidos, lojas) | Consulta por caixa envolvente ao fim do movimento, com debounce, cancelamento e limite | Carregar tudo uma vez, se couber em poucos milhares |
| Resultado excede o limite por consulta | Agregar por célula e mostrar contagem, ou pedir zoom | Truncar sem avisar (não faça) |
| Destaque e seleção | Estado por feição | Reescrever dados ou camada |
| Posições chegam irregulares | Buffer de 1 a 2 intervalos e interpolação por quadro | Extrapolar curto, marcar como desatualizado, teleportar acima do limiar |
| Veículo em rota conhecida | Interpolar ao longo da linha da rota | Interpolação reta entre pontos |
| Mapa e lista mostram a mesma coisa | Estado único; lista deriva do viewport ou dos filtros (escolha uma regra) | Sincronização bidirecional ad hoc (laços garantidos) |
| Link compartilhável de uma visão | Centro, zoom e seleção na URL, por substituição | Guardar só em memória |
| Uso em campo sem rede | Pacote de região por tiles e estilo leve | Mapa-base simples, só dados de domínio |
| Usuário desenha área | Edição com teclado, validação, desfazer e limite de vértices | Só desenho por arrasto (exclui usuários) |
| Preferência por movimento reduzido ativa | Sem animação de câmera, posição atualizada direto | Animação curta apenas se essencial |
| Mapa é decorativo | Ocultar do software assistivo | Alternativa textual completa |

> Nota (posição minoritária): parte dos guias de desempenho recomenda sempre camadas de GPU e considera elementos de documento um erro. A posição dominante em acessibilidade e a documentação das bibliotecas de elementos de documento mostram que, abaixo de algumas centenas de itens, o nome acessível e o foco nativos valem o custo. Adote o corte por contagem e por riqueza do conteúdo.

> Nota (posição minoritária): alguns guias aceitam sincronização bidirecional livre entre mapa e lista. A posição dominante em arquiteturas de cliente é um estado único. Adote o estado único.

> Nota: os limites numéricos citados (debounce de algumas centenas de ms, margem de 10 a 30 por cento, raio de toque de 8 a 12 pixels, limite de ~500 mil pontos antes de dividir fonte) são pontos de partida de guias e da prática, não de especificação. Meça no dispositivo mais fraco suportado.

## Checklist

**Ao planejar**
- [ ] Estimei o número máximo de feições simultâneas e escolhi GPU ou elementos de documento por esse número.
- [ ] Separei dados estáticos (tiles) de dinâmicos (fonte própria).
- [ ] Defini o estado único da tela (consulta, filtros, seleção, câmera) e a regra de coerência entre mapa e lista.
- [ ] Defini quais campos vão na URL e como restaurá-los.
- [ ] Defini limite de feições por resposta e a política quando excede.
- [ ] Defini a ordem de camadas e de rótulos e as faixas de zoom de cada camada.
- [ ] Defini o intervalo esperado de posições, o atraso de exibição e a política de dado atrasado.
- [ ] Defini se há uso offline, a região máxima, a faixa de zoom e o limite de tiles.
- [ ] Planejei a alternativa textual (lista ou tabela) e a operação por teclado desde o início.
- [ ] Defini o dispositivo mais fraco e o orçamento de quadros.

**Ao revisar**
- [ ] A busca por viewport dispara só ao fim do movimento, com debounce, e cancela a anterior.
- [ ] Respostas fora de ordem são descartadas (número de geração ou cancelamento).
- [ ] O conteúdo antigo continua visível até o novo chegar.
- [ ] A caixa envolvente trata antimeridiano, rotação e inclinação.
- [ ] Nenhum laço entre evento de movimento, filtro de lista e recentralização.
- [ ] Atualizações de URL por substituição e com atraso de estabilização.
- [ ] Seleção por estado por feição, com identificador estável e deduplicação entre tiles.
- [ ] O laço de animação é cancelado ao desmontar e pausa com a aba oculta.
- [ ] Movimento reduzido é respeitado.
- [ ] Todas as funções funcionam por teclado e por clique simples, sem gesto de arrasto obrigatório.
- [ ] Marcadores e controles têm nome acessível, foco visível e alvo mínimo.
- [ ] Contraste verificado e cor não é o único sinal.
- [ ] Anúncios para leitor de tela esperam o fim do movimento e têm frequência limitada.
- [ ] Teste feito sem rede, com teclado apenas e com leitor de tela.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Arrasto trava com poucos milhares de marcadores | Mover as feições para camada de GPU; manter só o selecionado como elemento de documento |
| Servidor recebe dezenas de buscas por segundo durante o arrasto | Buscar ao fim do movimento, com debounce e margem |
| Lista pisca vazia a cada movimento | Manter dados anteriores até chegar o novo conjunto |
| Resultados antigos substituem os novos | Cancelar requisição anterior e descartar por geração |
| Mapa move, lista filtra, lista recentra o mapa, repetidamente | Distinguir câmera do usuário de câmera programática; escolher uma regra de coerência |
| O botão voltar passa por centenas de posições do mapa | Atualizar a URL por substituição e com debounce |
| O mapa abre no mundo e voa até o ponto salvo | Restaurar a câmera da URL antes do primeiro desenho |
| Veículo salta de uma posição para outra | Interpolar por quadro entre posições com buffer de exibição |
| Veículo continua andando depois que o sinal parou | Limitar extrapolação, marcar desatualizado |
| Ícone gira quase uma volta ao cruzar o norte | Interpolar o rumo pelo menor arco |
| Atualizar toda a fonte de milhares de feições a cada posição | Fonte separada só dos móveis, atualizada em lote |
| Destaque por hover como único meio de ver detalhe | Seleção por toque, teclado e lista |
| O toque erra pontos pequenos | Área de seleção em pixels e desambiguação por lista |
| Contagem de itens no viewport maior que a real | Deduplicar por identificador entre tiles |
| Estado por feição não funciona após atualização de dados | Identificador estável e promovido de propriedade de domínio |
| O usuário só pode desenhar área arrastando | Teclado, lista de vértices e entrada de coordenadas |
| Pacote offline estoura limite de tiles ou o disco | Estimar antes, limitar área e zoom, recusar acima do teto |
| O app abre sem rede e mostra tela em branco | Fundo e dados locais; teste sem rede |
| O leitor de tela não encontra nada no mapa | Alternativa textual (lista ou tabela) na mesma página |
| O leitor de tela anuncia a cada quadro | Anunciar ao fim do movimento, com limite de frequência |
| Informação só por cor | Forma, ícone, padrão e rótulo |
| Mapa marcado como aplicação sem suporte completo de teclado | Papel padrão e controles e lista operáveis por teclado |
| Rótulos sobrepostos ou sumindo sem critério | Prioridade por atributo de negócio, âncoras alternativas, fontes no mesmo conjunto de colisão |

## Exemplo agnóstico

Estado único, busca por viewport e animação, em pseudocódigo.

```
estado = {
  consulta: { filtros, geracao: 0 },
  camera:   { centro, zoom, rumo, inclinacao },
  selecionado: nulo,
  itens: [],                 // resultado atual (fonte única para mapa e lista)
}

// 1. Câmera -> estado -> URL (só movimento do usuário)
ao_fim_do_movimento(origem):
    se origem == "programatico": retornar        // evita laço
    se mudou_pouco(camera, ultima_consultada): retornar
    agendar_com_debounce(300ms, buscar_por_viewport)
    agendar_com_debounce(300ms, gravar_url_por_substituicao)

// 2. Busca por viewport com cancelamento e descarte de obsoletos
buscar_por_viewport():
    cancelar(requisicao_em_voo)
    geracao = ++estado.consulta.geracao
    caixa = expandir(caixa_do_viewport(camera), 20%)
    caixas = dividir_no_antimeridiano(caixa)
    sinal = novo_sinal_de_cancelamento()
    requisicao_em_voo = sinal
    resposta = buscar(caixas, zoom, estado.consulta.filtros, limite = 2000, sinal)
    se erro == cancelado: retornar
    se geracao != estado.consulta.geracao: retornar     // chegou fora de ordem
    estado.itens = deduplicar_por_id(resposta.itens)
    se resposta.truncada: mostrar_aviso("aproxime o zoom")
    atualizar_fonte_estatica(estado.itens)              // troca em uma operação
    atualizar_lista(estado.itens)                       // deriva do mesmo estado

// 3. Seleção por estado por feição
ao_clicar(ponto):
    feicoes = consultar_renderizadas(retangulo(ponto, raio = 10px), camadas = [pontos])
    se vazio: limpar_selecao(); retornar
    se mais_de_um(feicoes): abrir_lista_de_desambiguacao(feicoes); retornar
    selecionar(feicoes[0].id)

selecionar(id):
    se estado.selecionado: definir_estado_feicao(estado.selecionado, {selecionado: falso})
    estado.selecionado = id
    definir_estado_feicao(id, {selecionado: verdadeiro})
    foco_em_detalhe(id)                                  // elemento de documento só para o selecionado
    se fora_do_viewport_util(id): mover_camera(id, origem = "programatico")
    anunciar("Selecionado: " + nome(id))

// 4. Animação de posições irregulares
ao_receber_posicao(obj, pos, t_servidor):
    se obj.exibida é nulo:                                // primeira posição: aparece, sem animar
        obj.exibida = obj.anterior = obj.alvo = pos; obj.t_servidor_anterior = t_servidor; obj.t0 = agora(); obj.duracao = 0.5s
        obj.rumo = obj.rumo_anterior = obj.rumo_alvo = rumo_informado ou 0; retornar
    se t_servidor <= obj.t_servidor_anterior: retornar    // atrasada ou repetida: nunca anda para trás no tempo
    obj.rumo_anterior = obj.rumo
    obj.rumo_alvo = rumo_informado ou azimute(obj.alvo, pos) se distancia(obj.alvo, pos) > ruido, senão obj.rumo
    obj.anterior = obj.exibida                            // parte de onde está na tela
    obj.alvo = pos
    obj.t0 = agora()
    obj.duracao = clamp(t_servidor - obj.t_servidor_anterior, 0.5s, 10s)
    obj.t_servidor_anterior = t_servidor

a_cada_quadro(agora):
    para obj em moveis:
        se movimento_reduzido ou aba_oculta ou distancia(obj.exibida, obj.alvo) > limiar_teleporte:
            obj.exibida = obj.alvo; obj.rumo = obj.rumo_alvo; continuar
        k = (agora - obj.t0) / obj.duracao
        se k <= 1:
            obj.exibida = interpolar_na_rota_ou_reta(obj.anterior, obj.alvo, k)
            obj.rumo = interpolar_menor_arco(obj.rumo_anterior, obj.rumo_alvo, k)
        senao se k <= 1 + 3s/obj.duracao:                // extrapolação curta
            obj.exibida = extrapolar(obj, desaceleracao)
            obj.desatualizado = verdadeiro
    atualizar_fonte_dinamica_em_lote(moveis, no_maximo_30_por_segundo)
```

## Referências

**Livros**
- Scott Murray, *Interactive Data Visualization for the Web*, 2ª ed., capítulo "Geomapping" (mapas interativos com pan e zoom) — https://scottmurray.org/work/d3-book-2e — embasa: o modelo de mapa interativo sobre dados geográficos no cliente (a página oficial foi aberta; o texto do capítulo não foi aberto, pois a pré-visualização da editora retornou acesso negado; a regra de interação vem confirmada pelas fontes abertas abaixo).
- Robert Roth e outros (University of Wisconsin Cartography Lab), *Web Mapping: A Workbook for Interactive Cartography and Visualization on the Open Web* (material aberto, CC-BY; unidade de Leaflet e unidade de D3 com mapas) — https://github.com/uwcartlab/webmapping — embasa: estrutura de mapas dinâmicos, camadas, dados por AJAX e interação coordenada entre mapa e visualizações.
- Cynthia A. Brewer, *Designing Better Maps: A Guide for GIS Users* (não aberto: citado por conhecimento consolidado), capítulos sobre simbolização e rotulagem — embasa: prioridade e legibilidade de rótulos e simbologia; as regras de rótulos baseiam-se também em descrições de colisão por índice em grade e estabilidade durante a navegação, lidas apenas em resumos de busca (páginas originais não abertas, por isso não listadas).

**Artigos/papers**
- MDN Web Docs, *AbortController* — https://developer.mozilla.org/en-US/docs/Web/API/AbortController — embasa: cancelamento de requisição obsoleta e tratamento do erro de cancelamento.

**Blogs**
- Blog da Mapbox, "Mapbox GL JS reduces GeoJSON memory usage by 2–3x for larger, more responsive web maps" — https://www.mapbox.com/blog/mapbox-gl-js-reduces-geojson-memory-usage-by-2-3x-for-larger-more-responsive-web-maps — embasa: arrays tipados compactos no lugar de milhões de objetos, fatiamento em tiles e agrupamento no cliente, redução de pausas de coleta de lixo.

**Sites/guias de referência**
- MapLibre GL JS, documentação — https://maplibre.org/maplibre-gl-js/docs/ — embasa: renderização por GPU; marcadores, popups e controles ficam fora do canvas.
- MapLibre, especificação de estilo (camadas) — https://maplibre.org/maplibre-style-spec/layers/ — embasa: tipos de camada, fonte obrigatória, subcamada de tile, filtros, zoom mínimo e máximo, layout versus paint, chave de ordenação por feição, estado por feição fora de filtros.
- MapLibre GL JS, classe Map — https://maplibre.org/maplibre-gl-js/docs/API/classes/Map/ — embasa: caixa envolvente do viewport com rotação ou inclinação, eventos de movimento, respeito à preferência de movimento reduzido nas transições.
- MapLibre GL JS, exemplo "Animate a marker" — https://maplibre.org/maplibre-gl-js/docs/examples/animate-a-marker/ — embasa: animação por callback de quadro; ressalva de laço sem parada.
- MapLibre GL JS, exemplos — https://maplibre.org/maplibre-gl-js/docs/examples/ — embasa: efeito de hover com estado por feição e animação de ponto por atualização de fonte a cada quadro.
- MapLibre, geojson-vt — https://maplibre.org/geojson-vt/ — embasa: fatiamento de feições em tiles no cliente, tolerância, margem, zoom máximo e índice atualizável com custo de memória.
- Mapbox, guia de desempenho do GL JS — https://docs.mapbox.com/help/troubleshooting/mapbox-gl-js-performance/ — embasa: fontes estáticas versus dinâmicas, estado por feição para hover e seleção, camadas agrupáveis, faixas de zoom, reprocessamento total da fonte a cada atualização.
- Mapbox, "Working with large GeoJSON data" — https://docs.mapbox.com/help/troubleshooting/working-with-large-geojson-data/ — embasa: tolerância, margem zero para pontos, limite de zoom, limite de ~500 mil pontos, casas decimais, agrupamento, sobreposição de símbolos densos.
- Documentação do Leaflet, referência — https://leafletjs.com/reference.html — embasa: renderizador SVG por padrão e alternativa em canvas, evento de fim de movimento, caixa visível, teclado por padrão, painéis e z-index.
- Documentação do Leaflet, acessibilidade — https://leafletjs.com/examples/accessibility/ — embasa: teclado, nome acessível único por marcador, listagem de atalhos, ocultar mapas decorativos, testes com leitor de tela.
- Documentação do Leaflet, início rápido — https://leafletjs.com/examples/quick-start/ — embasa: modelo de camadas e marcadores com popups e eventos de clique.
- deck.gl, guia de desempenho — https://deck.gl/docs/developer-guide/performance — embasa: atributos binários, custo de seleção por camada, escala de milhões de itens, animação por propriedades de escala.
- MapLibre Flutter, regiões offline — https://maplibre.org/flutter-maplibre-gl/advanced/offline-regions/ — embasa: pacote de região por limites e zoom, cache ambiente, limite de tiles, região tratada como cache, exclusão.
- Microsoft Learn, acessibilidade de mapas — https://learn.microsoft.com/en-au/azure/azure-maps/map-accessibility — embasa: teclado, anúncios para leitor de tela com espera do fim do movimento e limitação de frequência, popups acessíveis, contraste, cor não como único sinal.
- W3C, WCAG 2.2 — https://www.w3.org/TR/WCAG22/ — embasa: 1.1.1, 2.1.1, 2.5.1, 2.5.7, 2.5.8, 1.4.11 e 2.2.2.
