---
assunto: erros-e-validacao
topico: validacao-de-forma-e-parsing-na-fronteira
resumo: "Como verificar a estrutura da entrada uma única vez na fronteira e convertê-la em tipos confiáveis que carregam a prova de validade, com limites de tamanho e profundidade e modelo de entrada separado do interno."
quando_ler: "ao desenhar o ponto de entrada de requisições, mensagens, arquivos ou configuração; ao decidir entre schema declarativo e validação em código; ao criar tipos de domínio; ao definir limites de payload."
relacionados: [erros-e-validacao/12-fundamentos-de-validacao-e-camadas, erros-e-validacao/14-rigor-tolerancia-e-normalizacao-de-entrada, erros-e-validacao/15-validacao-semantica-e-regras-de-negocio, erros-e-validacao/16-acumulacao-e-relato-de-erros-de-validacao, erros-e-validacao/17-consistencia-de-regras-entre-cliente-servidor-e-armazenamento, erros-e-validacao/18-validacao-de-entradas-que-nao-sao-requisicoes, erros-e-validacao/03-fail-fast-assercoes-e-programacao-defensiva, erros-e-validacao/05-ausencia-de-valor-e-nulos, apis-e-contratos, seguranca-por-design, design-de-codigo]
---
# Validação de forma e parsing na fronteira

## Conceitos

**Fronteira.** Ponto em que dado produzido fora do controle do componente entra nele: requisição, mensagem de fila, arquivo, variável de configuração, resposta de dependência. Do lado de fora chegam bytes ou estruturas genéricas (texto, mapas, listas, números, nulos), nunca os tipos do domínio. Uma conversão é inevitável; a única escolha é onde e como.

**Validação de forma (estrutural, sintática).** Responde: "esta entrada tem o formato que o sistema sabe processar?". Cobre tipo de cada campo, obrigatoriedade, faixas, tamanhos, formato (padrão textual), pertencimento a um conjunto fixo de valores, campos permitidos e limites de coleções. Decide-se olhando apenas a própria entrada, sem consultar estado do sistema. Regras que dependem de estado, de outros registros ou de política de negócio são validação semântica e ficam em [15-validacao-semantica-e-regras-de-negocio](./15-validacao-semantica-e-regras-de-negocio.md). As camadas e a divisão geral de responsabilidades estão em [12-fundamentos-de-validacao-e-camadas](./12-fundamentos-de-validacao-e-camadas.md).

**Validar versus parsear.** Um validador verifica uma propriedade e devolve apenas "ok" ou "erro": a informação descoberta é descartada e o código seguinte continua usando o dado bruto, obrigado a confiar em que alguém verificou. Um parser é uma função parcial que recebe entrada menos estruturada e devolve saída mais estruturada, preservando no tipo o que foi descoberto. Exemplo clássico: em vez de checar "a lista não é vazia" e seguir com a lista comum, converter para um tipo "lista não vazia" cujo primeiro elemento existe por construção. A checagem acontece uma vez, na fronteira, e a prova viaja com o valor. Se alguém remover a checagem, o tipo deixa de bater e o programa não compila (ou, em linguagem sem checagem estática, o construtor deixa de existir e os testes falham de imediato), em vez de a falha surgir como bug silencioso meses depois.

**Tipo confiável.** Tipo cujo valor só pode ser obtido por um construtor que impõe os invariantes (construtor inteligente) e que é imutável depois de criado. A existência de uma instância é a prova de que o valor é válido no contexto atual. O quanto o invariante pode ser codificado depende da linguagem: onde o sistema de tipos não alcança (um inteiro em intervalo), usa-se um tipo opaco com construtor validador, que simula o parser.

**Primitivo de domínio.** Tipo de valor pequeno, imutável, específico do domínio (quantidade de itens, número de quarto, endereço de e-mail, identificador) que impõe seu invariante no construtor e não expõe construção alternativa. É uma forma estrita de objeto de valor: não existe instância inválida. Substitui o uso de inteiro, texto e número decimal genéricos para conceitos com significado. A modelagem de objetos de valor como técnica geral está em [design-de-codigo](../design-de-codigo/); aqui interessa seu papel na fronteira.

