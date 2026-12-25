---
assunto: erros-e-validacao
topico: acumulacao-e-relato-de-erros-de-validacao
resumo: "Como coletar e devolver o resultado de uma validação: acumular versus parar no primeiro erro, objeto de notificação em vez de exceção, composição de validações independentes e estrutura do erro (caminho, código, parâmetros, severidade)."
quando_ler: "ao desenhar o resultado de uma validação, ao decidir entre parar no primeiro erro ou acumular, ou ao definir o formato interno de um erro de validação"
relacionados: [erros-e-validacao/01-fundamentos-de-erros-e-validacao, erros-e-validacao/04-mecanismos-de-sinalizacao-de-erros, erros-e-validacao/06-design-de-tipos-e-codigos-de-erro, erros-e-validacao/12-fundamentos-de-validacao-e-camadas, erros-e-validacao/15-validacao-semantica-e-regras-de-negocio, erros-e-validacao/19-mensagens-de-erro-por-audiencia, apis-e-contratos]
---
# Acumulação e relato de erros de validação

## Conceitos

**Validação como função que devolve um resultado.** Entrada inválida vinda de usuário ou de sistema externo é um desfecho esperado, não uma falha do programa. O resultado da validação é, portanto, um valor de retorno: ou o dado válido (já convertido ao tipo de domínio), ou uma coleção de erros. A pergunta de projeto é o que essa coleção contém e quando a validação para.

**Fail fast versus acumulação.**

- *Fail fast na validação*: a primeira regra violada encerra a validação e devolve um único erro. Simples e barato, mas o chamador descobre um problema por vez ("acertar toupeira": corrige um, aparece outro).
- *Acumulação*: todas as regras aplicáveis são avaliadas e todos os erros são devolvidos juntos. O chamador corrige tudo em uma volta.
- A decisão depende da **dependência entre regras**. Regra B que só faz sentido se A passou (ex.: "data de fim após data de início" exige que as duas datas existam e sejam datas) é avaliada em série: se A falha, B é pulada. Regras independentes (cada campo contra sua própria regra) são avaliadas todas, em paralelo lógico.

**Padrão Notification.** Um objeto coletor recebe erros (e, opcionalmente, avisos) durante a validação. Cada regra violada adiciona uma entrada; ao final, o chamador consulta se há erros e lê os detalhes. A forma mínima é uma lista de textos; a forma recomendada usa códigos de erro e métodos de conveniência, para que a camada que apresenta o resultado possa, por exemplo, destacar o campo certo. Esse padrão existe porque a camada que valida frequentemente não pode depender da camada que exibe o erro, e porque lançar exceção na primeira falha impede relatar os demais problemas.

**Composição aplicativa.** Em programação funcional, o mesmo objetivo aparece como um tipo "validação" cuja combinação de dois resultados com erro concatena os erros (a combinação dos erros precisa ser associativa, como concatenação de listas), em vez de descartar o segundo. A composição *monádica* (encadear "se deu certo, faça o próximo") é inerentemente fail fast: o passo seguinte depende do valor do anterior, então não há como executá-lo quando o anterior falhou. A composição *aplicativa* aplica o construtor do objeto sobre N validações independentes e reúne todas as falhas. Regra prática: dependência de dados entre passos pede composição sequencial; independência pede composição aplicativa.

**Anatomia de um erro de validação.** Para ser útil a quem recebe, o erro carrega dados estruturados, não só texto:

- *Caminho (localização) do valor inválido* na entrada: sequência de nomes de campo e índices de lista, ex.: `itens[2].quantidade`. Erro sem caminho obriga o receptor a adivinhar qual campo falhou.
- *Código da regra violada*: identificador estável e legível por máquina (ex.: `TAMANHO_MAXIMO`, `OBRIGATORIO`), distinto do texto. É a chave de tradução e de tratamento programático (ver [Design de tipos, hierarquias e códigos de erro](./06-design-de-tipos-e-codigos-de-erro.md)).
- *Parâmetros da regra*: valores que dão sentido ao código (limite máximo, valor recebido quando não sensível, formato esperado). Permitem montar mensagem sem reescrever a regra.
- *Severidade*: erro (bloqueia) ou aviso (informa, não bloqueia).
- *Localização no schema/regra* (opcional): qual regra gerou o erro, útil para diagnóstico e geração automática de formulários.
- *Mensagem*: texto opcional, para depuração; a escolha de texto e tom pertence a outro tópico ([Mensagens de erro por audiência](./19-mensagens-de-erro-por-audiencia.md)).

