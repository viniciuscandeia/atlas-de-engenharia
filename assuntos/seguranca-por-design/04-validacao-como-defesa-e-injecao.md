---
assunto: seguranca-por-design
topico: validacao-como-defesa-e-injecao
resumo: "Como tratar dados não confiáveis: separar código de dados, parametrizar, codificar a saída por contexto, validar por lista de permissão após canonicalizar, desserializar só dados puros e impor limites de tamanho, profundidade e custo."
quando_ler: "ao projetar ou revisar qualquer ponto em que dado externo vira consulta, comando, template, caminho de arquivo, documento estruturado, objeto desserializado ou padrão de busca"
relacionados: [seguranca-por-design/01-principios-de-design-seguro, seguranca-por-design/02-modelagem-de-ameacas, seguranca-por-design/03-owasp-top-ten-e-catalogos-de-riscos, seguranca-por-design/05-seguranca-no-navegador, seguranca-por-design/06-ssrf-e-controle-de-saida, seguranca-por-design/07-seguranca-de-uploads, seguranca-por-design/11-menor-privilegio-e-isolamento, seguranca-por-design/12-seguranca-da-camada-de-dados, seguranca-por-design/15-testes-de-seguranca, erros-e-validacao, banco-de-dados/11-acesso-a-dados-pela-aplicacao]
---
# Validação como defesa contra ataque e classes de injeção

## Conceitos

**Dado não confiável** é todo byte que atravessa uma fronteira de confiança: corpo, cabeçalho, parâmetro de URL, nome de arquivo, conteúdo de arquivo, mensagem de fila, valor lido de armazenamento que um dia foi escrito por usuário (injeção de segunda ordem), resposta de terceiro e metadados de cliente. "Já foi validado na entrada" não torna um dado confiável em outro contexto.

**Causa raiz da injeção.** Injeção ocorre quando dado não confiável é enviado a um interpretador e o interpretador o trata como parte do programa. O interpretador pode ser um motor de consulta, um shell, um servidor de diretório, um motor de templates, um avaliador de expressões, um parser de documentos, um navegador ou um protocolo textual. O problema é sempre o mesmo: um único canal (uma string) carrega código e dados, e a fronteira entre eles é decidida pelo interpretador, não por quem montou a string.

**Correção estrutural.** Manter código e dados em canais separados. A consulta é uma constante fixa no código-fonte; os valores trafegam por um mecanismo de ligação que o interpretador nunca reanalisa como sintaxe. Onde não existe canal separado, escapar conforme a sintaxe exata do contexto de destino é o recurso de segunda linha, e restringir o que pode ser expresso (lista de permissão) é a camada complementar.

**Validar, codificar e parametrizar são três controles distintos:**

| Controle | Pergunta que responde | Onde atua | Substitui os outros? |
|---|---|---|---|
| Validação de entrada | "Este dado é aceitável para o que o sistema espera receber?" | Na fronteira de entrada | Não |
| Parametrização / ligação | "Como o dado chega ao interpretador sem virar sintaxe?" | No ponto de uso, para interpretadores com canal de dados | Não |
| Codificação de saída | "Como o dado é representado dentro do formato de destino?" | No ponto de emissão, por contexto | Não |

Validação reduz a superfície e rejeita lixo, mas muitos campos legítimos precisam conter caracteres perigosos (um nome com apóstrofo, um texto com sinais de menor). Por isso validação nunca é a defesa primária contra injeção. Codificar na entrada também não funciona: a mesma string é usada depois em contextos diferentes, e cada um exige codificação própria.

**Linguagem de entrada.** A abordagem de segurança por linguagens formais trata toda entrada válida como uma linguagem e a manipulação de entrada como um reconhecedor dessa linguagem. Consequências práticas: (a) validação espalhada pelo código, sem reconhecedor único, diverge do que o desenvolvedor imagina ser válido; (b) quanto mais poderosa a linguagem de entrada (quanto mais perto de Turing-completa), menos é possível provar que dois componentes a interpretam do mesmo jeito; (c) a poder computacional exposto ao atacante deve ser o mínimo necessário. Dado estruturado deve ser decodificado por um parser estrito, uma única vez, em um objeto tipado, e o restante do sistema usa só o objeto tipado.

