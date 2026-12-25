---
assunto: seguranca-por-design
topico: seguranca-de-uploads
resumo: "Receber, armazenar, processar e entregar arquivos e conteúdo de usuários sem que nada seja executado, interpretado como outro tipo, exaurido em recursos ou entregue a quem não deve."
quando_ler: "ao projetar ou revisar qualquer endpoint que aceite arquivo, imagem, documento, avatar, anexo ou conteúdo rico (HTML, SVG, Markdown) vindo de usuário, ou ao gerar endereços assinados de envio e download"
relacionados: [seguranca-por-design/01-principios-de-design-seguro, seguranca-por-design/02-modelagem-de-ameacas, seguranca-por-design/04-validacao-como-defesa-e-injecao, seguranca-por-design/05-seguranca-no-navegador, seguranca-por-design/06-ssrf-e-controle-de-saida, seguranca-por-design/11-menor-privilegio-e-isolamento, seguranca-por-design/13-seguranca-da-cadeia-de-suprimentos, seguranca-por-design/18-abuso-e-fraude]
---
# Segurança de uploads e de conteúdo fornecido pelo usuário

## Conceitos

**Upload é execução de código escolhido pelo atacante, em potencial.** Um arquivo enviado tem quatro vidas, e cada uma é uma fronteira de confiança: (1) *recepção* (bytes, nome, tipo declarado, tamanho), (2) *armazenamento* (onde cai, com que nome e permissão), (3) *processamento* (parsers, conversores, antivírus, geradores de miniatura, extração de arquivos compactados) e (4) *entrega* (quem baixa, com que tipo, de qual origem). Uma falha em qualquer uma basta. Validar só a recepção é o erro mais comum.

**Ataques que um endpoint de upload viabiliza**

| Ataque | Mecanismo | Fronteira |
|---|---|---|
| Execução remota de código | Arquivo interpretável (script, módulo) gravado em diretório onde o servidor o executa ao ser requisitado | armazenamento |
| Execução via biblioteca de conversão | Arquivo malformado ou formato inesperado explora o parser de imagem, documento, vídeo ou compactação | processamento |
| Script no navegador (XSS armazenado) | HTML, SVG, XML ou arquivo reinterpretado por *sniffing* servido na mesma origem da aplicação | entrega |
| Sobrescrita e travessia de caminho | Nome de arquivo com `../`, separadores codificados, nome já existente, configuração por diretório | recepção e armazenamento |
| Negação de serviço | Arquivo enorme, muitos arquivos, arquivo compactado com expansão explosiva, imagem com dimensões absurdas, requisições de download repetidas | recepção e processamento |
| Leitura de arquivos e SSRF | Formato com referências externas (XML com entidades, documento, imagem vetorial) que o parser resolve | processamento |
| Hospedagem de malware, phishing ou conteúdo ilícito | O sistema vira distribuidor; reputação do domínio é usada | entrega |
| Vazamento por acesso indevido | Nome previsível, URL pública permanente, falta de checagem de dono | entrega |
| Condição de corrida | Arquivo gravado no destino final e só depois validado ou apagado; diretório temporário previsível | recepção e armazenamento |
| Upload sem formulário | Método de escrita (por exemplo `PUT`) habilitado no servidor | recepção |

**Por que cada verificação isolada falha**

| Verificação | Por que sozinha falha |
|---|---|
| Extensão | Controlada pelo cliente. Ignora extensões duplas, caixa mista, pontos ou espaços finais, byte nulo, codificações que só são decodificadas depois da checagem, normalização Unicode, remoção não recursiva de strings proibidas, extensões alternativas mapeadas para execução. Lista de proibidos (denylist) sempre deixa passar algo. |
| Tipo declarado (`Content-Type` do campo do formulário) | Cabeçalho escolhido pelo cliente. Serve só para detectar engano acidental. |
| Bytes iniciais (assinatura) | Qualquer arquivo pode começar com a assinatura de uma imagem; basta prefixar. |
| Dimensões ou decodificação de imagem | Arquivo *poliglota*: válido como imagem e como outro formato (script, documento, arquivo executável empacotado); código embutido em campo de metadados passa por tudo isso. |
| Varredura de malware | Identifica o formato primeiro e analisa só aquele formato; poliglotas escapam; assinatura desatualizada; o próprio varredor é parser vulnerável. |
| Reescrita da imagem | Não garante remoção de todo conteúdo malicioso, e o reprocessador é o alvo se estiver desatualizado ou sem limites. |

A defesa é a **combinação em camadas**: nenhuma checagem decide sozinha, e a arquitetura (onde se guarda, de qual origem se serve, com que cabeçalhos) deve conter o dano mesmo se todas as checagens falharem. É o princípio de defesa em profundidade de [Princípios de design seguro](./01-principios-de-design-seguro.md).

**Tipo real do arquivo.** Determinado pelo servidor, a partir do conteúdo, comparado com uma lista fechada de tipos que o negócio precisa. O resultado dessa detecção, e não o nome nem o tipo declarado, define extensão armazenada, tipo na entrega e fluxo de processamento.

**Poliglota.** Arquivo simultaneamente válido em dois ou mais formatos. O formato "de cobertura" engana o filtro; o formato "oculto" é interpretado por outro consumidor. Imagens são o caso mais comum.