**Erros de campo versus erros do objeto.** Erro de campo aponta um caminho (`email`). Erro do objeto inteiro (invariante entre campos: "fim deve ser após início", "ao menos um contato informado") não tem um único campo dono; usa o caminho do objeto que contém a regra (raiz ou prefixo, p.ex. `periodo`), eventualmente listando os campos envolvidos como parâmetro. Devem ser distinguíveis para o receptor decidir onde exibir.

**Avisos.** Avisos reportam condições discutíveis que não impedem a operação (valor incomum, campo obsoleto, dado quase expirado). Ficam no mesmo resultado, com severidade distinta, e nunca contam para a decisão "válido/inválido".

## Regras

1. **DEVE** tratar entrada inválida como resultado esperado e devolvê-la como valor (objeto de notificação ou tipo resultado), não como exceção. Porque: falha esperada via exceção mistura fluxo normal com excepcional, impede relatar vários erros e obriga o chamador a usar tratadores como controle de fluxo.
2. **DEVE** reservar exceção, na validação, para violação de pré-condição por erro de programação (dado que já deveria ter sido validado antes chega inválido). Porque: aí é defeito, não entrada ruim ([Fail fast, asserções e programação defensiva](./03-fail-fast-assercoes-e-programacao-defensiva.md)).
3. **DEVE** acumular os erros de regras independentes na mesma passagem de validação ao validar entrada de pessoa ou de cliente de API. Porque: devolver um erro por vez multiplica idas e voltas.
4. **DEVE** pular uma regra cujo pré-requisito falhou (regra dependente), sem registrar erro derivado. Porque: validar "fim após início" com início nulo produz ruído ou falha de execução.
5. **DEVE** incluir em cada erro caminho do valor, código estável da regra e parâmetros da regra. Porque: sem eles o receptor não localiza, não traduz e não trata programaticamente.
6. **DEVE** separar o código da regra (estável, parte do contrato) do texto da mensagem (mutável, localizável). Porque: textos mudam; códigos são dependência de quem consome.
7. **DEVE** endereçar erros em listas e estruturas aninhadas com caminho completo incluindo índices (ou chave do item quando o índice for instável). Porque: "quantidade inválida" sem dizer em qual item é inutilizável.
8. **DEVE** garantir que o resultado só seja "válido" se não houver nenhum erro de severidade bloqueante; avisos não alteram a decisão. Porque: evita bloquear por aviso ou liberar por erro mal classificado.
9. **DEVE** impor um limite superior de erros relatados por requisição (ex.: dezenas, configurável) e, ao atingi-lo, parar a coleta e sinalizar que o resultado foi truncado. Porque: coleção ilimitada em listas grandes ou ataque consome memória e gera resposta enorme.
10. **DEVERIA** executar a validação barata de forma antes da cara de dependências externas, e só acumular as caras se a forma passou. Porque: acumular não obriga a executar consulta a banco para entrada que já está malformada ([Validação de forma e parsing na fronteira](./13-validacao-de-forma-e-parsing-na-fronteira.md), [Validação semântica](./15-validacao-semantica-e-regras-de-negocio.md)).
11. **DEVERIA** devolver na saída o dado válido já convertido (tipo de domínio) quando não há erros, em vez de apenas "true". Porque: "parse, don't validate" evita revalidar a jusante.
12. **DEVERIA** manter a ordem dos erros determinística (ordem de campos do schema). Porque: facilita testes e comparação.
13. **DEVERIA** marcar erros do objeto inteiro de forma distinta dos de campo (caminho do objeto ou categoria própria). Porque: quem exibe precisa saber que não há um campo a destacar.
14. **EVITAR** devolver apenas booleano ou apenas a primeira mensagem como contrato público. Porque: perde diagnóstico e obriga mudança de contrato depois.
15. **EVITAR** colocar dado sensível recebido (senha, documento) nos parâmetros do erro. Porque: o resultado é logado e exibido ([Mensagens de erro por audiência](./19-mensagens-de-erro-por-audiencia.md)).
16. **EVITAR** que a lógica de validação dependa do tipo do canal (tela, API). Porque: o resultado estruturado deve servir a todos; a serialização por canal é tratada em [APIs e contratos](../apis-e-contratos/) e a exibição em formulários no cliente é tratada no assunto [arquitetura de clientes](../arquitetura-de-clientes/).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Regras são independentes (campos diferentes, sem dado compartilhado) | Avaliar todas e acumular | Avaliar em série e parar na primeira falha da cadeia |
| Regra B usa valor/forma garantida pela regra A | Pular B se A falhou | Acumular normalmente |
| Entrada vem de pessoa ou de cliente de API que corrige e reenvia | Acumular tudo (até o limite) | Fail fast é aceitável |
| Entrada é de máquina para máquina sem correção interativa (mensagem em fila) | Fail fast ou acumular só para diagnóstico em log | Acumular completo |
| Validação envolve chamada externa cara por regra | Validar forma primeiro; só então regras caras, acumulando entre elas | Executar tudo |
| Em linguagem sem tipo "validação aplicativa" | Usar objeto coletor mutável local à validação, devolvido ao fim | Usar o tipo aplicativo com combinação de erros |
| Violação indica defeito de código (dado já validado chegou errado) | Lançar exceção/falhar rápido | Devolver como erro de validação |
| Condição discutível que não impede a operação | Registrar como aviso | Registrar como erro |
| Regra envolve vários campos | Erro do objeto, com caminho do objeto e campos envolvidos como parâmetro | Erro de campo |
| Lista com muitos itens inválidos | Relatar até o limite e marcar truncamento | Relatar todos |
| Resultado será consumido por vários canais | Estrutura neutra com código + caminho + parâmetros | Mensagem pronta (aceitável só em uso interno único) |

