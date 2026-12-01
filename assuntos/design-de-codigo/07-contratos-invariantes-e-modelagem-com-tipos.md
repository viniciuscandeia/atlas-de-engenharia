---
assunto: "design-de-codigo"
topico: "contratos-invariantes-e-modelagem-com-tipos"
resumo: "Como fazer o próprio código garantir a correção do modelo: contratos (pré, pós, invariantes), objetos sempre válidos, tipos específicos de domínio e estados ilegais irrepresentáveis."
quando_ler: "ao modelar um tipo de domínio novo, ao decidir onde validar um dado, ao revisar código com primitivos soltos, flags booleanas e campos opcionais correlacionados, ou ao escolher entre checar em quem chama e em quem é chamado."
relacionados: [design-de-codigo/01-fundamentos-de-design-de-codigo, design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/06-principios-solid, design-de-codigo/08-paradigma-funcional-e-imutabilidade, design-de-codigo/12-entidades-e-objetos-de-valor, design-de-codigo/13-agregados, design-de-codigo/16-servicos-de-aplicacao-e-objetos-de-transferencia, design-de-codigo/21-design-de-interfaces-de-modulos-e-bibliotecas, design-de-codigo/22-code-smells, design-de-codigo/26-calibragem-do-design-ao-contexto, erros-e-validacao, concorrencia-e-estado, testes-e-qualidade, banco-de-dados/04-chaves-e-integridade-referencial]
---
# Contratos, invariantes e modelagem com tipos

## Conceitos

**Ideia central.** Um modelo é correto quando só consegue representar situações que o domínio permite. Há duas famílias de técnica para obter isso no código: (a) **contratos**, que declaram o que cada operação exige, garante e preserva e são verificados em execução ou por análise; (b) **tipos**, que fazem o compilador (ou o construtor do objeto) recusar o que é inválido antes de qualquer lógica rodar. A segunda é preferível sempre que for expressável, porque falha mais cedo, não depende de execução e não pode ser desligada. A primeira cobre o que os tipos não alcançam.

**Design por contrato.** Cada operação tem um contrato entre quem chama (cliente) e quem implementa (fornecedor):

- **Pré-condição**: o que deve ser verdade antes da chamada. É obrigação do cliente e benefício do fornecedor. Se for falsa, o corpo da operação não deve executar e a falha é culpa do cliente.
- **Pós-condição**: o que o fornecedor garante ao terminar, desde que a pré-condição tenha valido. Se for falsa, a culpa é do fornecedor.
- **Invariante de classe**: propriedade do estado interno que vale sempre que um cliente puder observar o objeto: depois da construção e antes e depois de cada operação pública. Dentro de uma operação ela pode ficar temporariamente violada, desde que seja restabelecida antes de devolver o controle.
- Formalmente, um contrato equivale a uma tripla de Hoare: se a pré-condição vale antes e a operação termina, a pós-condição vale depois. Se a invariante e a pré-condição valem na entrada, a invariante e a pós-condição valem na saída.
- **Subcontrato (herança e substituição)**: uma implementação substituta pode **enfraquecer** a pré-condição (aceitar mais) e **fortalecer** a pós-condição e a invariante (prometer mais), nunca o inverso. É o conteúdo comportamental do princípio de substituição (ver [SOLID](./06-principios-solid/INDICE.md)).

**Tolerante × exigente.** Uma operação *exigente* tem pré-condição forte e corpo simples. Uma *tolerante* tem pré-condição fraca (por exemplo, aceita qualquer entrada) e trata os casos ruins no corpo, o que muda o contrato: a pós-condição passa a descrever também o resultado do caso ruim. As duas são legítimas; o erro é ficar no meio, com pré-condição documentada como forte e corpo que revalida "por precaução".

**Princípio da não redundância.** O corpo de uma operação não testa a própria pré-condição como `if` defensivo: a pré-condição já é o teste, e o cliente responde por ela. Duplicar a checagem aumenta código, caminhos e fontes de erro, e esconde de quem lê qual lado é responsável. (Ver Nota minoritária em Decisões.)