**Reconstrução e desarme de conteúdo (CDR, *content disarm and reconstruct*).** Em vez de tentar detectar o que é malicioso, extrai-se apenas o necessário para exibir o arquivo (pixels de uma imagem, texto e estrutura de um documento) e gera-se um arquivo novo. Remove conteúdo ativo e ocultos por construção, quando a ferramenta realmente cobre o formato.

**Origem separada (*sandbox domain*).** Conteúdo de usuário é servido de um domínio diferente do da aplicação (e do domínio de cookies de sessão). Assim, mesmo que o navegador execute o conteúdo, a política de mesma origem o isola da sessão e dos dados da aplicação. Ver [Segurança no navegador](./05-seguranca-no-navegador.md).

**Endereço assinado de curta duração.** URL que carrega uma autorização temporária e restrita para uma única operação sobre um único objeto, emitida pelo backend e consumida diretamente pelo cliente contra o armazenamento de objetos. Tira o volume de bytes do servidor de aplicação, mas desloca a validação: o servidor de aplicação não vê os bytes na chegada.

Escopo: este tópico cobre o lado de segurança. Importação e exportação de dados em lote como funcionalidade estão em [componentes comuns de produto](../componentes-comuns-de-produto/); a mecânica de envio em partes e retomável como contrato de API está em [APIs e contratos](../apis-e-contratos/); moderação de conteúdo abusivo está em [Abuso e fraude](./18-abuso-e-fraude.md).

## Regras

### Aceitação e validação

1. **DEVE** exigir usuário autenticado e autorizado para enviar, e proteger o endpoint contra requisição forjada entre sites. Porque: sem identidade não há cota, rastro nem responsabilização; envio anônimo é o vetor preferido de abuso.
2. **DEVE** documentar, por funcionalidade de upload, os tipos permitidos, extensões, tamanho máximo (incluindo tamanho descompactado), como o arquivo é tornado seguro na entrega e como o sistema reage a arquivo malicioso. Porque: sem contrato explícito não há o que verificar na revisão.
3. **DEVE** aceitar apenas uma lista fechada (allowlist) de tipos que o negócio realmente precisa, escolhendo os de menor risco (preferir imagem raster e PDF a formatos com conteúdo ativo, macros ou referências externas). Porque: cada formato aceito é superfície de ataque do parser e do navegador.
4. **DEVE** decidir o tipo pelo conteúdo, detectado no servidor, e exigir que extensão, tipo declarado e conteúdo concordem entre si e com a lista; qualquer divergência é rejeição. Porque: cada sinal isolado é forjável, mas a incoerência entre eles denuncia tentativa.
5. **DEVE** tratar a extensão apenas como dado a validar contra a lista, depois de decodificar o nome e normalizá-lo, rejeitando: extensões múltiplas, byte nulo, dois-pontos (fluxos alternativos de sistema de arquivos), pontos ou espaços finais, caracteres de controle, nomes reservados do sistema operacional. Porque: componentes diferentes interpretam o mesmo nome de formas diferentes, e a ordem validar-depois-decodificar é a origem de quase todos os desvios.
6. **DEVE** impor limite de tamanho por requisição aplicado durante a leitura (corte do fluxo ao exceder), e não depois de ler o arquivo inteiro; limite de quantidade de arquivos por requisição; cota por usuário e por período. Porque: o limite tardio já consumiu memória, disco ou banda.
7. **DEVE** limitar também as dimensões decodificadas de imagens (largura, altura, total de pixels) e o número de páginas ou objetos de documentos, antes de decodificar por completo. Porque: uma imagem de poucos KB pode exigir gigabytes de memória ao ser decodificada (inundação de pixels).
8. **DEVERIA** rejeitar arquivos compactados quando o negócio não os exige. Porque: contêm arquivos de vários tipos, caminhos, links simbólicos e expansão explosiva; cada entrada é um novo upload.

### Arquivos compactados (quando inevitáveis)

9. **DEVE** conferir, antes de extrair, o tamanho descompactado total declarado, o número de entradas, a razão de compressão e a profundidade de aninhamento, e abortar ao ultrapassar qualquer limite; **DEVE** também medir os bytes realmente produzidos durante a extração, abortando ao exceder o orçamento. Porque: os metadados do cabeçalho são declarações do atacante, e existem construções que expandem em enorme proporção sem nenhum aninhamento, então limitar profundidade não basta.
10. **DEVE** extrair com nomes gerados pelo servidor, ignorando qualquer caminho vindo do arquivo, e rejeitar entradas com caminho absoluto, `..`, ou links simbólicos (salvo lista curta de destinos permitidos). Porque: evita escrita fora do diretório de destino (*zip slip*) e leitura de arquivos do servidor via link.
11. **DEVE** validar cada entrada extraída como se fosse um upload independente (tipo real, tamanho, varredura). Porque: o contêiner herda a confiança que o conteúdo não merece.
12. **DEVE** extrair e processar com limites de CPU, memória, tempo e disco impostos pelo ambiente de execução, em processo isolado. Porque: o limite da biblioteca pode ter lacuna; o do ambiente é a última barreira.

### Nomes e caminhos