**Shotgun parsing.** Antipadrão em que checagens ficam espalhadas pelo código de processamento, intercaladas com ações, na esperança de cobrir todos os casos inválidos. Risco central: processar parte de uma entrada, descobrir um problema adiante e já ter produzido efeitos que não se desfazem. A alternativa são duas fases: primeiro análise completa (onde falhas por entrada inválida acontecem), depois execução sobre tipos confiáveis (com muito menos modos de falha).

**Modelo de entrada e modelo interno.** O modelo de entrada (contrato externo, DTO) descreve o que o mundo externo envia e é tolerante a ausências para poder relatar erros; o modelo interno descreve o que o domínio exige e não admite estados inválidos. A fronteira é a função de conversão entre os dois.

**Limites estruturais como proteção de recursos.** Antes de qualquer interpretação, a entrada precisa caber em orçamentos: tamanho total, profundidade de aninhamento, quantidade de itens e tamanho de textos e números. Sem isso, entrada sintaticamente válida esgota memória, CPU ou pilha. Validar depois do parse não protege contra o custo que o próprio parse já causou.

## Regras

1. **DEVE** converter a entrada bruta em tipos do modelo interno na fronteira e passar adiante apenas o resultado da conversão. Porque: validar e continuar com o dado bruto obriga cada consumidor a confiar ou a revalidar.
2. **DEVE** concluir a análise completa da entrada antes de produzir qualquer efeito (escrita, chamada externa, mensagem). Porque: entrada parcialmente processada deixa efeitos que não se desfazem (shotgun parsing).
3. **DEVE** usar allowlist: definir o que é aceito e rejeitar o resto. Porque: denylist de padrões maliciosos é sempre incompleta e rejeita dados legítimos.
4. **DEVE** aplicar limites de tamanho total, profundidade, quantidade de itens, tamanho de texto e magnitude de número antes ou durante o parse, não depois. Porque: o esgotamento de recursos ocorre no próprio parser.
5. **DEVE** declarar explicitamente, para cada campo, tipo, obrigatoriedade, faixa ou tamanho, formato e conjunto de valores permitidos; para cada objeto, se campos desconhecidos são rejeitados; para cada lista, tamanho mínimo e máximo e a regra dos itens. O limite de tamanho de texto declara a unidade (bytes, pontos de código ou grafemas; ver [15](../tempo-dinheiro-e-identificadores/15-unicode-e-codificacao-de-texto.md)). Porque: listar um campo no schema não o torna obrigatório nem proíbe campos extras; o que não é declarado fica aberto.
6. **DEVE** rejeitar a entrada inteira com erro claro quando a forma é inválida, sem seguir com dados parcialmente validados. Porque: continuar com meia validação recria o problema de estado parcial.
7. **DEVE** vincular ao modelo apenas os campos esperados (cópia explícita ou modelo de entrada dedicado), nunca despejar a entrada genérica sobre um objeto interno. Porque: campos inesperados (atribuição em massa) permitem ao cliente definir atributos que nunca deveria controlar.
8. **DEVE** decodificar a entrada conforme o protocolo (codificação de caracteres, escapes) uma única vez antes de validar, validar a forma que será de fato usada e não decodificar de novo depois. Porque: dupla decodificação anula verificações anteriores.
9. **DEVE** rejeitar entradas com codificação de texto malformada. Porque: componentes diferentes interpretam sequências inválidas de maneiras diferentes.
10. **DEVE** impor tamanho máximo ao texto antes de aplicar padrão textual, e exigir que o padrão case o valor inteiro, não apenas um trecho. Porque: casamento parcial aceita lixo ao redor e padrão aplicado a texto enorme é vetor de negação de serviço.
11. **DEVE** validar no servidor (ou no componente que recebe), mesmo que o cliente valide. Porque: validação no cliente é só conforto de interface e é contornável; consistência entre camadas está em [17-consistencia-de-regras-entre-cliente-servidor-e-armazenamento](./17-consistencia-de-regras-entre-cliente-servidor-e-armazenamento.md).
12. **DEVE** tratar como fronteira todo ponto que recebe dado de fora do componente: APIs internas, filas, arquivos de parceiros, dados lidos do armazenamento, configuração. Porque: estar na rede interna não garante que o valor cumpre as regras do receptor; detalhes em [18-validacao-de-entradas-que-nao-sao-requisicoes](./18-validacao-de-entradas-que-nao-sao-requisicoes.md).
13. **DEVE** criar tipos confiáveis apenas por construtor inteligente, com o construtor bruto privado ou o tipo opaco, e instâncias imutáveis. Porque: se qualquer código pode fabricar o tipo sem validar, a prova não vale nada.
14. **DEVERIA** usar primitivos de domínio para conceitos com invariante próprio (quantidades, identificadores, endereços, códigos, valores monetários) em vez de texto e números genéricos nas assinaturas. Porque: o compilador impede trocar argumentos do mesmo tipo bruto e a assinatura documenta o contrato.
15. **DEVERIA** fazer o construtor devolver resultado explícito (valor ou erro com motivo), e não lançar exceção, quando a falha é esperada em entrada externa. Porque: entrada inválida é fluxo normal, não situação excepcional; ver [04-mecanismos-de-sinalizacao-de-erros](./04-mecanismos-de-sinalizacao-de-erros.md).
16. **DEVERIA** concentrar a conversão entrada-para-interno em um único ponto por canal (um adaptador por tipo de entrada), próximo à borda. Porque: espalhar a conversão por controladores e serviços reintroduz validação dispersa.
17. **DEVERIA** modelar combinações válidas de campos como tipos soma (uma das alternativas), em vez de vários campos opcionais cuja combinação é verificada à mão. Porque: tornar estados ilegais irrepresentáveis elimina a classe de bugs de combinações impossíveis.
18. **DEVERIA** gerar o schema de validação e o modelo de entrada da mesma fonte de contrato (ver [apis-e-contratos](../apis-e-contratos/)). Porque: dois artefatos escritos à mão divergem.
19. **DEVERIA** testar cada regra com valores válidos, inválidos e quase válidos (limites exatos). Porque: erros de formato e de limite são sempre de borda.
20. **EVITAR** funções cujo único retorno é "nada" e cujo propósito é lançar erro se algo estiver errado (`validarX(x)` seguido de uso de `x` bruto). Porque: descartam a informação descoberta; prefira `parseX(x)` que devolve o tipo refinado.
21. **EVITAR** repetir checagens já provadas pelo tipo (por exemplo, testar "não nulo" ou "faixa" de novo no interior). Porque: ruído, custo e, pior, código que mascara quando a fronteira regride.
22. **EVITAR** usar validação de forma como defesa contra injeção ou como substituto de codificação de saída e de autorização. Porque: um valor bem formado pode ser perigoso no destino e um identificador válido não significa acesso permitido; ver [seguranca-por-design](../seguranca-por-design/).
23. **EVITAR** expressões regulares com quantificadores aninhados ou ambíguos em campos de entrada, e preferir motor de tempo linear (sem retrocesso) para padrão aplicado a entrada externa. Onde não houver, limitar o tamanho antes do casamento, usar tempo limite e tratar o estouro como falha de validação (ver [validação como defesa](../seguranca-por-design/04-validacao-como-defesa-e-injecao.md)). Porque: backtracking excessivo com entrada quase válida causa negação de serviço, e evitar padrão perigoso só por revisão falha.
24. **EVITAR** colocar na validação de forma regras que consultam estado (unicidade, existência, saldo, permissão). Porque: dependem de leitura, são sujeitas a corrida e pertencem à camada semântica.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A entrada tem estrutura regular, muitos campos e várias fontes de entrada | Schema declarativo aplicado por validador genérico, gerado a partir do contrato | Validação em código com construtores de tipo |
| A regra é um invariante do domínio com significado próprio (faixa, formato, combinação) | Primitivo de domínio com construtor inteligente | Schema com faixa/padrão simples, mapeado depois para tipo |
| O invariante não cabe em schema (dependência entre campos, cálculo, formato complexo) | Construtor inteligente em código, chamado pelo adaptador de fronteira | Manter só no schema, se o schema já expressa |
| O schema declara formato (e-mail, data) | Verificar se o validador trata formato como asserção ou só como anotação; tratar a checagem real no construtor do tipo | Não confiar em formato como garantia |
| Há mais de um canal de entrada (API, fila, arquivo) | Um adaptador por canal, todos produzindo os mesmos tipos internos | Um único canal: um adaptador |
| Campo opcional que depende de outro, ou "um dos dois" | Tipo soma com as alternativas válidas | Campos opcionais, apenas se a regra for trivial e isolada |
| A criação do tipo falha por entrada externa | Retornar resultado com motivo; acumular falhas de vários campos (ver [16-acumulacao-e-relato-de-erros-de-validacao](./16-acumulacao-e-relato-de-erros-de-validacao.md)) | Exceção, apenas para violação de invariante por defeito do programa (ver [03-fail-fast-assercoes-e-programacao-defensiva](./03-fail-fast-assercoes-e-programacao-defensiva.md)) |
| O mesmo tipo atende entrada, domínio e persistência com rótulos e opcionalidade diferentes | Separar modelo de entrada, modelo interno e modelo de saída | Manter um só modelo apenas em sistemas minúsculos, sem regras de domínio, e aceitando a dívida |
| Entrada com tamanho potencialmente grande ou aninhada | Limite de corpo no transporte, limites do parser (profundidade, tamanho de número) e limites no schema (itens, comprimento) | Nunca deixar sem limite |
| Tipos confiáveis são caros em objetos de altíssimo volume | Validar no lote na borda e manter representação compacta (coluna de dados) com o invariante garantido pelo produtor | Primitivo de domínio por elemento |
| A linguagem não tem tipos opacos/construtor privado | Convenção forte (fábrica única, construtor não público, revisão e teste arquitetural) | Tipo opaco do próprio compilador |
| Entrada vem de fonte confiável e versionada que você controla (artefato interno gerado) | Ainda parsear na borda do componente, com regras mais enxutas e falha ruidosa | Pular a validação: só para dados produzidos no mesmo processo |

