---
assunto: geoespacial-e-localizacao
topico: modelos-de-dados-geograficos
resumo: "Como representar feições como vetor ou raster, quando uma geometria é válida, quantas casas decimais guardar, qual formato de intercâmbio usar e como separar posição medida, endereço declarado e área atendida no domínio."
quando_ler: "ao modelar qualquer entidade com localização, ao escolher o formato de uma API ou arquivo geoespacial, ao receber geometrias de fontes externas ou ao depurar consultas espaciais que falham ou dão resultado estranho"
relacionados: [geoespacial-e-localizacao/01-fundamentos-de-dados-geoespaciais, geoespacial-e-localizacao/03-sistemas-de-referencia-de-coordenadas-e-projecoes, geoespacial-e-localizacao/05-predicados-e-operacoes-espaciais, geoespacial-e-localizacao/09-cercas-geograficas, geoespacial-e-localizacao/11-modelagem-e-normalizacao-de-enderecos, geoespacial-e-localizacao/17-fontes-de-posicao-e-exatidao, geoespacial-e-localizacao/21-tiles-de-mapa-vetoriais-e-raster, banco-de-dados/INDICE]
---
# Modelos de dados geográficos

## Conceitos

**Modelo vetorial.** Representa o mundo como feições discretas, cada uma com geometria e atributos. A geometria é construída de pontos conectados por segmentos retos entre vértices. Tipos básicos:

- **Ponto**: 0 dimensões. Uma posição (x, y), opcionalmente com altitude (z) e medida (m).
- **Linha** (sequência de vértices): 1 dimensão. Dois ou mais vértices distintos. Fechada quando o primeiro e o último coincidem; **anel** é uma linha fechada e simples (sem autocruzamento nem autotoque).
- **Polígono**: 2 dimensões. Um anel externo (casca) e zero ou mais anéis internos (furos). A área é o interior da casca menos os furos.
- **Multipartes** (multiponto, multilinha, multipolígono): conjunto homogêneo de partes tratado como uma feição só. Exemplo: um país com ilhas é um multipolígono.
- **Coleção heterogênea**: conjunto de geometrias de tipos mistos. Sem garantias de dimensão; é o tipo mais difícil de consumir.
- **Geometria vazia**: geometria existente de um tipo, sem pontos. Não é o mesmo que ausência de valor (nulo).

**Modelo de feições simples.** Padrão normativo que define a hierarquia de classes (geometria, ponto, curva, superfície, coleções), a ligação de cada geometria a um sistema de referência, os formatos textual e binário bem-conhecidos (WKT e WKB), os predicados de relação e as regras de validade. É o denominador comum de bancos espaciais, bibliotecas e formatos de arquivo. Segmentos são retos no espaço de coordenadas declarado; "reto" em coordenadas geográficas não é a menor distância na esfera (ver [04-distancia-e-geometria-na-esfera-e-no-plano](./04-distancia-e-geometria-na-esfera-e-no-plano.md)).

**Modelo raster.** Grade regular de células (pixels), cada célula com um ou mais valores. Elementos:

- **Conjunto de dados**: grade com tamanho fixo em colunas e linhas, que compartilha o georreferenciamento entre as bandas.
- **Banda**: um canal de valores com tipo numérico próprio (inteiro de vários tamanhos, ponto flutuante), valor de ausência de dado (nodata) opcional, escala e deslocamento.
- **Georreferenciamento**: transformação afim com seis coeficientes (origem, tamanho da célula em x e y, rotação) que leva coluna/linha a coordenadas do espaço. A resolução é o tamanho da célula em unidades do espaço.
- **Pirâmide de resoluções**: versões reduzidas da mesma extensão para leitura rápida em escala pequena.
- **Convenção da célula**: o valor pode ser uma amostra da área inteira da célula ou do ponto central. A ambiguidade muda o deslocamento de meia célula.

**Dimensões adicionais.** Z (altitude, normalmente acima de um elipsoide ou de um nível de referência que precisa ser declarado) e M (medida arbitrária por vértice: distância percorrida, tempo, marco quilométrico). Se uma geometria tem Z ou M, todos os vértices devem tê-los. Operações planares ignoram Z: duas posições que diferem só em Z podem virar geometria degenerada.

**Validade.** Propriedade lógica de uma geometria obedecer às regras do modelo; não confundir com **simples**, propriedade só de linhas (não passam duas vezes pelo mesmo ponto, exceto nas extremidades). Regras:

| Tipo | Válido quando |
|---|---|
| Ponto, multiponto | Sempre válido (multiponto é simples só sem pontos repetidos). |
| Linha | Pelo menos 2 pontos distintos e comprimento não nulo. Autocruzamento é válido (a linha só não é simples). |
| Polígono | Anéis fechados; cada anel simples; furos dentro da casca; anéis só se tocam em pontos isolados, nunca ao longo de um segmento; interior conexo (um furo que encosta na casca e a divide em dois pedaços é inválido). |
| Multipolígono | Cada parte válida; partes sem interior em comum; partes só se tocam em pontos. |

Vértices consecutivos repetidos não invalidam. Defeitos típicos: laço em forma de oito (autointerseção), "gravata-borboleta", espinho (retorno sobre si mesmo), furo fora da casca, furo cruzando a casca, partes sobrepostas, anel não fechado, polígono com menos de 3 vértices distintos. Consequências: funções de área, interseção, união, diferença, contenção e indexação podem retornar erro, resultado vazio, resultado errado (a área de um oito pode somar zero) ou travar a carga em lote. Algumas formas inválidas desenham certo na tela, então inspeção visual não basta.

**Orientação de anéis.** Convenção majoritária de intercâmbio: casca anti-horária e furos horários (regra da mão direita; a área interior fica à esquerda ao percorrer o anel). Muitos consumidores aceitam qualquer orientação, mas alguns (renderização, geometria esférica, formatos que declaram a orientação) dependem dela. Em geometria esférica a orientação define qual lado do anel é o "dentro" quando a região é maior que um hemisfério.

**Modelos de localização em domínio de negócio.** Quatro conceitos que parecem um e são distintos:

| Conceito | O que é | Natureza | Tipo geométrico típico |
|---|---|---|---|
| Posição medida | Onde um dispositivo ou pessoa foi observado em um instante | Observação, com incerteza, fonte e instante | Ponto + exatidão + timestamp |
| Endereço declarado | Texto estruturado informado por pessoa ou cadastro oficial | Declaração, pode estar errada ou ambígua | Texto estruturado (sem geometria obrigatória) |
| Ponto geocodificado | Coordenada derivada do endereço por um serviço | Derivado, com precisão da correspondência | Ponto + qualidade + versão do geocodificador |
| Área atendida/de cobertura | Região onde um serviço é prestado ou uma regra vale | Regra de negócio, versionada | Polígono ou multipolígono |

Misturar os quatro em uma coluna "localização" impede auditar, reprocessar ou corrigir cada um.

**Formatos de intercâmbio.**

| Família | Característica | Custo e limites |
|---|---|---|
| Texto bem-conhecido (WKT) | Legível, sem metadados, sem orientação de bytes | Maior (cada coordenada em decimal textual); perde precisão se arredondado; análise lenta. |
| Binário bem-conhecido (WKB) | Cabeçalho de ordem de bytes e tipo; coordenadas em ponto flutuante de 8 bytes. Ponto 2D = 21 bytes. Variante estendida carrega o identificador do sistema de referência; a variante ISO soma 1000/2000/3000 ao código de tipo para Z/M/ZM | Compacto, rápido, exato (sem perda), ilegível; variantes de Z/M/SRID divergem entre produtores. |
| JSON de feições (padrão de Internet) | Geometria + propriedades em JSON; sistema fixo em longitude/latitude no datum global; ordem lon, lat; Z opcional; caixa envolvente opcional | Verboso; sem tipos para curvas, sem outro sistema de referência por contrato; bom para APIs e navegadores. |
| Colunar analítico | Geometria em binário bem-conhecido dentro de arquivo colunar, em coluna de **tipo lógico geométrico nativo** que carrega o sistema de referência e a caixa envolvente por grupo de linhas nas estatísticas, mais metadados (tipos presentes, orientação, tipo de aresta); coluna de caixa por linha é opcional. A versão anterior do formato usava coluna binária comum e admitia codificação por coordenada: confira a versão que o leitor suporta | Compressão alta, leitura parcial de colunas e de blocos por estatísticas; escrita em lote; não serve para atualização linha a linha. |
| Contêiner de arquivo único com banco embutido | Tabelas de feições e de tiles raster, índice espacial opcional, metadados padronizados | Transacional e portátil; escala moderada; bom para troca de arquivos entre sistemas. |
| Raster em arquivo (grade com georreferenciamento) | Bandas, tipos numéricos, blocos internos, pirâmides | Leitura parcial por janela exige organização interna em blocos e pirâmides. |