13. **DEVE** gerar o nome de armazenamento no servidor (identificador aleatório não previsível, sem relação com o nome original), e guardar o nome original apenas como metadado de exibição, sanitizado. Porque: elimina travessia de caminho, colisão, sobrescrita e execução por extensão, e evita ataques via nomes curtos alternativos de alguns sistemas de arquivos.
14. **DEVE**, se for inevitável usar parte do nome original, limitar comprimento, restringir a um conjunto pequeno de caracteres, rejeitar ponto inicial, sequências de pontos, hífen ou espaço inicial, e verificar que o caminho final resolvido permanece dentro do diretório pretendido. Porque: a verificação do caminho resolvido é a única que não depende de adivinhar todas as codificações.
15. **DEVE** construir caminhos a partir de dados internos e confiáveis, nunca concatenando campos de entrada. Porque: a mesma disciplina de [Validação como defesa contra ataque e classes de injeção](./04-validacao-como-defesa-e-injecao.md).
16. **DEVE** impedir que o upload sobrescreva objeto existente (gravação condicional "somente se não existir" ou nomes únicos). Porque: sobrescrever é troca de conteúdo legítimo por conteúdo do atacante.

### Armazenamento

17. **DEVE** armazenar fora da raiz servida pela aplicação, preferencialmente em serviço ou host separado (armazenamento de objetos) sem nenhum mecanismo de execução; se for inevitável dentro da raiz, o diretório recebe apenas permissão de escrita para o processo, sem execução e sem manipuladores de script. Porque: arquivo que não é alcançável pelo interpretador não pode ser executado como código no servidor.
18. **DEVE** desabilitar em diretórios de upload a leitura de configuração por diretório do servidor web e bloquear o envio de arquivos que a sobrescrevam. Porque: um único arquivo de configuração enviado pode remapear extensões inofensivas para execução.
19. **DEVE** aplicar menor privilégio: o processo que grava uploads não lê o resto do sistema; o que serve downloads não grava; o que processa não tem credenciais de rede além do necessário. Porque: contém o dano de um parser comprometido. Ver [Menor privilégio, isolamento e contenção](./11-menor-privilegio-e-isolamento.md).
20. **DEVERIA** evitar armazenar o arquivo em banco de dados, salvo ganho claro e equipe de dados dedicada. Porque: acrescenta custo de desempenho e backup, e nova superfície de injeção, sem tornar o arquivo mais seguro.
21. **DEVE** gravar primeiro em área de **quarentena** (privada, sem leitura pública, sem execução) e só promover ao armazenamento final após passar nas verificações; **NUNCA** gravar no destino final para validar depois. Porque: janela entre gravar e apagar é explorável por corrida, e diretórios temporários previsíveis podem ser adivinhados.
22. **DEVE** criptografar em repouso e cifrar em trânsito, conforme [Criptografia aplicada](./08-criptografia-aplicada.md), e manter política de retenção e exclusão do arquivo. Porque: arquivos de usuário frequentemente contêm dados pessoais.

### Varredura, quarentena e liberação

23. **DEVE** modelar o ciclo de vida como máquina de estados explícita: `recebido → em_quarentena → em_varredura → liberado | rejeitado`, e só `liberado` é elegível para download, visualização ou uso por outros componentes. Porque: estado explícito impede que um caminho esquecido sirva arquivo não verificado.
24. **DEVE** fazer a transição de estado de forma atômica e idempotente, e fazer a varredura a partir de cópia imutável (identificada por hash do conteúdo), de modo que o arquivo verificado seja exatamente o liberado. Porque: evita corrida em que o conteúdo muda entre verificar e usar.
25. **DEVE** tratar falha, expiração ou ausência de resposta do varredor como não liberado (falhar fechado), com reenvio limitado e fila de itens mortos para análise humana. Porque: varredor indisponível não pode se tornar passe livre.
26. **DEVE** varrer com assinaturas atualizadas e, quando houver recurso, com análise em ambiente isolado (sandbox) para tipos executáveis ou documentos com macros; **DEVE** reanalisar periodicamente objetos já liberados quando as assinaturas forem atualizadas. Porque: o que está limpo hoje pode ser reconhecido como malicioso amanhã.
27. **DEVE** rodar o varredor em ambiente isolado e sem rede de saída além do necessário, com limites de recursos. Porque: o varredor é um parser de formatos hostis e frequentemente tem privilégios altos.
28. **EVITAR** consultar serviços externos públicos de reputação enviando o arquivo inteiro. Porque: pode vazar dados do usuário; prefira enviar apenas o hash. Ver [SSRF e controle de saída](./06-ssrf-e-controle-de-saida.md) para o controle do tráfego de saída.
29. **DEVERIA** oferecer canal para denúncia de conteúdo ilícito ou de violação de direitos, e revisão manual em sandbox quando o arquivo for publicado amplamente. Porque: automação não pega tudo; ver [Abuso e fraude](./18-abuso-e-fraude.md).

### Sanitização, reprocessamento e isolamento de bibliotecas