**Divergência de interpretação.** Dois componentes em cadeia (um proxy e um servidor, um validador e um executor, um gateway e um serviço, um verificador de assinatura e um consumidor) que analisam a mesma mensagem de formas ligeiramente diferentes permitem que o atacante construa uma entrada que o primeiro julga inofensiva e o segundo executa de outro modo. A equivalência entre dois parsers de linguagens complexas é indecidível em geral; a defesa é reduzir ambiguidade e complexidade do formato e normalizar na primeira borda.

**Falhas de memória.** Em código que gerencia memória manualmente, entrada com tamanho ou índice controlado pelo atacante vira escrita ou leitura fora dos limites, uso após liberação e estouro de inteiro. Medições em grandes bases de código mostram que cerca de 70% das vulnerabilidades graves em projetos de linguagem sem segurança de memória são dessa classe. A correção estrutural é escolher linguagem e abstrações em que a classe não é expressável; validar tamanhos é complemento, não substituto.

## Regras

**Princípios gerais**

1. **DEVE** tratar como não confiável todo dado vindo de fora da fronteira de confiança, incluindo dados armazenados que originalmente vieram de usuário. Porque: injeção de segunda ordem explora justamente a suposição de que o dado guardado é seguro.
2. **DEVE** validar no servidor (ou no componente que sofre o ataque), mesmo que o cliente valide. Porque: o atacante controla o cliente e pode contorná-lo.
3. **DEVE** usar lista de permissão: definir o que é aceito (tipo, formato, faixa, tamanho, conjunto de valores) e rejeitar o resto. Porque: listas de bloqueio enumeram o que já se conhece e perdem variantes de codificação, novas sintaxes e casos limítrofes.
4. **DEVE** rejeitar entrada inválida com erro claro, em vez de "limpar" e continuar. Porque: remover trechos suspeitos cria cadeias novas (remover uma ocorrência pode juntar as partes restantes) e processa dado parcialmente validado.
5. **DEVE** validar sintaxe (tipo, formato, tamanho) e semântica (faz sentido para a operação). Regras de negócio ficam em [erros-e-validacao](../erros-e-validacao/); aqui o foco é o que protege contra ataque.
6. **DEVERIA** centralizar a decodificação e a validação de cada formato de entrada em um único reconhecedor, que produz um tipo de domínio já válido por construção. Porque: validação dispersa diverge das premissas do código e abre brechas; um tipo que só existe se válido impede que dado cru circule.
7. **DEVERIA** manter a linguagem de entrada o mais simples possível (formato regular ou livre de contexto, sem recursos de execução, sem ambiguidade). Porque: poder computacional exposto vira poder do atacante e torna a equivalência entre componentes inverificável.
8. **EVITAR** depender de validação como única defesa de qualquer classe de injeção. Porque: campos legítimos precisam de caracteres especiais; a defesa estrutural é separar código de dados.

**Consultas e interpretadores**

9. **DEVE** usar consultas parametrizadas (ligação de valores) para todo acesso a banco; o texto da consulta é constante no código. Porque: o interpretador recebe estrutura e valores por canais distintos, então o valor nunca é analisado como sintaxe.
10. **DEVE** mapear para valores fixos do aplicativo (lista de permissão) tudo que parâmetro não pode ligar: nomes de tabela e coluna, direção e campo de ordenação, operadores. Porque: ligação só cobre valores; entrada usada como identificador exige escolha entre opções conhecidas.
11. **DEVE** manter dado e estrutura separados também dentro de procedimentos armazenados e de ORMs: nada de montar texto dinâmico por concatenação. Porque: chamar procedimento com argumentos ligados não protege SQL dinâmico construído dentro dele.
12. **EVITAR** escapar manualmente valores em consultas. Porque: regras de escape variam por dialeto e por configuração da sessão; é recurso de último caso, e só com biblioteca do contexto exato.
13. **DEVE** conceder à conta da aplicação apenas o necessário (sem privilégios administrativos, contas separadas por aplicação, somente leitura quando basta, visões para limitar colunas). Porque: se a injeção ocorrer, o dano fica contido. Ver [menor privilégio](./11-menor-privilegio-e-isolamento.md) e [camada de dados](./12-seguranca-da-camada-de-dados.md).
14. **DEVE** para consultas a diretório e a bancos de documentos, usar API parametrizada quando existir; se não existir, escapar com o codificador do contexto (o filtro de busca e o nome distinto têm conjuntos de caracteres especiais diferentes) e restringir por lista de permissão. Porque: cada contexto tem sintaxe própria e escape de um contexto não vale em outro.
15. **DEVE** para expressões de consulta em formatos de documento (caminhos, filtros), usar variáveis ligadas fornecidas pelo motor, nunca concatenação. Porque: o problema é idêntico ao de consultas relacionais.