> Nota (posição minoritária): parte da literatura de segurança lança exceção no construtor de primitivo de domínio quando o valor é inválido (falha rápida), e uma corrente da programação funcional rejeita exceção e exige retorno de resultado. Adote o resultado explícito para entrada externa, onde a invalidez é esperada, e a exceção/asserção apenas para violação de invariante por código interno.

> Nota (posição minoritária): validação em código escrita à mão é defendida quando o conjunto de regras é pequeno e a equipe quer evitar uma camada de schema; o custo é a divergência entre documentação, cliente e servidor. A posição dominante para APIs e mensagens com vários campos é schema declarativo gerado do contrato, com construtores nos invariantes que o schema não expressa.

## Checklist

**Ao planejar**

- [ ] Listar cada fronteira de entrada (requisição, fila, arquivo, configuração, resposta de dependência, dado lido do armazenamento).
- [ ] Definir para cada fronteira o modelo de entrada e o modelo interno e quem faz a conversão.
- [ ] Definir o orçamento de recursos por entrada: tamanho total, profundidade, itens por lista, comprimento de textos, magnitude de números.
- [ ] Escolher os primitivos de domínio e seus invariantes; decidir onde cada regra mora (schema, construtor, camada semântica).
- [ ] Decidir se campos desconhecidos são rejeitados ou ignorados e registrar a decisão (ver [14-rigor-tolerancia-e-normalizacao-de-entrada](./14-rigor-tolerancia-e-normalizacao-de-entrada.md)).
- [ ] Definir como erros de forma serão devolvidos: localização do campo, código estável, acumulação.
- [ ] Definir a política de ausência: campo ausente, nulo e vazio têm significados distintos (ver [05-ausencia-de-valor-e-nulos](./05-ausencia-de-valor-e-nulos.md)).