30. **DEVE**, para imagens, decodificar e **recodificar** para um formato permitido do lado do servidor, descartando todos os metadados e blocos auxiliares, e armazenar apenas a versão recodificada (e as derivadas, como miniaturas). Porque: produz arquivo novo cuja estrutura é controlada por você, quebra poliglotas baseados em metadados e remove localização GPS e dados do dispositivo (privacidade).
31. **DEVE** tratar a recodificação como processamento perigoso, não como garantia: usar biblioteca atual, restringir formatos de entrada a uma lista fechada, desabilitar delegados e decodificadores desnecessários (vetoriais, scripts de página, formatos de documento chamados indiretamente), impor limites de memória, disco, tempo e pixels. Porque: conversores de mídia e documento já tiveram falhas graves de execução de código, em que arquivo com extensão de imagem era na verdade outro formato repassado a um interpretador.
32. **DEVE** executar processamento de mídia e documentos em **contêiner efêmero ou processo isolado**: sem credenciais, sem acesso à rede interna, sistema de arquivos somente leitura exceto diretório de trabalho temporário, usuário sem privilégios, filtro de chamadas de sistema, limites de CPU, memória, processos e tempo; resultado devolvido por canal estreito (arquivo de saída) e o ambiente descartado a cada trabalho. Porque: o parser vai ser comprometido algum dia; o isolamento define o que o atacante ganha.
33. **DEVERIA** processar de forma assíncrona (fila de trabalhos), nunca na thread de atendimento da requisição, com concorrência limitada. Porque: protege a disponibilidade e permite aplicar quarentena. Ver [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/).
34. **DEVE**, para documentos de escritório e PDF, preferir CDR (reconstruir o documento sem macros, scripts, objetos incorporados, links externos e ações automáticas) ou converter para formato mais simples (imagem raster ou PDF achatado) antes de entregar. Porque: o formato original carrega conteúdo ativo.
35. **DEVE**, para formatos baseados em XML ou com referências externas, desabilitar resolução de entidades externas, DTD e carga de recursos remotos, e limitar expansão de entidades. Porque: leitura de arquivos locais, SSRF e bombas de expansão.
36. **DEVE** manter bibliotecas de processamento sob gestão de vulnerabilidades e atualização acelerada. Porque: são alvo recorrente; ver [Segurança da cadeia de suprimentos](./13-seguranca-da-cadeia-de-suprimentos.md).
37. **DEVE** remover metadados de privacidade (localização, autor, modelo de dispositivo, miniaturas incorporadas, histórico de edição) de arquivos entregues a terceiros, a menos que sejam requisito do negócio. Porque: vazamento acidental de dado pessoal; ver [Privacidade por design](./19-privacidade-por-design.md).

### Entrega

38. **DEVE** servir conteúdo de usuário de **origem separada** da aplicação (domínio distinto, sem cookies de sessão, sem credenciais ambientais, preferencialmente sem ser subdomínio com cookie compartilhado). Porque: neutraliza script armazenado mesmo que algum arquivo ativo escape das demais camadas.
39. **DEVE** definir sempre, no servidor, o tipo da resposta a partir do tipo **real validado e armazenado** (nunca do nome nem do tipo enviado pelo cliente), e enviar o cabeçalho que proíbe o navegador de adivinhar o tipo (`nosniff`). Porque: o navegador, sem isso, pode reinterpretar texto ou imagem como HTML executável.
40. **DEVE** servir como **download forçado** (disposição de anexo) todo tipo que não precise ser exibido inline; só tipos de imagem raster, vídeo e áudio inofensivos e já recodificados podem ser inline. HTML, SVG, XML, e qualquer tipo com capacidade de script **NUNCA** são servidos inline pela origem principal. Porque: anexo não renderiza.
41. **DEVE** adicionar política de segurança de conteúdo restritiva na resposta de arquivos de usuário (sem script, sem recursos externos, bloqueio de enquadramento quando aplicável) e política de isolamento de recursos entre origens. Porque: segunda barreira se o tipo for reinterpretado.
42. **DEVE** emitir o nome de arquivo no cabeçalho de download a partir de metadado sanitizado, codificado conforme o padrão de cabeçalhos, nunca de parâmetro da requisição. Porque: evita injeção de cabeçalho e nomes enganosos (por exemplo, extensão dupla ou caracteres de direção invertida).
43. **DEVE** verificar autorização do solicitante no **momento do download**, por objeto (dono, compartilhamento, tenant), e **NUNCA** depender do sigilo do nome ou da URL. Porque: nome aleatório reduz enumeração mas não substitui controle de acesso; ver [Identidade e acesso](../identidade-e-acesso/).
44. **DEVE** servir arquivos privados por meio de endereço assinado de curta duração gerado após a checagem de autorização, ou por proxy autenticado, e arquivos públicos por mapeamento de identificador interno para objeto. Porque: o endereço permanente e público de arquivo privado é vazamento.
45. **DEVERIA** limitar a taxa e a banda de downloads por usuário e por objeto, e proteger o endpoint com a mesma prioridade do de upload. Porque: requisição pequena gera resposta grande, amplificando negação de serviço e custo.
46. **DEVE** responder a erros de upload sem expor caminhos internos, versão de biblioteca ou detalhes do varredor. Porque: vazamento de informação facilita o ataque seguinte.

### Envio direto ao armazenamento por endereço assinado