> Nota (posição minoritária): parte da literatura funcional defende composição monádica por padrão (fail fast) e tipos aplicativos só onde acumulação é necessária, argumentando que o fluxo de dois trilhos simples é mais fácil de ler para equipes não especialistas. A posição dominante em validação de entrada é acumular as independentes e encadear só as dependentes, adotada aqui.

> Nota (posição minoritária): o autor do padrão Notification admite não ter preferência forte por abolir exceções para erros de validação, e sugere exceção quando a validação é redundante (dado já validado antes). Convergente com a regra 2.

> Nota (formatos de saída de referência): o padrão de validação de documentos estruturados define quatro formatos: apenas booleano ("flag"), lista plana de erros ("basic"), hierarquia condensada ("detailed") e hierarquia completa incluindo sucessos ("verbose"). Escolha o mínimo que o consumidor precisa: booleano permite parar na primeira falha; lista plana serve à maioria dos casos de API.

## Checklist

**Ao planejar**

- [ ] Definido o tipo de resultado da validação (objeto de notificação ou tipo resultado) e que ele carrega o dado convertido quando válido.
- [ ] Definida a estrutura do erro: caminho, código estável, parâmetros, severidade.
- [ ] Mapeadas as regras: quais são independentes e quais dependem de outras.
- [ ] Definido o limite de erros por requisição e o sinal de truncamento.
- [ ] Definida a convenção de caminho para aninhados e listas (índice ou chave) e para erro do objeto.
- [ ] Definida a política de avisos: onde aparecem e que não bloqueiam.
- [ ] Definido que exceção só cobre violação de pré-condição.
- [ ] Definido quais dados nunca entram nos parâmetros do erro.

**Ao revisar**

- [ ] Nenhuma exceção é lançada para entrada inválida esperada.
- [ ] Regras independentes não param na primeira falha.
- [ ] Regras dependentes são puladas, sem erros derivados.
- [ ] Todo erro tem caminho, código e parâmetros; o texto não é a única informação.
- [ ] Erros em itens de lista identificam o item.
- [ ] Avisos não afetam a decisão válido/inválido.
- [ ] Há teste com vários erros simultâneos e com o limite atingido.
- [ ] Ordem dos erros é determinística.
- [ ] Nenhum dado sensível vai ao erro.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Cada reenvio do formulário/API revela um erro novo | Acumular erros independentes na mesma passagem |
| `try/catch` em volta da validação para decidir se a entrada é válida | Validação devolve resultado; exceção só para defeito |
| Erro é só uma string ("inválido") | Estruturar com caminho, código e parâmetros |
| Cliente faz parsing de texto da mensagem para decidir o que fazer | Expor código estável; texto livre para humanos |
| Mesmo código para regras diferentes ("ERRO_VALIDACAO") | Um código por regra violada |
| Erros em lista sem índice | Caminho com índice/chave |
| Erro derivado ("data fim inválida") quando a data início já falhou | Pular regra dependente |
| Resposta com milhares de erros | Limite e sinal de truncamento |
| Aviso bloqueia a operação, ou erro tratado como aviso | Severidade explícita e decisão só por erros |
| Regra entre campos relatada em um campo arbitrário | Erro do objeto com campos envolvidos como parâmetro |
| Validador compartilha objeto coletor entre requisições | Coletor novo por validação, sem estado compartilhado |
| Consulta cara executada mesmo com entrada malformada | Forma primeiro, regras caras depois |
| Validação encadeada em série para campos independentes por padrão | Compor de forma aplicativa/paralela |