**Comandos, expressões e templates**

16. **DEVE** preferir a biblioteca da linguagem a invocar processo externo para realizar a tarefa. Porque: API nativa não pode ser manipulada para executar outra coisa.
17. **DEVE**, quando for inevitável chamar processo externo, fixar o executável e as opções no código, passar cada argumento separadamente (vetor de argumentos, sem shell) e validar cada argumento por lista de permissão ou padrão estrito com limite de tamanho. Porque: sem shell não há metacaracteres; mesmo assim um argumento pode ser interpretado como opção.
18. **DEVE** usar o marcador de fim de opções do comando (quando existir) antes de argumentos vindos de fora. Porque: injeção de argumento altera o comportamento do comando sem precisar de shell.
19. **EVITAR** avaliação dinâmica de código ou de expressões a partir de texto não confiável (eval, linguagens de expressão completas). Porque: é execução de código por definição.
20. **DEVE** manter templates no código-fonte do sistema e passar dados como variáveis de contexto; a escolha do usuário mapeia para nomes fixos de template. Porque: construir template a partir de entrada transforma dado em código do motor de templates.
21. **DEVERIA** usar motor de templates sem lógica (ou com sandbox restrito e contexto mínimo, sem segredos nem objetos com efeito colateral) e executar a renderização de conteúdo de terceiros em processo isolado com limites de CPU e memória. Porque: sandbox de linguagem limita acesso, não consumo de recursos.

**Codificação de saída**

22. **DEVE** codificar o dado no momento e no formato de saída, conforme o contexto de destino (corpo de HTML, atributo, script, estilo, URL, cabeçalho, log, arquivo delimitado). Porque: cada contexto tem tokens diferentes; o codificador de um não protege outro.
23. **DEVE** preferir APIs que tratam o valor como texto (atribuição de texto, nós de texto) a APIs que reanalisam como marcação. Porque: elimina a necessidade de escolher codificador.
24. **DEVE** para conteúdo que o usuário pode formatar (HTML rico), passar por biblioteca de saneamento mantida, com lista de permissão de elementos e atributos. Porque: nem validação nem expressão regular substituem um parser de HTML.
25. **DEVE** neutralizar quebras de linha em valores que vão para logs e cabeçalhos de protocolo. Porque: quebra de linha injeta registros falsos e divide respostas (ver [trilha de auditoria](./16-trilha-de-auditoria-e-deteccao.md)). Ataques de navegador (scripts entre sites e requisições forjadas) estão em [segurança no navegador](./05-seguranca-no-navegador.md).

**Canonicalização, caminhos e normalização**

26. **DEVE** decodificar e canonicalizar a entrada uma única vez, para a representação interna, antes de validar, e validar a representação que será realmente usada. Porque: validar antes de decodificar vê uma coisa; o consumidor vê outra.
27. **EVITAR** decodificar de novo a jusante (dupla decodificação). Porque: desfaz a validação anterior (por exemplo, `%252e` vira `%2e` e depois `.`).
28. **DEVE** definir uma política de normalização de texto (forma de composição e de caixa) e aplicá-la antes de validar, armazenar e comparar. Porque: variantes equivalentes de um caractere driblam filtros e comparações de unicidade. Normalizar não é sanear: caracteres perigosos continuam sendo perigosos.
29. **DEVE** rejeitar bytes nulos e caracteres de controle em nomes e identificadores. Porque: o terminador nulo faz a validação ver um nome e o sistema de arquivos abrir outro.
30. **DEVE** para arquivos, não construir caminho a partir de nome fornecido; usar identificador gerado pelo sistema, ou resolver o caminho final (canônico, com links simbólicos resolvidos) e verificar que está dentro do diretório-base permitido antes de abrir. Porque: sequências de subida de diretório, caminhos absolutos e variantes de codificação escapam de filtros de texto.
31. **DEVERIA** abrir o arquivo por descritor a partir do diretório-base (abertura relativa a descritor, sem seguir links) e executar o processo com acesso mínimo ao sistema de arquivos. Porque: reduz a janela entre verificação e uso e limita o dano.

**Desserialização, documentos estruturados e atribuição em massa**