47. **DEVE** emitir o endereço assinado no backend somente após autenticar, autorizar e checar cota, e **DEVE** definir no próprio servidor a chave do objeto (identificador aleatório, dentro de prefixo do usuário ou tenant), nunca aceitando a chave do cliente. Porque: o cliente não pode escolher onde escreve nem sobrescrever objeto alheio.
48. **DEVE** usar o mecanismo de envio por formulário com **política assinada** que imponha condições (faixa de tamanho mínimo e máximo, prefixo de chave fixo, tipo declarado exato, expiração, visibilidade privada) quando o armazenamento oferecer; o mecanismo de envio por simples escrita (PUT) assinada **não** impõe limite de tamanho, e a assinatura costuma travar apenas o tipo declarado e a chave. Porque: sem condição de tamanho, o endereço assinado é cheque em branco de disco. (Confirmar no manual do armazenamento adotado o que cada modo assinado de fato impõe.)
49. **DEVE** usar validade curta (minutos), uso para uma única operação e um único objeto, apenas por HTTPS, e não registrar o endereço completo em logs. Porque: o endereço é uma credencial portadora: quem o possui, usa; o tempo máximo permitido por alguns serviços (dias) é inaceitável para upload.
50. **DEVE** tratar tudo que chega por esse caminho como **não confiável e em quarentena**: o armazenamento recebe em contêiner ou prefixo de quarentena privado, sem acesso de leitura público e sem notificação ao usuário final; um evento de "objeto criado" dispara o fluxo (validação de tipo real e tamanho, varredura, reprocessamento) e só então o objeto é **copiado** (ou movido) para o armazenamento liberado. Porque: o servidor de aplicação não viu os bytes, e o tipo declarado na assinatura é só um dado do cliente.
51. **DEVE** associar o objeto enviado a um registro no banco (identificador, dono, estado, tipo esperado, tamanho esperado, hash) criado **antes** da emissão do endereço, e conferir na promoção que o objeto bate com o registro; registros e objetos órfãos expiram e são apagados. Porque: sem registro prévio não há como distinguir upload legítimo de lixo, nem limpar.
52. **DEVE** configurar o armazenamento com regras de ciclo de vida que apaguem automaticamente objetos em quarentena não promovidos, e com política que proíba leitura pública e listagem. Porque: quarentena eterna é custo e risco.
53. **DEVE** configurar no armazenamento a política de origem cruzada do navegador (CORS) restrita à origem da aplicação, apenas aos métodos e cabeçalhos necessários. Porque: evita uso do endereço por páginas de terceiros.
54. **DEVERIA** exigir soma de verificação de integridade calculada pelo cliente e conferida pelo armazenamento. Porque: detecta corrupção e troca de conteúdo em trânsito.
55. **DEVE** aplicar as mesmas regras de entrega (origem separada, `nosniff`, anexo) ao objeto servido pelo armazenamento, inclusive a configuração do tipo e da disposição gravados no objeto na promoção (sobrescrevendo o que o cliente declarou). Porque: o armazenamento serve o que está nos metadados do objeto, e quem os escolheu foi o cliente.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O negócio precisa só de imagens | Aceitar raster por lista fechada; decodificar, recodificar, remover metadados, descartar original | Passar para a linha do tipo exigido |
| O negócio exige documentos de escritório ou PDF | CDR ou conversão para formato mais simples em ambiente isolado; entregar como anexo | Não aceitar o formato |
| O usuário precisa enviar HTML, SVG ou marcação | Não aceitar; se inevitável, sanitizar com biblioteca de lista permitida e servir só de origem separada, em anexo ou com política de conteúdo sem script | Converter para imagem raster no servidor |
| Aceitar arquivos compactados é inevitável | Limites de tamanho total, entradas, razão, profundidade e bytes reais, extração em isolamento, cada entrada revalidada | Pedir arquivos individuais |
| Arquivos grandes (acima do limite razoável da aplicação) | Envio direto ao armazenamento com política assinada e quarentena | Upload pela aplicação com leitura em fluxo e corte ao limite |
| O armazenamento só oferece URL assinada de escrita simples sem limite de tamanho | Impor limite por regra do armazenamento (ciclo de vida, cotas, alarmes) e verificar tamanho na quarentena, apagando excesso; ou proxy | Usar o modo de formulário com política |
| O arquivo é público (avatar, imagem de produto) | Mapear identificador interno para objeto; servir de origem separada, via rede de distribuição de conteúdo, sempre recodificado | Privado: autorizar por requisição e usar endereço assinado de leitura curto |
| O arquivo é privado ou sensível | Quarentena, varredura, endereço assinado de leitura curto após checagem de acesso | |
| A varredura não está disponível ou falha | Manter em quarentena e falhar fechado; alertar | Nunca liberar por padrão |
| O formato exige biblioteca de conversão complexa (mídia, documento) | Processo efêmero isolado, sem rede, com limites, fila assíncrona | Não oferecer a conversão |
| A origem separada não é viável | Forçar anexo para tudo, `nosniff`, política de conteúdo restritiva, recodificar imagens e nunca servir marcação | Aceitar o risco explicitamente como exceção registrada |
| Tipos executáveis ou instaladores | Não aceitar. Se for o produto, varredura com análise comportamental, assinatura e revisão manual | |