**Objeto sempre válido.** Todo objeto, desde o fim do construtor até o descarte, satisfaz sua invariante. Consequências de projeto: não existe construtor que deixe o objeto "incompleto para ser preenchido depois"; não há método de alteração que viole a invariante nem que a deixe quebrada entre duas chamadas; o estado interno mutável não vaza (coleções e objetos internos são copiados ou expostos só como leitura). Quem recebe o objeto não precisa revalidá-lo.

**Estados ilegais irrepresentáveis.** Em vez de aceitar qualquer combinação de campos e proibi-la por validação, escolhe-se uma estrutura de dados em que a combinação inválida não pode ser escrita. Vocabulário mínimo:

- **Tipo produto** (registro, tupla): "A **e** B". O número de estados é o produto dos estados dos campos. Dois campos opcionais independentes dão quatro combinações; se o domínio só admite três, o tipo mente.
- **Tipo soma** (união discriminada, variante, hierarquia fechada): "A **ou** B **ou** C", cada alternativa com seus próprios dados. Cada estado carrega só os campos que existem naquele estado.
- Regra de projeto: conte os estados que o tipo admite e compare com os que o domínio admite. A diferença é a superfície de bugs.

**Converter em tipo mais rico em vez de revalidar ("analisar, não validar").** Uma *validação* verifica uma propriedade e devolve nada (ou um booleano): a informação aprendida é descartada, e cada consumidor posterior precisa confiar, revalidar ou tratar um "impossível". Uma *análise* (parse) é uma função parcial que recebe uma entrada menos estruturada e devolve um valor de tipo mais preciso, ou falha: a informação fica no tipo. Duas formas de tornar uma função total: enfraquecer o retorno (devolver "talvez valor", empurrando o tratamento a todos os chamadores, inclusive os que já sabem que o caso ruim não ocorre) ou **fortalecer o argumento** (exigir um tipo que já garante a propriedade, movendo a checagem para uma única fronteira). A segunda é estritamente mais poderosa e o compilador passa a acusar quem remover a checagem.

**Obsessão por primitivos.** Representar conceitos de domínio (dinheiro, e-mail, identificador, quantidade, percentual, CPF, intervalo) com tipos primitivos do runtime (texto, inteiro, decimal, booleano). Efeitos: qualquer valor do primitivo é aceito (`quantidade = -7`); valores de conceitos diferentes são intercambiáveis (identificador de cliente passado onde se espera identificador de pedido, e compila); regras de validação e formatação ficam duplicadas e divergentes; operações sem sentido são permitidas (somar identificadores, somar reais com dólares). O remédio é um **tipo específico de domínio**: pequeno, imutável, com construção controlada e com o comportamento que antes ficava espalhado nos chamadores. Como bloco tático do DDD, o objeto de valor é tratado em [12](./12-entidades-e-objetos-de-valor.md); aqui interessa o papel dele como mecanismo de garantia.

**Tipos opacos e identificadores tipados.** Um tipo é *opaco* quando quem o usa não conhece nem pode construir sua representação interna: só o módulo que o define cria valores, e só por operações que preservam a invariante. Um *identificador tipado* é um tipo opaco por entidade (`IdCliente`, `IdPedido`) que envolve o mesmo primitivo de armazenamento mas é incompatível com os demais. Isso elimina a troca silenciosa de argumentos do mesmo tipo primitivo. O mesmo vale para unidades de medida e moedas.

**Construtor inteligente (smart constructor).** Função de construção única e pública que valida e devolve ou o valor válido ou uma falha explícita, enquanto o construtor "cru" é privado ou inacessível. É o ponto onde a invariante é estabelecida. A falha pode ser expressa como exceção, tipo opcional (perde o motivo), tipo resultado com erro descritivo, ou acumulação de vários erros; a escolha e a taxonomia ficam em [erros e validação](../erros-e-validacao/).

**Nulabilidade explícita.** A ausência de valor é um estado a mais em cada tipo que a admite. Se qualquer referência pode ser nula, todo tipo tem um estado ilegal extra e cada uso é uma pré-condição implícita não verificada. Duas saídas: tipos distintos para "pode faltar" e "nunca falta" verificados pelo compilador, ou um tipo opcional explícito (ausência como valor que deve ser tratado). Dentro do modelo, valor ausente deve ter **significado de domínio nomeado** (variante "sem endereço de entrega"), não ser um `null` ambíguo que pode querer dizer "não informado", "não se aplica" ou "ainda não carregado".