**Precisão de coordenada.** Em graus decimais, 1 grau de latitude vale cerca de 111 km; 1 grau de longitude vale 111 km vezes o cosseno da latitude.

| Casas decimais | Resolução no equador | Serve para |
|---|---|---|
| 2 | ~1,1 km | cidade, agregação grosseira |
| 3 | ~111 m | bairro, privacidade reduzida |
| 4 | ~11 m | rua, edifício grande |
| 5 | ~1,1 m | lote, entrada de edifício |
| 6 | ~11 cm | limite de GNSS comum; é o suficiente na prática para praticamente qualquer uso de negócio |
| 7 | ~1,1 cm | topografia comercial |
| 8 | ~1,1 mm | topografia especializada |

O número de casas não expressa a incerteza da medida: uma leitura de celular com 5 a 20 m de erro guardada com 10 casas finge exatidão. A incerteza vive em campo próprio.

## Regras

1. **DEVE** escolher o tipo geométrico pelo papel da entidade na consulta: ponto para algo cuja extensão é irrelevante na escala de uso (loja, evento, dispositivo), linha para algo que se percorre ou mede em comprimento (trecho viário, rota, rio), polígono para algo cuja extensão e fronteira importam (zona, lote, área de cobertura), raster para fenômeno contínuo amostrado em toda a região (elevação, temperatura, cobertura do solo, imagem). Porque: o tipo determina quais operações fazem sentido e o custo delas.
2. **DEVE** fixar um tipo geométrico e um sistema de referência por coluna ou campo, e rejeitar na entrada o que não cabe. Porque: coluna de geometria genérica empurra a verificação de tipo para cada consulta.
3. **DEVE** validar toda geometria recebida de fonte externa na fronteira do sistema (arquivo, API, importação), registrar o motivo de invalidade e a localização do defeito, e só então gravar. Porque: geometria inválida corrompe silenciosamente interseções, áreas e índices, e o erro aparece longe da origem.
4. **DEVE** guardar a geometria original antes de reparar quando houver reparo automático, e revisar uma amostra do resultado. Porque: reparo reconstrói a estrutura e pode devolver tipo diferente (polígono vira multipolígono, parte colapsada vira ponto, linha ou vazio).
5. **DEVE** tratar geometria vazia e nulo como casos distintos em modelo, validação e consulta. Porque: operações sobre vazio retornam vazio, não nulo, e testes `== nulo` não os detectam.
6. **DEVE** declarar a ordem de eixos (longitude, latitude) na documentação do contrato e nos testes. Porque: a inversão lat/lon é o defeito mais frequente de intercâmbio e gera pontos válidos em outro continente.
7. **DEVE** modelar separadamente posição medida, endereço declarado, ponto geocodificado e área atendida, cada um com procedência (fonte, instante, versão, exatidão). Porque: têm ciclos de vida, donos e formas de correção diferentes.
8. **DEVE** guardar a exatidão (ou classe de qualidade) junto de toda coordenada derivada de medição ou de geocodificação. Porque: sem ela, consumidores não sabem se 30 m de distância é sinal ou ruído.
9. **DEVE** arredondar coordenadas apenas na saída (serialização para API, tile ou arquivo de visualização), nunca no armazenamento primário, com duas exceções: (a) **posição de pessoa** cuja finalidade não exige precisão total é degradada na coleta ou antes de persistir ([24](./24-privacidade-de-dados-de-localizacao.md)); (b) casas além da exatidão da fonte são falsa precisão e podem ser cortadas ([20](./20-armazenamento-e-analise-de-trajetorias.md), regra 8). Registre a precisão aplicada como procedência. Porque: arredondar na origem é perda irreversível e acumula erro em operações encadeadas; na posição de pessoa, essa perda é o objetivo.
10. **DEVE** dividir geometrias que cruzam o antimeridiano em partes que não o cruzam quando o formato é planar em graus. Porque: um segmento de 179° a -179° vira linha de 358° atravessando o mundo.
11. **DEVE** usar anéis fechados, casca anti-horária e furos horários ao produzir saída de intercâmbio, mesmo que consumidores tolerem outra orientação. Porque: orientação correta é obrigatória em consumidores esféricos e em formatos que a declaram.
12. **DEVERIA** usar 6 casas decimais em graus para intercâmbio de posições e geometrias de uso geral; 5 para posições de dispositivo de consumo; 4 ou menos quando for requisito de privacidade ou de volume, e documentar a escolha. Porque: acima de 6 casas só se paga espaço por uma exatidão que a fonte não tem.
13. **DEVERIA** preferir tipos multiparte homogêneos a coleções heterogêneas, e evitar coleções aninhadas e coleções de uma só parte. Porque: coleções heterogêneas não têm dimensão definida e muitas funções as rejeitam.
14. **DEVERIA** tornar a validade uma restrição do armazenamento (restrição de verificação ou validação na camada de escrita) para dados de domínio mantidos pelo sistema. Porque: o bloqueio na escrita é mais barato que a depuração na leitura; o custo é a perda de carga em lote, aceitável quando há rota de quarentena.
15. **DEVERIA** declarar Z e M apenas quando houver semântica documentada (referência vertical, unidade de M). Porque: Z sem referência vertical é um número sem significado; M sem unidade impede comparação.
16. **DEVERIA** simplificar geometrias muito detalhadas (litoral, divisas) por tolerância ligada à escala de uso antes de enviá-las ao cliente, preservando a original no armazenamento. Porque: o vértice extra custa bytes, tempo de rede e de teste de ponto-em-polígono sem melhorar o resultado.
17. **EVITAR** representar áreas como raios em torno de um ponto (círculo) quando a regra de negócio é uma fronteira real (zona de entrega, município). Porque: o círculo sobrescreve áreas atendidas e exclui áreas dentro da fronteira; o raio é uma aproximação, não o modelo.
18. **EVITAR** guardar coordenadas como texto concatenado ("lat,lon") ou em dois campos sem tipo geométrico quando o sistema precisar de consulta espacial. Porque: perde índice espacial, validação, e deixa o sistema de referência implícito.
19. **EVITAR** geometria com precisão de ponto flutuante simples (4 bytes) para coordenadas absolutas em graus. Porque: ~7 dígitos significativos dão ~1 m de resolução em longitude ±180 e a precisão é desigual.
20. **EVITAR** dissolver ou unir geometrias válidas para "limpar" dados. Porque: a união muda a identidade das feições e remove atributos; limpeza é reparo pontual, não transformação global.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A extensão da entidade é irrelevante na escala de uso | Ponto | Linha ou polígono |
| A entidade é percorrida ou medida em comprimento | Linha (multilinha se descontínua) | Polígono ou ponto |
| A entidade tem fronteira que decide pertencimento | Polígono; multipolígono quando há ilhas ou partes | Ponto com raio apenas como aproximação documentada |
| O fenômeno é contínuo e amostrado em todo o espaço | Raster com banda por variável | Vetor com pontos de amostragem se forem poucos |
| O fenômeno é discreto mas muito denso (milhões de células iguais) | Vetor de polígonos agrupados por classe | Raster categórico |
| Precisa de consulta de interseção e medida de feições | Vetor | Raster se a análise é sobre superfície contínua (álgebra de mapas, declividade) |
| A precisão de saída é livre | 6 casas em graus | 5 para posições de consumo; ≤4 se privacidade/volume importam |
| O dado é recebido de fonte externa | Validar, classificar o defeito, reparar com guarda do original, ou rejeitar | Aceitar sem validação apenas se a fonte for contratualmente garantida e auditada |
| Reparo automático for necessário | Escolher método que preserve a estrutura de cascas e furos quando a intenção é "polígono esperado"; método por linhas quando não pode perder nenhum vértice | Reparo manual para ativos críticos (limites legais) |
| O defeito é pequeno (autointerseção mínima) | Reparar e registrar | Rejeitar para correção na origem se o dono do dado é identificável |
| API de uso geral e navegador | JSON de feições, longitude-latitude, 6 casas, anéis anti-horários | Binário compacto quando o volume ou a latência dominarem e o cliente o decodifica |
| Troca de objetos únicos entre componentes do mesmo sistema | Binário bem-conhecido (com sistema de referência explícito) | Texto bem-conhecido para depuração e testes |
| Arquivo analítico grande, leitura parcial por região ou coluna | Formato colunar com geometria binária, colunas de caixa envolvente e ordenação espacial das linhas | Arquivo de contêiner único se o consumidor precisa de transações |
| Pacote de troca com vetor e raster no mesmo arquivo, offline | Contêiner de arquivo único com banco embutido | Arquivos separados por camada |
| Armazenamento operacional com edição e consulta | Coluna geométrica tipada do banco, índice espacial, restrição de validade | Colunar apenas para cópia analítica (ver [../banco-de-dados/INDICE.md](../banco-de-dados/INDICE.md)) |
| Localização de entidade de negócio | Quatro conceitos separados (posição, endereço, ponto geocodificado, área) | Um conceito apenas se a entidade realmente só tem um (ex.: sensor fixo: só posição) |
| Dados globais ou que cruzam o antimeridiano ou polos | Tipo geodésico ou divisão em partes; arestas declaradas | Plano projetado local se a região é pequena |