> Nota (posição minoritária): parte dos guias admite o armazenamento do arquivo dentro da raiz servida desde que o diretório seja somente escrita e sem execução; a posição dominante, adotada aqui, é preferir host ou serviço separado, tratando a raiz servida como exceção. Outra divergência: alguns guias consideram a validação por assinatura de bytes suficiente para tipos de imagem simples; as fontes de pesquisa sobre poliglotas mostram que não é, e a regra aqui é nunca decidir só por ela.

## Checklist

**Ao planejar**

- [ ] Lista fechada de tipos, extensões, tamanhos e dimensões documentada por funcionalidade.
- [ ] Modelo de ameaças do upload cobrindo as quatro fases (recepção, armazenamento, processamento, entrega); ver [Modelagem de ameaças](./02-modelagem-de-ameacas.md).
- [ ] Decisão registrada sobre origem separada para conteúdo de usuário.
- [ ] Máquina de estados de quarentena, varredura e liberação desenhada, com falha fechada.
- [ ] Caminho de upload definido (via aplicação ou direto ao armazenamento) e quem aplica o limite de tamanho em cada um.
- [ ] Ambiente isolado para processamento e varredura previsto (limites, sem rede, sem credenciais).
- [ ] Política de retenção, exclusão e cotas por usuário.
- [ ] Estratégia de atualização rápida das bibliotecas de processamento e das assinaturas.
- [ ] Requisitos de privacidade: remoção de metadados, retenção, exclusão a pedido.

**Ao revisar**

- [ ] Tipo decidido por conteúdo detectado no servidor; extensão, tipo declarado e conteúdo precisam concordar.
- [ ] Nome de armazenamento gerado no servidor; nome original só como metadado sanitizado.
- [ ] Nenhum caminho montado com entrada do usuário; caminho resolvido verificado.
- [ ] Limite de tamanho aplicado durante a leitura; limites de quantidade, cota e dimensões presentes.
- [ ] Arquivos compactados: limites de total, entradas, razão, profundidade, bytes reais; sem links simbólicos; entradas revalidadas.
- [ ] Armazenamento fora da raiz servida, sem execução, sem configuração por diretório.
- [ ] Uploads só chegam ao armazenamento final após quarentena e varredura; estado `liberado` é a única porta de acesso.
- [ ] Imagens recodificadas e sem metadados; documentos reconstruídos ou convertidos.
- [ ] Processamento em isolamento com limites; não roda no processo da aplicação.
- [ ] Respostas de download com tipo vindo do metadado validado, `nosniff`, anexo para tudo que não for mídia inofensiva e política de conteúdo restritiva.
- [ ] Origem de entrega sem cookies da aplicação.
- [ ] Autorização por objeto verificada a cada download.
- [ ] Endereços assinados: curta validade, chave definida pelo servidor, condições de tamanho, tipo e prefixo, sem log do endereço completo.
- [ ] Objetos enviados direto vão para quarentena, com registro prévio e regra de expiração dos órfãos.
- [ ] Mensagens de erro sem vazamento de caminho ou versão.
- [ ] Testes cobrindo extensões duplas, byte nulo, nomes com `..`, poliglota, arquivo compactado explosivo, imagem enorme, tipo declarado divergente.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Código compara `Content-Type` do formulário com uma lista e considera validado | Detectar o tipo real por conteúdo; tratar o declarado como dica |
| Verificação só da extensão ou lista de extensões proibidas | Lista de extensões permitidas, nome gerado pelo servidor, tipo por conteúdo |
| Validação de extensão antes de decodificar o nome ou antes de normalizar | Decodificar e normalizar primeiro; depois validar; preferir nome gerado |
| Arquivo gravado com o nome original em diretório servido pela aplicação | Nome aleatório, armazenamento fora da raiz servida, sem execução |
| Arquivo gravado no destino final e apagado se a varredura reprovar | Quarentena privada, promoção só após aprovação |
| Imagem armazenada como veio, apenas conferindo cabeçalho de assinatura | Decodificar, recodificar, remover metadados, descartar o original |
| Conversor de mídia no mesmo processo e com as mesmas credenciais da aplicação | Processo efêmero isolado, sem rede, sem credenciais, com limites |
| Biblioteca de conversão com todos os formatos e delegados habilitados | Lista fechada de formatos de entrada; desabilitar o resto |
| Extração de arquivo compactado confiando no tamanho do cabeçalho | Contar os bytes realmente produzidos e abortar ao exceder o orçamento |
| Extração com os caminhos internos do arquivo | Nomes gerados, rejeição de `..`, absolutos e links simbólicos |
| Conteúdo de usuário servido no domínio principal | Origem separada sem cookies da aplicação |
| Resposta de download sem `nosniff`, tipo vindo do nome do arquivo ou da requisição | Tipo vindo do metadado validado, `nosniff`, anexo |
| HTML ou SVG de usuário exibido inline | Não aceitar, sanitizar ou servir como anexo em origem separada |
| URL permanente e pública para arquivo privado | Endereço assinado curto após checagem de autorização |
| Endereço assinado válido por dias, ou aceitando a chave enviada pelo cliente | Minutos, chave gerada pelo servidor, prefixo fixo |
| Endereço assinado sem condição de tamanho | Política assinada com faixa de tamanho, ou regra do armazenamento e verificação em quarentena |
| Backend confia que o arquivo enviado direto "foi validado no cliente" | Todo objeto chegado por endereço assinado é não confiável e passa pela quarentena |
| Varredor fora do ar resulta em liberação | Falhar fechado, manter em quarentena, reprocessar |
| Antivírus como única defesa | Defesa em camadas: tipo real, recodificação, isolamento, entrega segura |
| Mensagem de erro mostra caminho do servidor ou versão da biblioteca | Mensagem genérica; detalhe só em log interno |
| Sem limite de cota por usuário ou de pixels por imagem | Cotas e limites de dimensão aplicados antes da decodificação completa |