**Programação defensiva × confiança em contratos internos.** Defensiva: cada módulo protege-se de qualquer entrada, mesmo redundante. Por contrato: o módulo declara o que exige e os clientes cumprem. Em uma fronteira de confiança (entrada externa, outro processo, biblioteca pública sem controle dos chamadores) a defesa é obrigatória, e é *análise* de entrada, tratada em [erros e validação](../erros-e-validacao/). Entre componentes que a mesma equipe controla e que passaram pela fronteira, repetir checagens é ruído: gera código morto, testes de caminhos impossíveis e a falsa impressão de que a pré-condição é opcional.

**Linguagens sem tipos algébricos ou de tipagem dinâmica.** As ideias valem, o mecanismo muda:

- Sem tipos soma: hierarquia fechada (classe base selada ou conjunto fixo de subclasses) com uma subclasse por estado, ou um objeto com um discriminador e construtores nomeados que só produzem combinações válidas; e uma checagem de exaustividade por teste ou análise estática.
- Sem encapsulamento forte: convenção de construtor privado, fábrica única e imutabilidade por contrato.
- Tipagem dinâmica: o tipo específico continua existindo como classe de valor com construtor que valida, mas a garantia só é aplicada em tempo de execução, na construção. Nada impede que um valor de tipo errado seja passado adiante; por isso os testes e uma camada de anotações de tipo verificadas por ferramenta (quando disponível) assumem o papel do compilador. Contratos em execução (asserções) são relativamente mais valiosos aqui.
- Em todos os casos, a regra prática é a mesma: **construir a validade uma vez, na fronteira, e carregá-la no tipo**; o que muda é quem fiscaliza.

**Custo.** Cada tipo específico acrescenta definição, conversões nas fronteiras (de e para o formato de armazenamento ou de transporte), possível sobrecarga de alocação e curva de leitura. O benefício cresce com: tempo de vida do código, número de consumidores do conceito, gravidade de usar o valor errado e quantidade de regras associadas. Para um valor usado em um único lugar, sem regra e sem risco de troca, o primitivo é suficiente.

## Regras