**Ao revisar**

- [ ] Existe uma função de conversão única por canal, e o interior só recebe tipos confiáveis.
- [ ] Nenhum efeito acontece antes de a análise completa terminar.
- [ ] O construtor bruto dos tipos confiáveis não é acessível fora do módulo; tipos são imutáveis.
- [ ] O schema declara obrigatoriedade, tipo, faixa, tamanho, enumeração e campos extras; listas têm máximo.
- [ ] Há limite de corpo e de profundidade configurado no parser, e limite de texto antes de qualquer padrão textual.
- [ ] Padrões textuais casam o valor inteiro e não têm quantificadores aninhados.
- [ ] Nenhum modelo de entrada é persistido ou reutilizado como entidade interna; nenhum despejo cego de campos.
- [ ] Decodificação ocorre uma vez.
- [ ] Testes cobrem valores válidos, inválidos e nos limites exatos, entrada gigante e aninhamento profundo.
- [ ] Nenhuma checagem de estado (existência, unicidade) foi colocada na camada de forma.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| `validar(x)` retorna nada/booleano e o código segue usando `x` bruto | Trocar por `parse(x)` que devolve o tipo refinado e usá-lo dali em diante |
| Mesma checagem de nulo, faixa ou formato repetida em várias camadas internas | Provar uma vez na borda via tipo; remover checagens internas |
| Funções internas recebem mapas, textos e números genéricos para conceitos de domínio (obsessão por primitivos) | Introduzir primitivos de domínio e usá-los nas assinaturas |
| Parâmetros do mesmo tipo bruto trocados por engano sem erro de compilação | Tipos distintos por conceito |
| Efeito colateral executado e só depois descoberta uma entrada inválida (shotgun parsing) | Duas fases: parse completo, depois execução |
| O mesmo objeto serve de corpo de requisição, entidade de domínio e linha de tabela | Separar modelos de entrada, interno e persistência, com conversões explícitas |
| Despejo dos campos recebidos sobre uma entidade (atribuição em massa) | Mapeamento explícito campo a campo para campos permitidos |
| Schema lista as propriedades mas nenhuma é obrigatória e propriedades extras passam | Declarar obrigatoriedade e política de campos extras |
| Schema com formato "e-mail" aceito por qualquer texto com "@" | Validar formato no construtor do tipo; não tratar anotação como garantia |
| Corpo lido inteiro em memória e só depois verificado o tamanho | Limite no transporte e no parser, antes do buffer |
| Parser aceita aninhamento ilimitado ou números gigantes | Configurar profundidade máxima e magnitude máxima |
| Padrão textual aplicado a texto sem limite, com grupos repetidos aninhados | Limitar comprimento antes, simplificar padrão, tempo limite tratado como rejeição |
| Padrão sem âncora aceita lixo ao redor do valor válido | Casar o valor inteiro |
| Construtor do tipo confiável público e sem validação (basta "construir" para ter a prova) | Construtor inteligente único, tipo opaco, imutabilidade |
| Lista de campos opcionais com regra "pelo menos um" verificada à mão | Tipo soma com as combinações válidas |
| Lógica de unicidade ou existência dentro do validador de forma | Mover para camada semântica ou restrição do armazenamento |
| Validação só no cliente | Repetir no servidor; cliente só para feedback |
| Entrada interna "confiável" (fila, outro serviço) sem parse | Tratar como fronteira; parsear |
| Sanitizar silenciosamente (cortar, remover caracteres) para "fazer caber" sem registrar | Rejeitar com erro claro; normalização só com política explícita (ver [14-rigor-tolerancia-e-normalizacao-de-entrada](./14-rigor-tolerancia-e-normalizacao-de-entrada.md)) |