> Nota (posição minoritária): parte da prática prefere impor validade rígida na entrada e rejeitar tudo que for inválido; outra parte aceita tudo e repara depois, por dois motivos: a perda de dados em carga é pior do que o reparo, e a validade pode ser contratada de forma diferente entre modelos (o modelo padrão aceita anéis que se tocam em ponto, outro modelo de produtores de dados trata toque como inválido e prefere uma forma diferente). Adotada a posição dominante: validar na fronteira, quarentena para o que falha, reparo com original preservado.

> Nota (posição minoritária): alguns autores admitem mais de seis casas para intercâmbio quando há topografia; a recomendação do padrão de JSON é seis como suficiente na maioria dos casos. Adote seis e documente as exceções.

> Nota (posição minoritária): o padrão de JSON de feições fixa orientação anti-horária para cascas mas diz que o leitor não deve rejeitar o oposto, por compatibilidade com versão anterior. A posição dominante em produção é escrever sempre conforme o padrão e tolerar na leitura.

## Checklist

**Ao planejar**
- [ ] Cada entidade com localização tem seu tipo geométrico escolhido pela regra de papel (ponto, linha, polígono, raster) e justificado.
- [ ] Posição medida, endereço declarado, ponto geocodificado e área atendida estão em atributos ou entidades distintos, cada um com procedência.
- [ ] Cada coordenada derivada tem exatidão ou classe de qualidade e instante.
- [ ] Sistema de referência e ordem de eixos definidos por coluna e por contrato de API.
- [ ] Política de precisão (casas decimais) escolhida por caso de uso, com arredondamento só na saída.
- [ ] Formato de intercâmbio escolhido por canal: API, arquivo analítico, armazenamento operacional, troca offline.
- [ ] Rota de validação definida: onde valida, o que rejeita, o que repara, onde guarda a original e a quarentena.
- [ ] Decisão sobre Z e M tomada, com referência vertical e unidade documentadas.
- [ ] Plano para geometrias que cruzam o antimeridiano ou cobrem polos, se o escopo for global.
- [ ] Para raster: tipo numérico por banda, valor de ausência de dado, tamanho de célula, convenção de célula (área ou ponto) e pirâmides definidos.