1. **DEVE** estabelecer a invariante de um tipo no ponto de construção e mantê-la em toda operação pública. Porque: um objeto que pode estar inválido obriga todo consumidor a revalidar ou a confiar sem garantia.
2. **DEVE** expressar o contrato de cada operação pública relevante (pré-condição, pós-condição, efeitos observáveis, o que acontece em violação) na assinatura, no nome do tipo, em asserção executável ou, no mínimo, no comentário de contrato. Porque: sem contrato não há como dizer de quem é a culpa quando algo falha, nem como substituir uma implementação com segurança.
3. **DEVE** tratar pré-condição violada como **erro do chamador** (falha imediata, barulhenta, com mensagem que cita a condição), e não como situação de negócio a ser recuperada em silêncio. Porque: mascarar erro de programação move o defeito para longe de onde ele nasceu.
4. **DEVE** distinguir erro de programação (contrato violado: falha rápida) de falha esperada do ambiente ou da entrada (dado externo inválido, recurso indisponível: tratada e reportada). Porque: misturar as duas leva a capturar e engolir o que deveria derrubar o fluxo, ou a derrubar o sistema por entrada de usuário comum. Detalhe em [erros e validação](../erros-e-validacao/).
5. **DEVE** fazer a análise da entrada externa uma única vez, na fronteira, produzindo tipos de domínio, e passar daí em diante apenas os tipos já analisados. Porque: validar sem reter a informação obriga a repetir a checagem ou a assumir. A forma e a semântica da validação de fronteira estão em [erros e validação](../erros-e-validacao/).
6. **DEVE** tornar o construtor "cru" inacessível (privado, módulo fechado, tipo opaco) quando existe invariante que ele poderia violar, e expor só a fábrica que valida. Porque: se qualquer chamador pode construir o tipo sem validar, o tipo não garante nada.
7. **DEVERIA** modelar alternativas mutuamente exclusivas como tipo soma (uma variante por estado, com os dados próprios de cada uma), não como um registro com flags e campos opcionais correlacionados. Porque: a combinação inválida deixa de existir e cada ramo só enxerga os campos que existem naquele estado.
8. **DEVERIA** envolver conceitos de domínio que têm regra, unidade ou risco de troca em tipos específicos (valor monetário, quantidade, e-mail, percentual, intervalo, identificadores por entidade). Porque: elimina valores inválidos, trocas silenciosas de argumento e duplicação de regras.
9. **DEVERIA** dar a cada entidade um tipo de identificador próprio, incompatível com os das demais. Porque: assinaturas com dois ou três identificadores do mesmo primitivo são fonte clássica de bug que compila.
10. **DEVERIA** fortalecer o tipo do argumento (exigir lista não vazia, valor positivo, texto não vazio) em vez de enfraquecer o retorno (devolver "talvez") quando a propriedade já é conhecida do chamador. Porque: a checagem fica em um só lugar e a remoção acidental dela quebra a compilação.
11. **DEVERIA** manter objetos de valor e estados do modelo imutáveis; quando mutável for inevitável, a invariante é verificada ao fim de cada operação que muda estado. Porque: invariante em objeto que muda por qualquer lado não é garantia. Ver [paradigma funcional e imutabilidade](./08-paradigma-funcional-e-imutabilidade/INDICE.md).
12. **DEVERIA** impedir o vazamento de estado interno mutável (devolver cópia ou visão somente leitura de coleções; copiar na entrada argumentos mutáveis que serão guardados). Porque: quem guarda referência para o interior alterna o estado e viola a invariante sem passar pela porta de entrada.
13. **DEVERIA** manter asserções de contrato ligadas em desenvolvimento e testes, e decidir conscientemente o que fica ligado em produção (pré-condições de fronteiras públicas tendem a ficar; checagens caras de pós-condição e invariante podem ser desligadas conforme a confiança cresce). Porque: o custo de execução é real, mas a pré-condição é a última defesa contra chamadores com defeito.
14. **DEVERIA** tornar a ausência explícita (tipo que não admite nulo por padrão, tipo opcional, variante nomeada) e proibir nulo em coleções e retornos de operações que "não encontram". Porque: o valor nulo implícito é uma pré-condição não declarada em cada uso.
15. **DEVERIA** respeitar a regra do subcontrato ao especializar ou substituir implementações: nunca exigir mais nem garantir menos que o contrato original. Porque: quem programa contra o contrato base deixa de poder confiar nele.
16. **EVITAR** revalidar nos módulos internos o que o tipo recebido já garante. Porque: é código morto que aparenta cautela, cria caminhos de erro impossíveis de testar e dilui a responsabilidade.
17. **EVITAR** tipos que existem só para carregar um primitivo sem regra, sem unidade e sem risco de troca, em escopo de uma função. Porque: custo de conversão e leitura sem retorno.
18. **EVITAR** uma solução de tipos que exija meia dúzia de parâmetros genéricos ou combinatória de tipos para codificar uma regra que muda toda semana. Porque: o custo de manutenção supera o ganho; use contrato executável e teste.
19. **EVITAR** objetos construídos em duas fases (construtor vazio + preenchimento por setters). Porque: entre as duas fases o objeto existe inválido e visível.
20. **EVITAR** campo booleano de estado ao lado de campos que só fazem sentido em um valor desse booleano. Porque: é um tipo soma disfarçado, com estados ilegais representáveis.
21. **EVITAR** usar a exceção de contrato violado como fluxo normal ("tentar e ver se falha"). Porque: transforma falha de programação em caminho de negócio e impede desligar as checagens.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A regra pode ser expressa em estrutura de dados (conjunto fechado de alternativas, campos obrigatórios por estado) | Modele com tipo soma/produto de modo que a combinação inválida não exista | Use construtor validante + invariante executável |
| A regra depende de valor (faixa, formato, comprimento, relação entre campos) e a linguagem não a expressa no tipo | Tipo opaco com construtor inteligente que valida e devolve valor ou falha explícita | Asserção de contrato na operação e teste |
| O conceito tem regra, unidade ou risco de troca com outro do mesmo primitivo | Tipo de domínio específico | Primitivo é aceitável |
| Há duas ou mais entidades com identificador do mesmo primitivo aparecendo juntas nas assinaturas | Identificador tipado por entidade | Primitivo com nome de parâmetro claro, se for raro e local |
| O chamador já conhece a propriedade (lista não vazia, valor positivo) | Fortaleça o tipo do argumento | Retorne resultado opcional/explícito se o chamador não pode saber |
| A entrada vem de fora da fronteira de confiança | Analise e converta para tipos de domínio na borda; falha esperada é tratada | (nunca confie sem analisar) |
| A entrada vem de código interno já tipado | Confie no contrato; asserção em desenvolvimento, sem `if` defensivo | Se o chamador é de equipe ou módulo fora do seu controle, trate como fronteira |
| A pré-condição é cara de cumprir pelo cliente ou o cliente não consegue saber se vale | Torne a operação tolerante (pré-condição fraca, pós-condição que cobre o caso ruim) | Mantenha exigente; o cliente consulta antes |
| Falha de contrato em produção | Falhe de forma controlada, registre contexto, não tente "corrigir" o estado | Em operação de borda sem estado compartilhado, devolva erro ao chamador externo |
| Linguagem sem tipos soma | Hierarquia fechada com uma subclasse por estado ou fábricas nomeadas + verificação de exaustividade | Discriminador + campos validados no construtor |
| Linguagem dinâmica | Classes de valor com construtor que valida + asserções + testes de contrato | Anotações verificadas por ferramenta de análise quando existirem |
| Há muito código com um mesmo tipo de checagem repetida | Extraia o tipo que carrega a garantia e mova a checagem para o construtor | Se a checagem é de fronteira, mantenha e documente |
| O tipo seria usado em um único ponto, sem regra | Fique com o primitivo | Reavalie quando o segundo uso aparecer |
| A regra é uma máquina de estado com transições e histórico | Transições explícitas ([concorrência e estado](../concorrencia-e-estado/)); tipos soma modelam os estados | Para dois ou três estados sem transição complexa, tipo soma basta |
| A integridade precisa valer mesmo para acessos que não passam pelo código | Reforce também no armazenamento de dados ([chaves e integridade](../banco-de-dados/04-chaves-e-integridade-referencial.md)) | O tipo protege só o que passa pelo código |