## Exemplo agnóstico

Fluxo completo com envio direto ao armazenamento, quarentena e entrega segura (pseudocódigo).

```text
CONSTANTES
  TIPOS_PERMITIDOS = { "image/png": "png", "image/jpeg": "jpg", "application/pdf": "pdf" }
  TAMANHO_MAX      = 10 MiB
  PIXELS_MAX       = 40_000_000
  VALIDADE_URL     = 5 minutos
  ARRENDAMENTO     = 10 minutos                        # maior que o limite de tempo do processamento
  MAX_TENTATIVAS   = 5

# 1. Pedido de envio: nada de bytes passa aqui
funcao solicitar_envio(usuario, nome_original, tipo_declarado, tamanho_declarado):
    exigir autenticado(usuario) e autorizado(usuario, "enviar")
    exigir tipo_declarado em TIPOS_PERMITIDOS
    exigir 0 < tamanho_declarado <= TAMANHO_MAX
    exigir cota_disponivel(usuario, tamanho_declarado)

    id    = identificador_aleatorio()                  # nunca vem do cliente
    chave = "quarentena/" + usuario.tenant + "/" + id  # prefixo fixo, sem nome original
    gravar_registro(id, dono=usuario, estado="aguardando_envio",
                    tipo_esperado=tipo_declarado, tamanho_max=TAMANHO_MAX,
                    nome_exibicao=sanitizar(nome_original), expira_em=agora()+1 hora)

    politica = assinar_politica(
        chave        = igual(chave),
        tipo         = igual(tipo_declarado),
        tamanho      = entre(1, TAMANHO_MAX),
        visibilidade = igual("privado"),
        expira_em    = agora() + VALIDADE_URL)
    retornar { id, destino: armazenamento_url, campos: politica }

# 2. Evento "objeto criado" na quarentena (executa em trabalhador isolado; o evento pode chegar repetido)
funcao ao_receber_objeto(chave): processar(id_da(chave))

funcao processar(id):
    chave = chave_de_quarentena(id)
    token = identificador_aleatorio()                  # identifica esta tentativa
    # Uma única atualização condicional: estado = em_varredura, arrendatario = token,
    # arrendado_ate = agora() + ARRENDAMENTO, tentativas + 1, somente se "aguardando_envio",
    # ou se "em_varredura" com arrendamento vencido e tentativas < MAX_TENTATIVAS.
    reg = tomar_arrendamento(id, token)
    se nao tomou:
        atual = obter_registro(id)                     # erro de leitura propaga; não equivale a "ausente"
        se atual ausente ou atual.estado em {"liberado", "rejeitado"}: apagar(chave)   # reenvio fora de hora
        retornar                                       # em varredura por outro, ou em itens mortos: não tocar
    tentar:
        copia = copiar_para_area_de_trabalho_isolada(chave)    # sem rede, sem credenciais, com limites
        motivo, limpo, tipo_real = inspecionar(copia, reg)
        se motivo existe:
            se mover_se_arrendatario(id, token, "rejeitado", motivo): apagar(chave)
            retornar
        destino = "liberado/" + id + "/" + token + "." + TIPOS_PERMITIDOS[tipo_real]   # não sobrescreve outra tentativa
        gravar_objeto(destino, limpo,
                      tipo = tipo_real,                # sobrescreve o declarado pelo cliente
                      disposicao = "anexo",
                      cabecalhos = { nosniff, politica_de_conteudo_restritiva })
        # só promove se ainda for o arrendatário: trabalhador lento não desfaz o resultado de quem o substituiu
        se mover_se_arrendatario(id, token, "liberado", destino=destino, hash=hash(limpo)): apagar(chave)
        senao: apagar(destino)
    em erro:                                           # varredor fora, tempo esgotado, limite de recurso
        registrar_erro_e_encurtar_arrendamento(id, token, espera_crescente(reg.tentativas))   # a limpeza retoma
    finalmente: apagar_area_de_trabalho()

funcao inspecionar(copia, reg):                        # devolve motivo de rejeição, ou o arquivo limpo
    se tamanho(copia) > TAMANHO_MAX: retornar "tamanho"
    tipo_real = detectar_tipo_por_conteudo(copia)
    se tipo_real nao em TIPOS_PERMITIDOS ou tipo_real != reg.tipo_esperado: retornar "tipo"
    v = varrer_malware(copia)
    se v == infectado: retornar "malware"
    se v != limpo: lancar erro_do_varredor             # não libera nem acusa: tenta de novo
    se tipo_real comeca com "image/":
        se pixels(copia) > PIXELS_MAX: retornar "dimensoes"
        limpo = recodificar(copia, formato=tipo_real, sem_metadados=verdadeiro,
                            limites={memoria, tempo, pixels})
    senao:
        limpo = reconstruir_documento(copia, sem_conteudo_ativo=verdadeiro)  # ou converter
    retornar nenhum, limpo, tipo_real

# 3. Download
funcao entregar(usuario, id):
    reg = obter_registro(id)
    exigir reg.estado == "liberado" e pode_acessar(usuario, reg)    # a cada requisição
    url = assinar_leitura(reg.destino, validade = 2 minutos,
                          nome_download = reg.nome_exibicao)        # sanitizado e codificado
    retornar redirecionar(url)   # servida em origem separada, sem cookies da aplicação

# 4. Limpeza periódica
a cada poucos minutos:
    "aguardando_envio" vencido: se o objeto existe, processar(id) (o evento se perdeu); senao apagar o registro
    "em_varredura" com arrendamento vencido: se tentativas < MAX_TENTATIVAS, processar(id);
        senao mover para "itens_mortos" (condicionado ao estado lido) e alertar; o objeto fica na quarentena
    apagar objetos de "quarentena/" sem registro e de "liberado/" que nenhum registro referencia,
        só depois de passado o maior arrendamento
```