**Ao revisar**
- [ ] Nenhuma coluna de geometria genérica sem tipo e sistema declarados.
- [ ] Existe teste com geometria inválida de cada defeito comum (oito, furo fora, partes sobrepostas, anel aberto, linha de comprimento zero).
- [ ] Existe teste de geometria vazia e de nulo.
- [ ] Teste de ida e volta (serialização e leitura) mantém a coordenada dentro da tolerância declarada.
- [ ] Teste de inversão de eixos: ponto conhecido no lugar certo após cada fronteira.
- [ ] Reparo automático preserva o original e a contagem de feições alteradas é reportada.
- [ ] Saída de intercâmbio tem anéis fechados e orientação correta.
- [ ] Nenhum campo de "localização" mistura endereço, ponto e área.
- [ ] Nenhuma coordenada arredondada no armazenamento primário.
- [ ] Geometrias servidas ao cliente foram simplificadas para a escala de uso.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Consulta de interseção ou área devolve erro, vazio ou valor zero em feições que aparecem normalmente no mapa | Auditar validade com motivo e localização do defeito; reparar com original preservado; adicionar validação na entrada. |
| Pontos aparecem no oceano, na África ou no outro hemisfério | Eixos invertidos ou sistema de referência errado; fixar ordem lon, lat por contrato e testar. |
| Uma única coluna "localização" com texto de endereço, coordenada e raio | Separar posição medida, endereço, ponto geocodificado e área atendida. |
| Coordenadas com 12 casas decimais vindas de GPS de celular | Guardar valor bruto da fonte, expor exatidão em campo próprio, arredondar na saída. |
| Zona de entrega modelada como círculo e clientes reclamando de cobertura | Modelar a fronteira real como polígono versionado. |
| Reparo em lote devolve multipolígonos onde havia polígonos, ou geometrias vazias | Revisar amostra; escolher método de reparo que preserva a estrutura; rejeitar casos que colapsam. |
| Linha que cruza o antimeridiano desenha um traço de ponta a ponta do mapa | Dividir em partes que não o cruzam, ou usar tipo geodésico. |
| Coleção heterogênea em colunas que deveriam ser de um tipo só | Separar por tipo ou restringir o tipo da coluna. |
| Mesma geometria guardada em texto, binário e JSON em tabelas diferentes sem origem clara | Eleger o armazenamento primário; os demais são derivados e regenerados. |
| Tamanho de resposta de API dominado por coordenadas | Reduzir casas decimais, simplificar por escala, ou migrar para codificação binária compacta. |
| Raster tratado como vetor: milhões de polígonos quadrados idênticos | Usar raster, ou agregar polígonos por classe. |
| Raster sem valor de ausência de dado e com zeros significativos misturados a "sem dado" | Definir valor de ausência de dado ou máscara; documentar. |
| Z sem referência vertical, somado entre fontes | Declarar referência vertical; converter antes de combinar. |
| Arquivo colunar de geometria sem ordenação espacial das linhas e sem caixa envolvente por linha | Ordenar espacialmente antes de escrever e gravar colunas de caixa envolvente. |
| Validação visual como único controle de qualidade | Validar por regras e por consulta; formas inválidas podem desenhar corretamente. |