> Nota (posição minoritária): a escola da programação defensiva e muitas equipes de bibliotecas públicas recomendam checar tudo em toda função "por segurança", aceitando redundância. A posição dominante em design por contrato e em modelagem com tipos é: defender as fronteiras de confiança e confiar nos contratos dentro delas, porque a checagem repetida difunde responsabilidade e ruído. O compromisso razoável em sistemas críticos: manter checagens leves de pré-condição ligadas em produção, sem duplicar a lógica de validação.

> Nota (posição minoritária): parte da comunidade de tipagem estática avançada defende codificar o máximo de regras no sistema de tipos (tipos dependentes, tipos fantasmas, estados de máquina em tipos). A posição dominante em engenharia de sistemas é parar onde o custo de leitura e manutenção ultrapassa o ganho, e usar tipos opacos com construtores inteligentes como ponto de equilíbrio.

> Nota (posição minoritária): defensores de tipagem dinâmica afirmam que testes substituem as garantias de tipos. Na prática, testes cobrem o que foi exercitado; tipos cobrem todos os caminhos. Em linguagens dinâmicas, a disciplina de construtor validante e de contratos em execução reduz a diferença, mas não a elimina.

## Checklist

**Ao planejar**

- [ ] Listei as invariantes do conceito em linguagem de domínio (o que nunca pode ser verdade ou deixar de ser) antes de escolher a estrutura de dados.
- [ ] Contei os estados que o tipo admite e comparei com os que o domínio admite; os excedentes viraram tipo soma, construtor validante ou contrato.
- [ ] Identifiquei os conceitos com regra, unidade ou risco de troca e decidi quais viram tipo específico (e quais ficam primitivos, com justificativa).
- [ ] Defini a fronteira em que a entrada externa vira tipo de domínio, e o que cruza para dentro já está tipado.
- [ ] Para cada operação pública relevante, escrevi pré-condição, pós-condição e efeito sobre a invariante.
- [ ] Decidi, por operação, se ela é exigente ou tolerante e documentei no contrato.
- [ ] Decidi como a ausência é representada (variante nomeada, tipo opcional) e onde o nulo é proibido.
- [ ] Decidi o que acontece em violação de contrato (falha imediata) e distingui das falhas esperadas.
- [ ] Defini quais asserções ficam ligadas em produção.
- [ ] Verifiquei o que a linguagem alvo permite (tipos soma, tipos opacos, construtor privado) e escolhi o mecanismo equivalente.