## Referências

**Livros**

- Michal Zalewski, *The Tangled Web: A Guide to Securing Modern Web Applications*, cap. 13 (Content Recognition Mechanisms), cap. 7 e cap. 9 — https://nostarch.com/tangledweb — embasa: sniffing de conteúdo pelo navegador, necessidade de tipo correto e entrega segura de conteúdo de usuário (só a página oficial com sumário e descrição foi aberta; o texto do capítulo 13 não foi acessível, 403 no site do editor: citado por conhecimento consolidado, confirmado pela regra de `nosniff` e anexo na fonte comunitária da OWASP abaixo).
- Dafydd Stuttard, Marcus Pinto, *The Web Application Hacker's Handbook*, cap. 10 (Attacking Back-End Components) e cap. de ataques à lógica de aplicação — (não aberto: citado por conhecimento consolidado) — embasa: enumeração de ataques de upload (extensão, tipo declarado, travessia de caminho, execução em diretório de upload); as regras equivalentes foram confirmadas nas fontes abertas OWASP e PortSwigger abaixo.

**Artigos/papers**

- David Fifield, *A better zip bomb* (USENIX WOOT 2019) — https://www.usenix.org/conference/woot19/presentation/fifield — embasa: existência de bomba de compressão sem aninhamento (entradas sobrepostas, razão acima de 28 milhões), logo limite de profundidade não basta e é preciso limitar bytes produzidos e entradas.
- Resumo do artigo sobre detecção de arquivos poliglotas (arXiv 2407.01529) — https://arxiv.org/html/2407.01529v1 — embasa: definição de poliglota, falha de filtros que identificam só o primeiro formato, recomendação de CDR para imagens.

**Blogs**

- HackerOne, *Vulnerability Deep Dive: Gaining RCE Through ImageMagick* — https://www.hackerone.com/vulnerability-management/gaining-rce-through-imagemagick — embasa: arquivo com extensão de imagem repassado a interpretador de documento, necessidade de lista fechada de formatos, desabilitar delegados e manter bibliotecas atualizadas.

**Sites/guias de referência**

- OWASP, *File Upload Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html — embasa: lista de extensões permitidas, nome gerado, não confiar em `Content-Type`, assinatura nunca isolada, local de armazenamento por prioridade, recodificação de imagem, CDR, varredura, limites de tamanho, arquivos compactados.
- OWASP, *Unrestricted File Upload* — https://community.owasp.org/vulnerabilities/Unrestricted_File_Upload — embasa: consequências, `nosniff` e anexo na entrega, bloqueio de execução e configuração por diretório, domínio separado.
- PortSwigger Web Security Academy, *File upload vulnerabilities* — https://portswigger.net/web-security/file-upload — embasa: desvios de extensão, travessia de caminho no nome, poliglotas, condições de corrida, método de escrita habilitado, retenção em local temporário até validar.
- OWASP ASVS 5.0, capítulo V5 File Handling — https://github.com/OWASP/ASVS/blob/master/5.0/en/0x14-V5-File-Handling.md — embasa: requisitos 5.1 a 5.4 (documentação, tipo real e dentro de arquivos compactados, limite descompactado e de entradas, links simbólicos, pixels, execução, caminhos, nome no cabeçalho, varredura antes de servir).
- Amazon Web Services, *Uploading objects with presigned URLs* — https://docs.aws.amazon.com/AmazonS3/latest/userguide/PresignedUrlUploadObject.html — embasa: endereço assinado limitado às permissões de quem o gera, sobrescrita de chave existente, validade até 7 dias e necessidade de tipo idêntico ao assinado. As condições de política assinada (faixa de tamanho, prefixo de chave) são citadas por conhecimento consolidado: a página de política não pôde ser lida; confirmar no manual do armazenamento adotado.