## Exemplo agnóstico

Cenário: criar pedido com itens. Modelo de entrada tolerante, modelo interno estrito, uma função de fronteira que converte tudo ou devolve todos os erros de forma.

```text
// ---------- Limites estruturais (aplicados antes de interpretar) ----------
LIMITE_CORPO_BYTES        = 64 KiB
LIMITE_PROFUNDIDADE       = 8
LIMITE_ITENS_POR_PEDIDO   = 100
LIMITE_TEXTO_OBSERVACAO   = 500 pontos de código

// ---------- Modelo de entrada (contrato externo; campos podem faltar) ----------
tipo PedidoEntrada {
  clienteId: texto?        // ausente, nulo e vazio são casos distintos, decididos aqui
  itens:     lista<ItemEntrada>?
  observacao: texto?
}
tipo ItemEntrada { sku: texto?, quantidade: inteiro? }

// ---------- Primitivos de domínio (construtor inteligente, imutáveis) ----------
tipo Quantidade  // só existe se 1 <= valor <= 99
  criar(n: inteiro) -> Resultado<Quantidade, ErroForma>
    se n < 1 ou n > 99: erro("fora_da_faixa", limites = [1, 99])
    senão: ok(Quantidade(n))      // construtor bruto é privado

tipo Sku
  criar(t: texto) -> Resultado<Sku, ErroForma>
    se bytes(t) > 32:                  erro("longo_demais", max = 32)   // limite ANTES do padrão
    se não casa_inteiro(t, "[A-Z0-9-]+"): erro("formato_invalido")      // allowlist, valor inteiro
    senão: ok(Sku(t))

// ---------- Modelo interno (não admite estado inválido) ----------
tipo Pedido { clienteId: ClienteId, itens: ListaNaoVazia<Item>, observacao: Opcional<Observacao> }
tipo Item   { sku: Sku, quantidade: Quantidade }

// ---------- Fronteira: única função de conversão do canal ----------
função tratarRequisicao(req) -> RespostaHttp:
  bytes = lerCorpo(req, max = LIMITE_CORPO_BYTES)   // para de ler ao passar do limite; não confia no tamanho declarado
  se estourou o limite:                        retornar rejeitar(413, "corpo_grande_demais")
  dado = decodificarUmaVez(bytes, profundidade_max = LIMITE_PROFUNDIDADE)
  se dado é erro:                              retornar rejeitar(400, dado.erro)

  entrada = ligarSomenteCamposDeclarados(dado, PedidoEntrada)   // sem atribuição em massa
  se entrada tem campos desconhecidos:         retornar rejeitar(400, "campo_desconhecido")

  resultado = paraPedido(entrada)               // acumula erros por campo, não para no primeiro
  se resultado é erros:                         retornar rejeitar(422, resultado.erros)

  // A partir daqui, o interior só vê Pedido; nenhuma checagem de forma se repete.
  retornar executarCasoDeUso(resultado.pedido)  // só agora há efeitos

função paraPedido(e: PedidoEntrada) -> Resultado<Pedido, Lista<ErroCampo>>:
  erros = []
  cliente = ClienteId.criar(e.clienteId)       acumula em erros com caminho "clienteId"
  itens = []
  se e.itens é ausente, nulo, vazia ou tem mais de LIMITE_ITENS_POR_PEDIDO:
      erros += erro("itens", "tamanho_invalido", min = 1, max = LIMITE_ITENS_POR_PEDIDO)
  senão:                                       // só percorre lista presente e dentro do limite
      para cada (i, it) em e.itens:
          sku = Sku.criar(it.sku)               acumula em erros com caminho "itens[i].sku"
          qtd = Quantidade.criar(it.quantidade) acumula em erros com caminho "itens[i].quantidade"
          se sku e qtd são válidos: itens += Item(sku, qtd)
  observacao = Observacao.criarOpcional(e.observacao, max = LIMITE_TEXTO_OBSERVACAO)
                                               acumula em erros com caminho "observacao"; ausente é válido
  se erros não vazio: retornar erros
  retornar ok(Pedido(cliente, ListaNaoVazia(itens), observacao))

// Regras que consultam estado ficam FORA daqui: cliente existe? sku existe? estoque?
// Isso é validação semântica, na camada de aplicação/domínio, sobre tipos já confiáveis.
```