**Ao revisar**

- [ ] Todo construtor público deixa o objeto válido; não há construção em duas fases nem setter que quebre a invariante.
- [ ] Estado interno mutável não vaza (coleções devolvidas como cópia ou leitura; argumentos mutáveis copiados na entrada).
- [ ] Nenhum registro tem flag + campos opcionais que só valem em certos valores da flag.
- [ ] Nenhuma assinatura tem dois ou mais parâmetros do mesmo primitivo representando conceitos diferentes.
- [ ] A validação não é repetida em camadas internas; o tipo recebido já é a prova.
- [ ] Funções que devolvem "talvez" não estão sendo usadas por chamadores que já sabem que o valor existe (candidatas a fortalecer o argumento).
- [ ] Nenhum `null`/ausente sem significado nomeado; ausência aparece no tipo.
- [ ] Mensagens de violação de contrato citam a condição e o valor, sem vazar dados sensíveis.
- [ ] Especializações não exigem mais nem prometem menos que o contrato base.
- [ ] Tipos específicos introduzidos têm ao menos uma regra, unidade ou risco de troca que os justifique.
- [ ] Há teste que tenta construir valores inválidos e prova a recusa, e teste de que as operações preservam a invariante.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Parâmetros `(texto, texto, texto)` ou `(inteiro, inteiro)` com ordem fácil de trocar | Tipos específicos ou objeto de parâmetros nomeado |
| Regra de formato (e-mail, documento) repetida em vários módulos, com versões diferentes | Tipo de domínio com construtor inteligente único |
| Registro com `status` + `dataCancelamento` + `motivo` opcionais | Tipo soma: uma variante por status, com os dados próprios |
| `if (x == null) return;` repetido em toda função interna | Tipo que não admite ausência; tratar a ausência uma vez, na fronteira |
| Função `validar(x)` que não devolve nada e é seguida por uso de `x` como se fosse válido | Trocar por `analisar(x)` que devolve tipo mais rico |
| Setters públicos em objeto de domínio | Operações com nome de negócio que preservam a invariante; imutabilidade quando possível |
| Construtor vazio + `inicializar()` | Construtor completo ou fábrica que recebe tudo |
| Exceção genérica capturada e ignorada ao redor de chamada que viola pré-condição | Corrigir o chamador; deixar a falha subir |
| Mesma validação repetida na camada de apresentação, serviço e repositório "por garantia" | Validar uma vez na borda; as camadas internas recebem tipos |
| Checagem defensiva interna com mensagem "não deveria acontecer" | Contrato (asserção) ou tipo que torne o caso irrepresentável |
| Identificador de entidade como texto/inteiro nu, trocado entre entidades | Identificador tipado por entidade |
| Tipo "pacote de dados" com todos os campos opcionais, "preenchidos conforme o caso" | Variantes por caso; ou tipos separados por uso |
| Asserção com efeito colateral ou que muda o comportamento quando desligada | Asserção só observa; efeitos fora dela |
| Conjunto de tipos tão elaborado que ninguém consegue ler as assinaturas | Recuar para tipo opaco + contrato executável |
| Substituição que lança erro onde a base aceitava (pré-condição fortalecida) | Revisar a hierarquia; composição em vez de herança, ver [SOLID](./06-principios-solid/INDICE.md) |
| Teste que valida só o caminho feliz e nunca tenta construir valor inválido | Testes de construção inválida e de invariante (técnicas de propriedade em [testes e qualidade](../testes-e-qualidade/)) |

## Exemplo agnóstico

Problema: um contato deve ter e-mail ou endereço postal (ou ambos), nunca nenhum. Um pedido nasce rascunho, é confirmado (com data de confirmação e total) e pode ser cancelado (com motivo). Quantidades são inteiros positivos.

Versão ruim (estados ilegais representáveis, primitivos soltos):