32. **DEVE** nunca desserializar, a partir de fonte não confiável, formatos nativos que reconstroem objetos arbitrários e podem executar código ao carregar. Porque: o atacante escolhe os tipos instanciados e encadeia comportamentos já presentes no sistema (cadeias de gadgets).
33. **DEVE** usar formatos de dados puros (objetos, listas, textos, números) e mapear para tipos de domínio por código próprio, com validação. Porque: o dado é apenas valor; a criação de objetos é decisão do sistema.
34. **DEVERIA** assinar mensagens serializadas e verificar a assinatura antes de qualquer análise, quando o consumidor só deve aceitar dados produzidos por componente confiável. Porque: impede que um terceiro forje o conteúdo. Não substitui limites de tamanho nem a regra 32.
35. **DEVERIA**, se for inevitável desserializar objetos, restringir os tipos por lista de permissão, isolar o código que carrega bibliotecas com cadeias de gadgets longe de componentes expostos à internet e limitar tamanho da entrada. Porque: lista de tipos reduz mas não elimina o risco (novos gadgets surgem).
36. **DEVE** em processadores de documentos estruturados (marcação hierárquica), desativar definições de tipo de documento e resolução de entidades externas; se DTD for indispensável, desativar entidades externas e carregamento de DTD externo e limitar expansão de entidades. Porque: entidades externas leem arquivos locais, disparam requisições de saída e esgotam recursos. Requisições de saída: ver [SSRF](./06-ssrf-e-controle-de-saida.md).
37. **DEVE** tratar como falha (e não continuar) a impossibilidade de aplicar uma opção de endurecimento do parser. Porque: endurecimento parcial dá falsa segurança.
38. **DEVE** aplicar a mesma restrição a transformações de estilo e a validação de esquema, não só ao parser. Porque: essas etapas também resolvem recursos externos.
39. **DEVE** vincular a entrada a um objeto de transferência com lista explícita de campos graváveis (atribuição em massa), nunca diretamente à entidade de domínio. Porque: campos como papel, dono e preço não podem ser definidos pelo cliente. Lista de bloqueio como única proteção falha para campos novos.
40. **DEVE** manter autorização separada: o objeto de transferência limita quais campos mudam, mas não decide quem pode alterar qual registro. Porque: são dois controles independentes (ver [identidade-e-acesso](../identidade-e-acesso/)).
41. **DEVE** definir uma política única para parâmetros repetidos, chaves duplicadas e campos desconhecidos (rejeitar) e aplicá-la em todos os componentes da cadeia. Porque: um componente que lê a primeira ocorrência e outro a última permite que o atacante passe o valor inócuo pelo filtro e o malicioso ao executor (poluição de parâmetros).

**Limites e custo**

42. **DEVE** impor limite de tamanho do corpo antes de armazenar em memória ou analisar, e limites de profundidade de aninhamento, número de elementos, tamanho de string, tamanho de número e taxa de descompressão em todo parser. Porque: entrada pequena pode expandir para consumo exponencial de memória ou de pilha.
43. **DEVE** limitar o comprimento da entrada antes de aplicar expressões regulares, exigir correspondência do valor inteiro e ancorar o padrão. Porque: correspondência parcial deixa passar texto malicioso ao redor.
44. **DEVE** evitar padrões regulares com repetição aninhada ou alternativas sobrepostas dentro de repetição (custo exponencial por retrocesso), preferir motor com tempo linear ou limite de tempo e tratar o estouro como rejeição. Porque: uma entrada curta e forjada pode ocupar o processador por minutos.
45. **EVITAR** construir expressão regular a partir de entrada do usuário sem escapar literalmente o texto. Porque: o atacante fornece o padrão catastrófico.
46. **DEVE** validar cada elemento de coleções e estruturas aninhadas, não só o contêiner. Porque: o atacante põe o dado ruim no nível que ninguém verificou.
47. **DEVERIA** limitar o custo computacional por requisição (tempo, memória, número de elementos produzidos) e responder com erro de cliente. Porque: validação de forma não cobre abuso de recursos.

**Cadeias de componentes e memória**