## Exemplo agnóstico

```
// Estrutura do erro
Erro {
  caminho:    ["itens", 2, "quantidade"]     // lista de segmentos
  codigo:     "VALOR_MINIMO"                  // estável, parte do contrato
  parametros: { minimo: 1 }                   // sem dado sensível
  severidade: ERRO | AVISO
}

Resultado<T> = Valido(valor: T, avisos: [Erro])
             | Invalido(erros: [Erro], avisos: [Erro], truncado: bool)

LIMITE_ERROS = 50

// Coletor local a cada validação
funcao validarPedido(entrada) -> Resultado<Pedido>:
    n = novo Notificacao(limite = LIMITE_ERROS)

    // regras independentes: todas rodam
    email = validarEmail(entrada.email, caminho = ["email"], n)
    itens = []
    se entrada.itens == nulo:
        n.erro(["itens"], "OBRIGATORIO", {})
    senao se tamanho(entrada.itens) == 0:
        n.erro(["itens"], "LISTA_VAZIA", {minimo: 1})
    senao:                                         // o máximo da lista já foi imposto na leitura (tópico 13)
        para i, item em entrada.itens:
            se n.truncado: parar                   // limite de erros atingido: não gasta mais trabalho
            itens.adicionar(validarItem(item, caminho = ["itens", i], n))
    inicio = validarData(entrada.inicio, caminho = ["inicio"], n)   // nulo se ausente ou inválida
    fim    = validarData(entrada.fim,    caminho = ["fim"],    n)

    // regra dependente: só roda se as datas foram lidas
    se inicio != nulo E fim != nulo:
        se fim <= inicio:
            n.erro(["periodo"], "FIM_APOS_INICIO", {campos: ["inicio","fim"]})  // erro do objeto

    // aviso: não bloqueia
    se entrada.pais == "XX":
        n.aviso(["pais"], "VALOR_OBSOLETO", {})

    se n.temErros():
        retorne Invalido(n.erros, n.avisos, n.truncado)
    retorne Valido(montarPedido(email, itens, ...), n.avisos)

funcao validarItem(item, caminho, n):
    se item.quantidade == nulo:
        n.erro(caminho + ["quantidade"], "OBRIGATORIO", {})
        retorne nulo                              // evita erros derivados
    se item.quantidade < 1:
        n.erro(caminho + ["quantidade"], "VALOR_MINIMO", {minimo: 1})
    ...

// Variante aplicativa (conceitual):
// combinar(validarEmail(..), validarItens(..), validarPeriodo(..)) -> Pedido
// se mais de um falhar, os erros são concatenados em vez de descartados.
```

## Referências

**Livros**

- Martin Fowler, *Patterns of Enterprise Application Architecture* (trecho: padrão Notification, rascunho de 2004 do catálogo) — https://martinfowler.com/eaaDev/Notification.html — embasa: definição do padrão, códigos de erro, avisos separados de erros, alternativas (exceção, eventos), condição de uso.
- Scott Wlaschin, *Domain Modeling Made Functional*, capítulos "Implementing the Validation Step" e "Working with Errors" — https://pragprog.com/titles/swdddf/domain-modeling-made-functional/ — embasa: tipo resultado de dois trilhos e validação no pipeline (a página do livro não confirma o capítulo sobre acumulação; essa parte vem das fontes abertas abaixo) (não aberto o texto integral: citado por conhecimento consolidado, capítulos de erros e validação).

**Artigos/papers**

- (nenhum)

**Blogs**

- Martin Fowler, "Replacing Throwing Exceptions with Notification in Validations" — https://martinfowler.com/articles/replaceThrowWithNotification.html — embasa: exceção não para resultado esperado, problema de um erro por vez, refatoração para coletor, exceção cabível em validação redundante.
- Mark Seemann, "Applicative validation" — https://blog.ploeh.dk/2018/11/05/applicative-validation/ — embasa: composição aplicativa que concatena erros, diferença para tipo "ou" que descarta o segundo erro, regras independentes compostas.
- Scott Wlaschin, "Railway Oriented Programming" (parte 2, validação) — https://fsharpforfunandprofit.com/posts/recipe-part2/ — embasa: composição em série como fail fast, combinador paralelo para acumular, limitações (tipo de erro único) e cuidado com abuso do padrão.

**Sites/guias de referência**

- JSON Schema, Core 2020-12, seção Output Formatting — https://json-schema.org/draft/2020-12/json-schema-core — embasa: formatos de saída (flag, basic, detailed, verbose), campos de localização da instância e do schema, mensagem e validade.