```
registro Contato
    nome: texto
    email: texto?            // pode ser nulo
    enderecoPostal: texto?   // pode ser nulo -> "nenhum dos dois" é representável

registro Pedido
    id: inteiro
    clienteId: inteiro       // troca-se facilmente com id
    status: texto            // "rascunho" | "confirmado" | "cancelado"
    confirmadoEm: data?      // só faz sentido se status = confirmado
    motivoCancelamento: texto?
    quantidade: inteiro      // aceita 0 e negativos
```

Versão modelada (invariantes no tipo, construção controlada):

```
// Tipos opacos com construtor inteligente: o único jeito de obter um valor é passar pela validação.
tipo opaco Email
    fabricar(texto) -> Email | ErroDeFormato

tipo opaco Quantidade        // inteiro estritamente positivo
    fabricar(inteiro) -> Quantidade | ErroForaDaFaixa

tipo opaco IdPedido          // incompatível com IdCliente, ainda que o armazenamento seja o mesmo primitivo
tipo opaco IdCliente

// Tipo soma: as três combinações válidas, nenhuma a mais.
uniao InfoContato
    | SoEmail(Email)
    | SoPostal(EnderecoPostal)
    | EmailEPostal(Email, EnderecoPostal)

registro Contato
    nome: NomeNaoVazio
    info: InfoContato

// Cada estado do pedido carrega apenas os dados que existem nele.
uniao Pedido
    | Rascunho(id: IdPedido, cliente: IdCliente, itens: ListaNaoVazia<Item>)
    | Confirmado(id: IdPedido, cliente: IdCliente, itens: ListaNaoVazia<Item>, confirmadoEm: Data, total: Dinheiro)
    | Cancelado(id: IdPedido, cliente: IdCliente, motivo: MotivoCancelamento)

// Transições são funções entre estados; só o estado de partida certo é aceito.
funcao confirmar(p: Pedido.Rascunho, agora: Data) -> Pedido.Confirmado
    // pré-condição expressa no tipo do argumento: só rascunho pode ser confirmado
    // pós-condição: resultado.total == soma dos itens; resultado.confirmadoEm == agora

// Operação exigente: a pré-condição é do cliente; o corpo NÃO revalida.
funcao somarQuantidades(a: Quantidade, b: Quantidade) -> Quantidade
    // a e b já são positivos por construção; a soma também é positiva

// Operação com contrato executável quando o tipo não alcança a regra
funcao aplicarDesconto(total: Dinheiro, desconto: Percentual) -> Dinheiro
    exige  total.moeda == desconto.moedaDeReferencia      // pré-condição (culpa do chamador)
    garante resultado <= total e resultado >= 0           // pós-condição (culpa de quem implementa)
```

Borda do sistema: analisar uma vez, depois só trafegar tipos.

```
funcao tratarRequisicao(corpo: texto) -> RespostaHttp
    dados = decodificar(corpo)                              // forma
    se dados falha -> responder 400 com erros

    resultado = analisarContato(dados)                      // semântica
    // analisarContato: devolve Contato | lista de erros (todos, não só o primeiro)
    se resultado falha -> responder 422 com erros

    registrar(resultado.valor)                              // daqui para dentro: só Contato válido
```

Invariante de uma classe mutável, quando mutável for inevitável (ex.: carrinho com limite):

```
classe Carrinho
    privado itens: lista de Item
    invariante: contagem(itens) <= LIMITE e todo item tem quantidade >= 1

    operacao adicionar(item)
        exige  contagem(itens) < LIMITE                     // cliente consulta cabeDeMais() antes
        garante contem(itens, item) e invariante

    consulta itensSomenteLeitura() -> visao imutavel(itens) // nunca devolve a lista interna
```

Leitura: o primeiro esboço admite combinações que o domínio proíbe e exige `if` em cada consumidor. O segundo faz o construtor e as variantes carregarem a garantia, e as operações dizem quem responde pelo quê.

## Referências

**Livros**