48. **DEVE** normalizar e validar a mensagem na primeira borda e fazer o componente seguinte reanalisar de forma estrita, rejeitando ambiguidade (cabeçalhos duplicados, comprimentos conflitantes, caracteres inválidos) em vez de "adivinhar". Porque: divergência entre parsers é a base de desincronização e de contrabando de requisições.
49. **DEVERIA** preferir protocolos com delimitação de mensagem inequívoca e evitar rebaixar de um protocolo binário estrito para um textual ambíguo entre componentes internos. Porque: reduz o número de formas de definir o limite de uma mensagem.
50. **DEVERIA** escolher linguagens e bibliotecas com segurança de memória para código que analisa entrada não confiável; quando não for possível, isolar o parser em processo de privilégio mínimo e fuzzar. Porque: eliminar a classe é mais barato e mais confiável do que verificar cada tamanho. Verificações de limite e proteções do compilador são defesa em profundidade.
51. **DEVERIA** executar testes de robustez dos reconhecedores (geração aleatória e guiada por gramática, testes diferenciais entre implementações). Porque: bugs de reconhecimento são encontrados por entradas que ninguém escreveu à mão. Ver [testes de segurança](./15-testes-de-seguranca.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O dado vira valor em consulta de banco | Ligar por parâmetro, consulta constante | Se o motor não tem ligação, escapar com a biblioteca do dialeto exato e restringir por lista de permissão |
| O dado vira identificador (tabela, coluna, ordenação) | Mapear a opção do usuário para valor fixo do aplicativo | Rejeitar tudo que não estiver no mapa |
| Precisa executar programa externo | Usar API da linguagem; se não houver, executável fixo + argumentos separados + validação + fim de opções | Isolar em processo com privilégio mínimo e sem rede |
| O usuário escolhe formato ou aparência | Template fixo + variáveis; opções mapeadas para nomes | Motor sem lógica em sandbox com limites; nunca compilar template do usuário |
| O dado vai para HTML, URL, script, estilo, log | Codificar pelo contexto exato no ponto de saída (ou API de texto) | Biblioteca de saneamento de HTML para marcação rica |
| Há campo livre com caracteres especiais legítimos | Aceitar, validar tamanho e codificação, proteger o ponto de uso | Não bloquear caracteres como "defesa" |
| O formato aceito é pequeno (ids, enumerações, datas) | Lista de permissão estrita (formato fixo, faixa, conjunto) | Padrão restritivo com limite de tamanho |
| Entrada contém caminho ou nome de arquivo | Identificador gerado pelo sistema, sem caminho do usuário | Canonicalizar, resolver links, verificar contenção no diretório-base |
| Precisa trocar objetos entre sistemas | Formato de dados puro e mapeamento próprio | Desserialização com lista de tipos, assinatura, isolamento e limites; nunca de fonte anônima |
| Precisa processar documento estruturado de fonte externa | Parser sem DTD e sem entidades externas, com limites de expansão | Se DTD for obrigatório, desativar externos, limitar expansão e rodar em ambiente sem acesso de rede |
| Expressão regular recebe texto não confiável | Limite de tamanho + padrão sem ambiguidade + motor linear ou tempo limite | Validar com parser manual ou gramática formal |
| Há mais de um componente lendo a mesma mensagem | Mesma política de rejeição de ambiguidade em todos e normalização na borda | Reduzir para um único parser (quem valida também executa) |
| O parser roda código de linguagem sem segurança de memória | Isolar, minimizar privilégio, fuzzar; planejar migração | Linguagem com segurança de memória |

> Nota (posição minoritária): parte da literatura e de equipes defende "codificar na entrada" ou neutralizar caracteres perigosos globalmente por simplicidade. A posição dominante, adotada aqui, é codificar na saída por contexto e parametrizar no uso; a abordagem global falha porque o mesmo dado serve a contextos com sintaxes incompatíveis.

> Nota (posição minoritária): alguns guias aceitam escapar com bibliotecas como solução equivalente à parametrização. A posição dominante é parametrizar sempre que o interpretador suportar; escape é fallback.

## Checklist

**Ao planejar**

- [ ] Mapeei cada ponto em que dado externo chega a um interpretador (consulta, comando, template, caminho, parser, avaliador, protocolo textual, regex).
- [ ] Cada ponto tem a correção estrutural correspondente (parametrização, argumentos separados, template fixo, contenção de caminho) e não depende de filtragem.
- [ ] Defini o formato de cada entrada como reconhecedor único, com tipo de domínio de saída.
- [ ] Defini limites: tamanho do corpo, profundidade, número de elementos, tamanho de string e de número, taxa de descompressão, tempo de CPU por requisição.
- [ ] Decidi o formato de troca (dados puros) e proibi desserialização de objetos nativos de fonte não confiável.
- [ ] Defini política única para duplicatas, campos desconhecidos e codificações em toda a cadeia.
- [ ] Escolhi linguagem com segurança de memória para parsers de entrada externa, ou documentei o isolamento.
- [ ] Modelei divergências entre componentes em cadeia (ver [modelagem de ameaças](./02-modelagem-de-ameacas.md)).

**Ao revisar**

- [ ] Nenhuma consulta é montada por concatenação ou interpolação com dado externo (inclusive dentro de procedimentos armazenados).
- [ ] Identificadores dinâmicos vêm de mapa fixo.
- [ ] Nenhum processo é lançado com shell e dado externo; argumentos são separados e há fim de opções.
- [ ] Nenhum template, expressão ou regex é construído a partir de texto do usuário.
- [ ] A codificação de saída é por contexto e feita no ponto de emissão.
- [ ] Decodificação ocorre uma vez, antes da validação; não há segunda decodificação.
- [ ] Caminhos são resolvidos e verificados dentro do diretório-base, ou nunca são montados com texto do usuário.
- [ ] Parsers de documentos estão sem DTD e entidades externas, com limites de expansão.
- [ ] Atribuição usa objeto de transferência com lista de campos; autorização é checada à parte.
- [ ] Toda regex sobre entrada externa é ancorada, com limite de tamanho e sem repetição aninhada ambígua.
- [ ] Conta de banco e de diretório têm privilégio mínimo.
- [ ] Há testes negativos (entradas maliciosas, malformadas, gigantes, profundas) e fuzzing nos reconhecedores.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Consulta montada com `"... WHERE id = " + entrada` | Consulta constante com ligação de parâmetros |
| Função "limpar entrada" que remove aspas ou palavras como "select" | Remover; parametrizar e validar por lista de permissão |
| Mesmo valor codificado uma vez na entrada e reutilizado em HTML, URL e consulta | Armazenar o valor original e codificar por contexto na saída |
| Procedimento armazenado que concatena parâmetros em texto executado dinamicamente | Ligar valores dentro do procedimento; identificadores por mapa fixo |
| Nome de coluna ou direção de ordenação vindos direto da requisição | Mapa fixo de opções permitidas |
| Comando de shell montado com concatenação, ou lançado por interpretador de comandos | API da linguagem, ou executável fixo com vetor de argumentos |
| Argumento começando com hífen interpretado como opção do comando | Marcador de fim de opções e validação de cada argumento |
| Template ou expressão compilados a partir de campo do usuário | Template fixo + variáveis de contexto |
| Validação do caminho com busca de `../` em texto cru | Canonicalizar, resolver links e verificar contenção no diretório-base; ou identificador gerado |
| Validar, decodificar e validar de novo (ou decodificar duas vezes) | Decodificar uma vez antes de validar |
| Desserialização de objeto nativo vinda de cookie, fila ou requisição | Formato de dados puro e mapeamento próprio; assinatura quando aplicável |
| Parser de documentos com configuração padrão que resolve entidades externas | Desativar DTD e entidades externas; falhar se não for possível |
| Entidade de domínio ligada direto ao corpo da requisição | Objeto de transferência com lista de campos |
| Lista de bloqueio de campos sensíveis para atribuição em massa | Lista de permissão |
| Regex com `(a+)+`, `(a\|aa)+` ou alternância sobreposta sobre texto livre | Reescrever sem ambiguidade, limitar tamanho, usar motor linear ou tempo limite |
| Regex sem âncora (`contains` em vez de correspondência total) | Ancorar o valor inteiro |
| Proxy e servidor leem o mesmo parâmetro e escolhem ocorrência diferente | Rejeitar duplicatas em ambos; política única |
| Limite de tamanho aplicado só depois de carregar tudo em memória | Aplicar antes do buffering |
| Parser de formato externo em linguagem sem segurança de memória, rodando com privilégios altos | Isolar em processo mínimo; migrar para linguagem segura |
| Conta de aplicação com direito de administrador do banco | Contas por função, privilégios mínimos |

## Exemplo agnóstico

Pseudocódigo de uma borda de entrada que combina reconhecedor único, limites, parametrização, mapa de identificadores e codificação por contexto.

```text
// 1. Reconhecedor único: entrada bruta -> tipo de domínio válido por construção
LIMITE_CORPO = 64 KiB; PROFUNDIDADE_MAX = 8; ITENS_MAX = 100

function lerPedidoBusca(corpoBruto):
    if tamanho(corpoBruto) > LIMITE_CORPO: rejeitar(413)
    doc = parserDadosPuros(corpoBruto, profundidade=PROFUNDIDADE_MAX, duplicatas=REJEITAR,
                           camposDesconhecidos=REJEITAR)
    texto  = normalizarUnicode(doc.texto, FORMA_C)  // uma vez, antes de validar: normalizar muda o comprimento
    if not (1 <= comprimento(texto) <= 100): rejeitar(400)
    ordem  = doc.ordem
    if ordem not in {"nome", "criado_em"}: rejeitar(400)   // lista de permissão
    direcao = doc.direcao
    if direcao not in {"asc", "desc"}: rejeitar(400)
    pagina = inteiroNoIntervalo(doc.pagina, 1, 10_000)
    return PedidoBusca(texto, ordem, direcao, pagina)      // construtor privado

// 2. Consulta: estrutura constante; identificadores de mapa fixo; valores ligados
COLUNA_POR_OPCAO  = {"nome": "c.nome", "criado_em": "c.criado_em"}
SENTIDO_POR_OPCAO = {"asc": "ASC", "desc": "DESC"}

function buscar(p: PedidoBusca, usuario):
    sql = "SELECT c.id, c.nome FROM cliente c WHERE c.dono = :dono AND c.nome LIKE :padrao " +
          "ORDER BY " + COLUNA_POR_OPCAO[p.ordem] + " " + SENTIDO_POR_OPCAO[p.direcao] +
          " LIMIT :tam OFFSET :desloc"     // só constantes do mapa entram no texto
    padrao = "%" + escaparCuringas(p.texto) + "%"  // curinga é dado: escape do próprio LIKE
    return executar(sql, {dono: usuario.id, padrao: padrao, tam: 50, desloc: (p.pagina-1)*50})

// 3. Saída: codificar no ponto de emissão, por contexto
function renderizarLinha(linha):
    return elementoHtml("td", texto=linha.nome)         // API de texto, sem reanálise
         + elementoHtml("a", href=urlComParametro("/c", "id", linha.id))   // codificação de URL por componente

// 4. Arquivo: nunca montar caminho com nome do usuário
function abrirAnexo(idAnexo, usuario):
    meta = repositorio.buscarPorIdEDono(idAnexo, usuario.id)   // id gerado pelo sistema
    if meta ausente: rejeitar(404)                     // mesma resposta para inexistente e de outro dono
    // nomeInterno é gerado pelo sistema; abrir relativo ao descritor da base não deixa janela entre checar e abrir
    return abrirRelativoA(descritorDaBase, meta.nomeInterno, SEM_SEGUIR_LINKS, SEM_SAIR_DA_BASE)
    // sem esse recurso na plataforma: resolver o caminho canônico, checar contenção e abrir; é a forma mais fraca

// 5. Regex: ancorada, curta, sem ambiguidade; falha por tempo é rejeição
function codigoValido(s):
    if comprimento(s) > 32: return false
    return correspondeTotal(s, "[A-Z0-9]{4}-[A-Z0-9]{4}", tempoLimiteMs=50) == true
```

## Referências

**Livros**

- Dan Bergh Johnsson, Daniel Deogun, Daniel Sawano, *Secure by Design*, caps. 4 (validação) e 5 (primitivos de domínio) — https://www.manning.com/books/secure-by-design — embasa: validar na fronteira e construir tipos de domínio que só existem se válidos; páginas abertas não trouxeram sumário, a numeração de capítulos vem de resultado de busca da editora e de slides dos autores (não aberto: citado por conhecimento consolidado, confirmado pelas regras 6 e 33 das fontes abertas abaixo).
- Dafydd Stuttard, Marcus Pinto, *The Web Application Hacker's Handbook*, caps. 9 e 10 (ataque a armazenamentos de dados e a componentes de back-end) e cap. 2 (tratamento de entrada) — (não aberto: citado por conhecimento consolidado; a página da editora retornou acesso negado) — embasa: taxonomia de injeção, bypass de filtros por codificação e injeção de segunda ordem, confirmados pelas fontes abertas de OWASP e PortSwigger.

**Artigos/papers**

- Sassaman, Patterson, Bratus, Locasto, Shubina, *Security Applications of Formal Language Theory* (relatório técnico) — https://sergey.cs.dartmouth.edu/langsec/papers/langsec-tr.pdf — embasa: reconhecedor de linguagem de entrada, diferencial de árvores de análise, equivalência indecidível de parsers, mínimo de poder computacional exposto.
- James Kettle, *HTTP/1.1 must die: the desync endgame* — https://portswigger.net/research/http1-must-die — embasa: divergência de interpretação em cadeia de componentes, normalização e rejeição de ambiguidade.

**Blogs**

- PortSwigger Research, *HTTP/1.1 must die: the desync endgame* — https://portswigger.net/research/http1-must-die — embasa: regras 48 e 49.
- PortSwigger Web Security Academy, *SQL injection* — https://portswigger.net/web-security/sql-injection — embasa: segunda ordem, consulta constante, limites da parametrização para identificadores.

**Sites/guias de referência**

- OWASP Cheat Sheet Series, *Input Validation* — https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html — embasa: lista de permissão, canonicalização, limites, regex, validação não é defesa primária.
- OWASP Cheat Sheet Series, *Injection Prevention* — https://cheatsheetseries.owasp.org/cheatsheets/Injection_Prevention_Cheat_Sheet.html — embasa: causa raiz e correção estrutural por interpretador.
- OWASP Cheat Sheet Series, *SQL Injection Prevention* — https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html — embasa: consultas parametrizadas, mapa fixo para identificadores, procedimentos armazenados, privilégio mínimo.
- OWASP Cheat Sheet Series, *Deserialization* — https://cheatsheetseries.owasp.org/cheatsheets/Deserialization_Cheat_Sheet.html — embasa: nunca desserializar objetos nativos não confiáveis, formatos puros, assinatura, lista de tipos, isolamento.
- OWASP Cheat Sheet Series, *XML External Entity Prevention* — https://cheatsheetseries.owasp.org/cheatsheets/XML_External_Entity_Prevention_Cheat_Sheet.html — embasa: desativar DTD e entidades externas, limites de expansão.
- OWASP Cheat Sheet Series, *Cross Site Scripting Prevention* — https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html — embasa: codificação de saída por contexto.
- OWASP Cheat Sheet Series, *OS Command Injection Defense* — https://cheatsheetseries.owasp.org/cheatsheets/OS_Command_Injection_Defense_Cheat_Sheet.html — embasa: evitar shell, argumentos separados, injeção de argumento.
- OWASP Cheat Sheet Series, *Server Side Template Injection Prevention* — https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Template_Injection_Prevention_Cheat_Sheet.html — embasa: templates fixos, motor sem lógica, sandbox com limites de recursos.
- OWASP Cheat Sheet Series, *LDAP Injection Prevention* — https://cheatsheetseries.owasp.org/cheatsheets/LDAP_Injection_Prevention_Cheat_Sheet.html — embasa: escape distinto para nome distinto e filtro de busca.
- OWASP Cheat Sheet Series, *Mass Assignment* — https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html — embasa: objetos de transferência, lista de permissão de campos.
- OWASP Community, *Regular expression Denial of Service (ReDoS)* — https://community.owasp.org/attacks/Regular_expression_Denial_of_Service_-_ReDoS — embasa: mecanismo de retrocesso e padrões de custo exponencial.
- OWASP Community, *Path Traversal* — https://community.owasp.org/attacks/Path_Traversal — embasa: variantes de codificação, bytes nulos, índices em vez de nomes.
- MITRE CWE-20, *Improper Input Validation* — https://cwe.mitre.org/data/definitions/20.html — embasa: lista de permissão, canonicalização única, rejeição, validação no servidor.
- MITRE CWE-502, *Deserialization of Untrusted Data* — https://cwe.mitre.org/data/definitions/502.html — embasa: assinatura, construir novos objetos, lista de tipos insuficiente.
- MITRE CWE-787, *Out-of-bounds Write* — https://cwe.mitre.org/data/definitions/787.html — embasa: escolha de linguagem, verificação de limites como defesa em profundidade.
- Chromium Project, *Memory Safety* — https://www.chromium.org/Home/chromium-security/memory-safety/ — embasa: cerca de 70% das vulnerabilidades graves são de segurança de memória; correção por classe.
- LangSec, *Language-theoretic Security* — http://langsec.org/ (leitura por espelho https://sergey.cs.dartmouth.edu/langsec/) — embasa: entrada como linguagem formal, reconhecedor, parsers ad hoc.