Pontos a observar: a função de fronteira é a única que lê bytes; os limites vêm primeiro; a ligação aceita só campos declarados; os erros são acumulados com caminho do campo; os efeitos começam depois do parse completo; o interior recebe `Pedido`, `Sku` e `Quantidade`, nunca texto e inteiro soltos; a existência de cliente e sku é consulta de estado e pertence à camada semântica.

## Referências

**Livros**

- Dan Bergh Johnsson, Daniel Deogun e Daniel Sawano, *Secure by Design*, cap. 5 (Domain primitives) — https://livebook.manning.com/book/secure-by-design/chapter-5 — embasa: papel dos primitivos de domínio, subseções sobre invariantes, "fronteiras de contexto" e endurecimento de API (só o sumário do capítulo foi aberto; o corpo foi confirmado pelos slides dos autores abaixo).
- Dan Bergh Johnsson, Daniel Deogun e Daniel Sawano, *Secure by Design*, cap. 5 — https://www.slideshare.net/slideshow/domain-primitives-in-action-datatjej-2018/88099531 — embasa: material dos próprios autores; definição de primitivo de domínio (existência prova validade), validação no construtor, "draw the line" (conversão na fronteira), exemplos de quantidade e número de quarto, endurecimento de API com tipos específicos, ressalvas de desempenho e número de classes.
- Scott Wlaschin, *Domain Modeling Made Functional* — (não aberto: citado por conhecimento consolidado), caps. sobre modelagem com tipos e fronteiras de validação — embasa: tipos restritos criados por construtor inteligente com resultado explícito e modelo de entrada separado do modelo de domínio; confirmado pelos posts do mesmo autor abaixo.