## Exemplo agnóstico

Esquema neutro para um estabelecimento com os quatro conceitos de localização separados, mais uma verificação de validade na fronteira.

```
entidade Estabelecimento
  id
  nome

entidade EnderecoDeclarado            -- declaração; pode estar errada
  estabelecimento_id
  texto_estruturado { logradouro, numero, complemento, bairro, cidade, codigo_postal, pais }
  fonte, declarado_em

entidade PontoGeocodificado           -- derivado do endereço
  estabelecimento_id
  endereco_id
  geometria: ponto(lon, lat) sistema=global_lonlat
  qualidade: {numero_exato | via | bairro | cidade}
  incerteza_m
  geocodificador, versao, geocodificado_em

entidade PosicaoMedida                -- observação de dispositivo
  alvo_id
  geometria: ponto(lon, lat [, z]) sistema=global_lonlat
  exatidao_m
  fonte: {gnss | wifi | celular | manual}
  observado_em, recebido_em

entidade AreaAtendida                 -- regra de negócio versionada
  estabelecimento_id
  geometria: multipoligono sistema=global_lonlat    -- valido, casca anti-horaria
  vigente_de, vigente_ate
  versao, criado_por

funcao ingerir_geometria(entrada, tipo_esperado):
  g = ler(entrada)                                   -- erro de formato -> rejeitar
  se g é nulo: rejeitar("ausente")
  se g.vazia: rejeitar("vazia")
  se g.tipo nao em tipo_esperado: rejeitar("tipo")
  se nao coordenadas_finitas(g): rejeitar("coordenada nao finita")
  se nao dentro_de_limites(g, lon[-180,180], lat[-90,90]): rejeitar("fora do dominio ou eixos invertidos")
  se g.valida: retornar g
  motivo, local = por_que_invalida(g)
  guardar(quarentena, entrada, motivo, local)
  r = reparar(g, metodo=preserva_estrutura)
  se r.valida e r.tipo == g.tipo e area(r) ~ area(g) dentro de tolerancia:
      retornar r                                     -- original ja esta na quarentena
  senao: rejeitar("irreparavel", motivo)

funcao serializar_para_api(g):
  g2 = orientar(g, casca=anti_horario, furo=horario)
  g2 = dividir_no_antimeridiano(g2)
  g2 = simplificar(g2, tolerancia=escala_de_uso)     -- so para a resposta
  retornar json_de_feicoes(g2, casas_decimais=6)
```

Escolha de formato por canal:

```
armazenamento operacional   -> coluna geometrica tipada + indice espacial + restricao de validade
API publica de uso geral    -> JSON de feicoes (lon, lat, 6 casas)
arquivo analitico           -> colunar, geometria binaria, caixa envolvente por linha, linhas ordenadas por proximidade
troca offline com raster    -> contêiner de arquivo unico com banco embutido
depuracao e testes          -> texto bem-conhecido
```

## Referências

**Livros**
- Regina O. Obe, Leo S. Hsu, *PostGIS in Action*, cap. 1 (tipos de dados espaciais: geometria, geografia, raster) e cap. 2 (tipos espaciais) — https://livebook.manning.com/book/postgis-in-action-second-edition/table-of-contents — embasa: organização dos tipos geometria, geografia e raster e o papel de cada um (aberto apenas o sumário da editora; regras de validade e de raster confirmadas pelas fontes abaixo; texto do livro não aberto: citado por conhecimento consolidado)
- Rigaux, Scholl, Voisard, *Spatial Databases: With Application to GIS*, caps. sobre modelos de dados espaciais — (não aberto: citado por conhecimento consolidado) — embasa: distinção vetor e raster e tipos de feição; confirmada pelo modelo de dados de raster e pelas regras de validade das fontes abertas.

**Artigos/papers**
- H. Butler et al., *The GeoJSON Format*, RFC 7946 — https://datatracker.ietf.org/doc/html/rfc7946 — embasa: tipos de geometria, ordem lon/lat, orientação de anéis, antimeridiano, seis casas decimais, altitude, coleções e caixa envolvente.

**Blogs**
- Paul Ramsey, post na lista de desenvolvimento do PostGIS sobre os dois métodos de reparo (linework e structure) — https://lists.osgeo.org/pipermail/postgis-devel/2021-April/028892.html — embasa: filosofias de reparo (reconstruir por linhas versus uniões de cascas menos furos) e decisão de método. (O blog cleverelephant.ca não respondeu à abertura; usada a mensagem do autor na lista.)

**Sites/guias de referência**
- PostGIS, documentação (modelo de dados, validade, tipos geometry e geography, Z e M) — https://postgis.net/docs/using_postgis_dbmanagement.html — embasa: regras de validade por tipo, geometria versus geografia, dimensões Z e M, restrição de validade.
- PostGIS, documentação de reparo — https://postgis.net/docs/ST_MakeValid.html — embasa: métodos de reparo, colapso de dimensão, tipos de saída.
- PostGIS, oficina "Validity" — https://postgis.net/workshops/postgis-intro/validity.html — embasa: causas de invalidade, auditoria, reparo em lote com cópia do original, divergência entre o modelo OGC e o modelo de produtores de dados quanto ao toque de anéis.
- Especificação GeoParquet 2.0 — https://geoparquet.org/releases/v2.0.0/ — embasa: tipos lógicos geométricos nativos, só codificação em binário bem-conhecido, sistema de referência na coluna, caixa envolvente nas estatísticas por grupo de linhas, coluna de caixa opcional.
- Especificação GeoParquet 1.1 — https://geoparquet.org/releases/v1.1.0/ — embasa: versão anterior: geometria em binário bem-conhecido ou codificação nativa, coluna de caixa envolvente, orientação, tipo de aresta, sistema de referência padrão.
- OGC Simple Feature Access (página do padrão) — https://www.ogc.org/standards/sfa/ — embasa: hierarquia de classes e partes do padrão de feições simples (a página não traz o texto do padrão).
- Documentação GEOS, especificação WKB — https://libgeos.org/specifications/wkb/ — embasa: estrutura do binário bem-conhecido, códigos de tipo, deslocamentos ISO de Z e M, variante estendida, tamanho do ponto.
- GDAL, modelo de dados raster — https://gdal.org/en/stable/user/raster_data_model.html — embasa: conjunto de dados, bandas, transformação afim, nodata, pirâmides, tipos numéricos, convenção de célula.
- Manual do Shapely — https://shapely.readthedocs.io/en/stable/manual.html — embasa: diferença entre simples e válido, orientação de anéis, geometrias vazias, fechamento de anel.
- Especificação OGC GeoPackage — https://www.geopackage.org/spec/ — embasa: contêiner de arquivo único com banco embutido, tabelas de feições e de tiles, índice espacial opcional (aberto apenas o sumário e a introdução).
- Wikipédia, Decimal degrees — https://en.wikipedia.org/wiki/Decimal_degrees — embasa: tabela de casas decimais versus resolução em metros.