- Scott Wlaschin, *Domain Modeling Made Functional* (Pragmatic Bookshelf, 2018), capítulos "Domain Modeling with Types" e "Integrity and Consistency in the Domain" — https://pragprog.com/titles/swdddf/domain-modeling-made-functional/ — embasa: modelagem de valores simples, aplicação de invariantes com o sistema de tipos, regras de negócio como tipos, estados ilegais irrepresentáveis (consultada a página oficial com descrição e sumário; o texto dos capítulos não foi aberto, regras confirmadas pelos blogs do mesmo autor e pelo texto de Yaron Minsky abaixo).
- Bertrand Meyer, *Object-Oriented Software Construction*, 2ª ed., capítulo 11 "Design by Contract: building reliable software" e capítulo 16 sobre herança e subcontrato (não aberto: citado por conhecimento consolidado) — embasa: pré-condição, pós-condição, invariante, tolerante × exigente, princípio da não redundância, regras de subcontrato; confirmado por Eiffel Software (guia oficial) e pela Wikipédia abaixo, e pelo resultado de busca sobre o princípio da não redundância (fonte secundária, não aberta diretamente).
- Joshua Bloch, *Effective Java* (não aberto: citado por conhecimento consolidado), itens sobre validar parâmetros, cópias defensivas e minimizar a mutabilidade — embasa: copiar na entrada e na saída para não vazar estado interno; confirmado pelo conceito de aliasing em Fowler (ValueObject), abaixo.

**Artigos/papers**

- Bertrand Meyer, "Applying 'Design by Contract'", *IEEE Computer*, 1992 — https://se.inf.ethz.ch/~meyer/publications/computer/contract.pdf — embasa: a descrição da programação defensiva como proteção redundante de cada módulo e a motivação para o subcontrato; só um fragmento do PDF foi legível, os demais pontos vieram do guia oficial abaixo.
- C. A. R. Hoare, "An Axiomatic Basis for Computer Programming", *CACM*, 1969 — https://www.cs.cmu.edu/~crary/819-f09/Hoare69.pdf — embasa: origem da tripla pré-condição/programa/pós-condição (a abertura retornou só imagem de PDF; a notação foi confirmada pela Wikipédia abaixo).

**Blogs**

- Alexis King, "Parse, don't validate" — https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/ — embasa: análise × validação, fortalecer o argumento em vez de enfraquecer o retorno, análise na fronteira, "shotgun parsing", tipos abstratos com construtores inteligentes, custo em linguagens dinâmicas.
- Scott Wlaschin, "Designing with types: Making illegal states unrepresentable" — https://fsharpforfunandprofit.com/posts/designing-with-types-making-illegal-states-unrepresentable/ — embasa: exemplo do contato com e-mail ou endereço, tipo soma como documentação da regra, quebra de compilação quando a regra muda.
- Scott Wlaschin, "Designing with types: Single-case union types" — https://fsharpforfunandprofit.com/posts/designing-with-types-single-case-dus/ — embasa: envoltórios de primitivos, tipos restritos com construtor inteligente, construtor privado, quando empacotar e desempacotar, custos de cerimônia e duplicação.
- Yaron Minsky, "Effective ML Revisited" (Jane Street) — https://blog.janestreet.com/effective-ml-revisited/ — embasa: origem da expressão "make illegal states unrepresentable", exemplo da conexão com campos opcionais correlacionados versus variantes por estado, exaustividade, erros visíveis no tipo.
- Martin Fowler, "ValueObject" (bliki) — https://martinfowler.com/bliki/ValueObject.html — embasa: objeto de valor, substituir primitivos por objetos, imutabilidade e bug de aliasing, igualdade por valor.
- Martin Fowler, "Replace Primitive with Object" — https://refactoring.com/catalog/replacePrimitiveWithObject.html — embasa: o exemplo antes/depois em que a comparação passa do chamador para o objeto (só o exemplo foi legível; a motivação não).

**Sites/guias de referência**

- Eiffel Software, "Design by Contract and Assertions" — https://www.eiffel.org/doc/solutions/Design_by_Contract_and_Assertions — embasa: definições de pré, pós e invariante, culpa do cliente × fornecedor, regra de herança (pré só enfraquece, pós só fortalece), visão de contrato, contrato × programação defensiva, monitoramento de asserções e ordem de desligamento.
- Wikipédia, "Design by contract" — https://en.wikipedia.org/wiki/Design_by_contract — embasa: equivalência com tripla de Hoare, regras de subtipagem comportamental, programação ofensiva × defensiva, checagens em desenvolvimento e desligadas em produção, relação com testes.