**Artigos/papers**

- (nenhum artigo acadêmico foi aberto para este tópico; o mínimo de tipos de fonte é atendido por livro, blogs e sites.)

**Blogs**

- Alexis King, *Parse, don't validate* — https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/ — embasa: parser preserva informação no tipo, validador a descarta; fronteira; shotgun parsing; funções totais; estados ilegais irrepresentáveis; tipo opaco com construtor inteligente quando o invariante não cabe no tipo; limites e custo do refinamento; quando não valer a pena.
- Scott Wlaschin, *Designing with types: single case union types* — https://fsharpforfunandprofit.com/posts/designing-with-types-single-case-dus/ — embasa: tipos de caso único para conceitos de domínio, construtor que valida (resultado versus exceção), tornar o construtor bruto inacessível, quando embrulhar e desembrulhar nas fronteiras de serviço.
- Scott Wlaschin, *Designing with types: making illegal states unrepresentable* — https://fsharpforfunandprofit.com/posts/designing-with-types-making-illegal-states-unrepresentable/ — embasa: princípio atribuído a Yaron Minsky, tipo soma no lugar de campos opcionais, regra de negócio expressa no tipo.

**Sites/guias de referência**

- OWASP, *Input Validation Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html — embasa: allowlist, sintaxe versus semântica, regras por tipo de dado, limites de tamanho e do parser antes do parse, validação no servidor e em todas as fronteiras de confiança, schema com obrigatoriedade e campos extras, atribuição em massa, regex (casamento inteiro, limite prévio, ReDoS), decodificação única.
- JSON Schema, *Understanding JSON Schema — type* — https://json-schema.org/understanding-json-schema/reference/type — embasa: vocabulário de validação estrutural (tipo, obrigatoriedade, faixas, tamanhos, padrão, campos adicionais, limite de itens) e limites do schema: formato é por padrão só anotação, validadores validam subconjunto de formatos, formatos desconhecidos são ignorados, data não existe como tipo.
