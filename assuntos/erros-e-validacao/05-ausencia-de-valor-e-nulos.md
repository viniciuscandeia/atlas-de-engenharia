---
assunto: erros-e-validacao
topico: ausencia-de-valor-e-nulos
resumo: "Como representar que um valor pode não existir sem confundir ausência com erro: referência nula, tipo opcional, objeto nulo, valores padrão, sentinelas, coleções vazias e conversão de ausência em erro."
quando_ler: "ao desenhar função de busca ou campo opcional, ao decidir entre retornar nulo, vazio, opcional ou erro, ao revisar cadeias de chamadas com checagens de nulo"
relacionados: [erros-e-validacao/01-fundamentos-de-erros-e-validacao, erros-e-validacao/02-taxonomia-de-erros, erros-e-validacao/03-fail-fast-assercoes-e-programacao-defensiva, erros-e-validacao/04-mecanismos-de-sinalizacao-de-erros, erros-e-validacao/06-design-de-tipos-e-codigos-de-erro, erros-e-validacao/07-propagacao-traducao-e-contexto-entre-camadas, erros-e-validacao/21-reducao-de-casos-de-erro-por-design, banco-de-dados/INDICE, apis-e-contratos/INDICE, design-de-codigo/INDICE]
---
# Ausência de valor e nulos

## Conceitos

**Ausência de valor** é o estado em que uma posição (retorno de função, campo, parâmetro, elemento de coleção) não contém um valor de domínio. Ausência não é, por si só, erro: é uma resposta válida quando o contrato admite "não há". Vira erro quando o contrato exigia a presença.

**Referência nula**: valor especial que pertence a (quase) todo tipo de referência e significa "aponta para nada". Seu defeito estrutural é que a mesma anotação de tipo descreve "um valor" e "nenhum valor". O compilador não distingue os dois casos; toda dereferência passa a ser um ponto de falha em tempo de execução, e o autor da chamada precisa lembrar de checar. O custo é diluído: esquecer uma checagem raramente falha no teste, porque o caminho normal quase sempre retorna algo, e a falha aparece longe da origem do nulo. Quem a introduziu a chamou de erro de bilhão de dólares, feito "porque era fácil de implementar".

**Alternativas, em ordem de preferência quando a linguagem permite:**

1. **Tipos não anuláveis por padrão** com anulabilidade explícita no tipo (`T` versus `T?`). O compilador obriga a tratar a ausência antes de usar o valor.
2. **Tipo opcional** (soma `Presente(T) | Ausente`): a ausência é um valor de primeira classe, composto com `map`, `and_then`, `filtrar`, `ou_senão`, e convertido em erro com `ou_erro(e)`.
3. **Objeto nulo / caso especial**: instância real do tipo, com comportamento neutro, que implementa a mesma interface. Elimina checagens quando "a coisa certa a fazer" é a mesma em todos os pontos de uso.
4. **Valor padrão**: valor de domínio legítimo usado no lugar do ausente (zero, texto vazio, lista vazia, configuração padrão).
5. **Sentinela**: valor de domínio reservado para significar ausência (`-1`, `""`, data `9999-12-31`, `0` como "sem limite"). É sinalização dentro da faixa do dado (in-band) e mistura ausência com valores válidos.
6. **Nulo cru**: último recurso, restrito a fronteiras onde a linguagem ou o formato impõem.

**Quatro estados que não são o mesmo:**

| Estado | Significado | Exemplo | Representação recomendada |
|---|---|---|---|
| Vazio | Existe e está vazio | Pedido sem itens; texto de comprimento zero | Coleção vazia; valor vazio do tipo |
| Ausente | Poderia existir e não existe | Apelido não informado | Opcional / anulável explícito |
| Desconhecido | Existe no mundo, mas não se sabe o valor | Data de nascimento ainda não coletada | Estado explícito (`Desconhecido`) quando o negócio precisa distinguir |
| Não aplicável | O atributo não faz sentido neste caso | "Data de término" de um contrato sem prazo | Modelar por tipo/variante, não por campo nulo |

Quando o negócio depende da distinção, represente-a no tipo (soma com variantes), não pela convenção "nulo significa tudo". Para a semântica de nulo em armazenamento e a lógica de três valores, veja `../banco-de-dados/INDICE.md`. Para a distinção "campo omitido versus campo nulo" em formatos de API, veja `../apis-e-contratos/INDICE.md`. Para padrões de projeto em geral, veja `../design-de-codigo/INDICE.md`.

**Ausência legítima versus erro.** Pergunta de decisão: *o chamador pode, pelo contrato, esperar que o valor não exista, e o programa segue com sentido?* Se sim, é ausência: devolva-a no tipo de retorno. Se a existência é uma pré-condição (o chamador já tem o identificador de algo que deve existir; uma configuração obrigatória), a falta é violação de contrato ou dado corrompido: sinalize erro (ver `./04-mecanismos-de-sinalizacao-de-erros.md` e `./02-taxonomia-de-erros.md`). A mesma consulta "buscar por identificador" é ausência numa tela de pesquisa e erro dentro de um fluxo que acabou de gravar esse identificador. Por isso a decisão cabe ao chamador, e a API deve oferecer a forma que não decide por ele (retorno opcional) ou duas formas nomeadas.

## Regras

1. **DEVE** representar a possibilidade de ausência no tipo (opcional ou anulável explícito) sempre que a linguagem permitir. Porque: transforma um defeito de execução em erro de compilação e documenta o contrato.
2. **DEVE** tratar "não encontrou" em consulta por critério (pode haver zero resultados) como ausência legítima, não como erro. Porque: é resultado normal; lançar erro obriga o chamador a usar tratamento de erro como controle de fluxo.
3. **DEVE** tratar "não encontrou" em consulta por identificador que o chamador tinha motivo para crer existente como erro de domínio explícito (`NaoEncontrado` com o identificador). Porque: a ausência aqui revela dado inconsistente ou bug, e propagar silenciosamente esconde a causa.
4. **DEVE** retornar coleção vazia, nunca nulo, quando o resultado é "zero elementos". Porque: o nulo obriga todo chamador a checar duas vezes e quem esquece falha só quando o caso raro ocorre. Exceção: quando "ainda não carregado/desconhecido" precisa ser distinto de "vazio", use tipo explícito, não nulo.
5. **DEVE** converter ausência em erro explícito na primeira fronteira em que o valor passa a ser obrigatório, com mensagem que nomeia o que faltou e onde. Porque: um nulo propagado por várias camadas falha longe da origem, sem contexto.
6. **DEVE** validar na fronteira de entrada (dados externos, configuração, respostas de dependências) e converter para tipos não anuláveis ou variantes completas, de modo que o miolo do sistema não veja ausência indevida. Porque: concentra a checagem em um ponto; ver `./13-validacao-de-forma-e-parsing-na-fronteira.md` e `./03-fail-fast-assercoes-e-programacao-defensiva.md`.
7. **DEVE** documentar no contrato de cada função se aceita e se retorna ausência. Porque: sem anotação de tipo, a convenção precisa estar escrita.
8. **DEVERIA** usar tipo opcional para retorno de "pode não haver resultado" e variante/soma para "ausente com motivo" (por exemplo `SemPermissao | NaoExiste | Valor(T)`) quando o chamador precisa agir diferente conforme o motivo. Porque: o opcional descarta o motivo; quem precisa dele deve usar um tipo resultado (ver `./04-mecanismos-de-sinalizacao-de-erros.md`).
9. **DEVERIA** usar objeto nulo (caso especial) quando existe um comportamento neutro único e correto em todos os pontos de uso (por exemplo, "usuário visitante" com permissões vazias, "desconto zero", "registrador que descarta"). Porque: elimina checagens repetidas e preserva polimorfismo.
10. **DEVERIA** preferir valor padrão a ausência apenas quando o padrão é de fato um valor de domínio correto e seu uso é visível ao leitor. Porque: padrão silencioso transforma "não informado" em "informado como X" e corrompe análises posteriores.
11. **DEVERIA** compor cadeias de operações que podem ausentar com combinadores (`map`, `and_then`, propagação com `?` ou equivalente) em vez de blocos aninhados de `se != nulo`. Porque: curto-circuita na primeira ausência sem aninhamento e deixa a regra de negócio legível.
12. **DEVERIA** oferecer, em APIs de busca, as variantes "obter ou ausência" e "obter ou erro" com nomes distintos. Porque: o chamador escolhe a semântica sem escrever a conversão em todo ponto.
13. **EVITAR** sentinelas (`-1`, texto vazio, data distante, `0` para "ilimitado") como marca de ausência. Porque: colidem com valores válidos, escapam em somas e comparações, e cada consumidor precisa conhecer a convenção.
14. **EVITAR** parâmetros opcionais do tipo opcional e campos de entidade do tipo opcional como solução padrão. Porque: parâmetros opcionais forçam o chamador a embrulhar; prefira sobrecarga ou duas funções. Para campos, prefira modelar variantes.
15. **EVITAR** tipo opcional de coleção (opcional de lista) e nulo dentro de opcional. Porque: a coleção vazia já expressa "nada"; o opcional de coleção cria um terceiro estado sem significado.
16. **EVITAR** extrair o valor de um opcional por operação que falha sem mensagem fora de testes e de pontos com invariante provada. Porque: reintroduz o nulo com outra roupagem; se a extração for necessária, use a forma que carrega a razão (`esperar("motivo")`) ou converta para erro com contexto.
17. **EVITAR** objeto nulo quando o chamador precisa saber que o valor está ausente (por exemplo, para exibir "não cadastrado", cobrar ou bloquear). Porque: o objeto nulo esconde a ausência; o chamador acaba criando `ehNulo()` e voltando às checagens.
18. **EVITAR** usar ausência como canal para sinalizar falha (retornar ausente quando a busca falhou por timeout). Porque: o chamador não distingue "não existe" de "não consegui verificar" e toma decisão errada (por exemplo, criar duplicata). Falha de infraestrutura é erro, não ausência.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Consulta por critério pode ter zero ou N resultados | Retorne coleção vazia | Se é consulta de um único resultado, retorne opcional |
| Consulta por identificador, ausência é normal no fluxo (verificar existência, upsert) | Retorne opcional | — |
| Consulta por identificador, existência é pré-condição | Retorne valor ou erro `NaoEncontrado` com contexto | Se a API atende os dois casos, ofereça as duas funções |
| Chamador precisa do motivo da ausência | Tipo resultado/soma com variantes | Se motivo é irrelevante, opcional basta |
| Existe comportamento neutro único e seguro para todos os pontos de uso | Objeto nulo / caso especial | Se pontos de uso divergem, opcional e decisão no chamador |
| Padrão de negócio é válido e deve ser rastreável | Valor padrão aplicado em um só lugar, na fronteira, e registrado | Se "não informado" tem significado próprio, opcional ou estado explícito |
| Negócio exige distinguir desconhecido de não aplicável | Variantes explícitas no tipo | Se só importa "tem ou não tem", opcional |
| Linguagem sem tipos anuláveis explícitos | Convenção de contrato escrita + checagem na fronteira + objeto nulo onde couber + assert de pré-condição | Se há tipo opcional na biblioteca padrão, use-o |
| Dado externo opcional entra no sistema | Parsear na fronteira para tipo interno (opcional ou padrão) uma única vez | Se o campo é obrigatório, rejeitar com erro de validação |
| Valor ausente alcançou ponto em que é obrigatório | Falhar rápido com erro que nomeia o campo e a origem | Não substituir por padrão para "seguir em frente" |
| Ausência vinda de falha de dependência (timeout, indisponível) | Erro de infraestrutura | Nunca mapear para "ausente" |
| Sentinela já existe em formato legado | Isolar numa camada de tradução que converte de/para opcional | Se não for possível, documentar e testar a faixa reservada |

> Nota (posição minoritária): parte da comunidade defende que o tipo opcional é indicado só para retorno de funções (ausência de resultado) e não para campos, parâmetros ou coleções, e que modelar variantes é melhor que opcionais aninhados. Parte oposta recomenda anulabilidade explícita embutida no tipo em vez de um tipo opcional separado, por custo de alocação e ergonomia. As duas linhas concordam no essencial: a ausência deve ser visível no tipo e verificada pelo compilador, e coleção vazia vence ausência de coleção.

> Nota (posição minoritária): alguns autores toleram nulo em APIs de uso interno de baixo nível por desempenho; a posição dominante é que o ganho raramente justifica o risco e que, quando o valor precisa ser pré-alocado, se use um compartilhado imutável.

## Checklist

**Ao planejar**

- [ ] Cada campo, parâmetro e retorno opcional foi classificado: vazio, ausente, desconhecido ou não aplicável?
- [ ] Onde o negócio diferencia desconhecido de não aplicável, há variantes explícitas no modelo?
- [ ] Cada consulta tem definido o que significa "não encontrou": ausência legítima ou erro?
- [ ] A fronteira do sistema converte dados externos em tipos internos sem ausência indevida?
- [ ] Os pontos em que ausência vira erro estão decididos (primeira fronteira com valor obrigatório)?
- [ ] Valores padrão estão listados num único lugar, com justificativa de negócio?
- [ ] Sentinelas herdadas de formatos legados estão isoladas em camada de tradução?
- [ ] Se a linguagem não tem tipos anuláveis explícitos, o contrato de ausência está documentado por função?

**Ao revisar**

- [ ] Nenhuma função retorna nulo no lugar de coleção vazia.
- [ ] Nenhuma função retorna ausência para sinalizar falha de infraestrutura ou permissão.
- [ ] Não há extração de opcional sem mensagem ou sem invariante provada.
- [ ] Não há opcional de coleção, opcional dentro de opcional, nem nulo retornado de função que devolve opcional.
- [ ] Parâmetros opcionais não são tipo opcional; há sobrecarga ou funções separadas.
- [ ] Cadeias de chamadas usam combinadores em vez de aninhamento de checagens.
- [ ] Objeto nulo só existe onde o comportamento neutro é correto; nenhum `ehNulo()` espalhado.
- [ ] Nenhum valor padrão mascara dado obrigatório não informado.
- [ ] O erro lançado ao converter ausência em erro contém o nome do campo/identificador e a origem.
- [ ] Testes cobrem os casos: presente, ausente, vazio e (quando existir) desconhecido.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Função de busca retorna nulo e metade dos chamadores não checa | Retornar opcional (ou erro, se for pré-condição) e deixar o compilador exigir tratamento |
| `se x != nulo` repetido em várias camadas para o mesmo valor | Converter uma vez na fronteira; tipo não anulável por dentro |
| Cadeia `a.b.c.d` com checagem em cada elo | Combinadores com curto-circuito, ou objeto nulo se houver comportamento neutro |
| Função retorna lista nula quando não há itens | Retornar lista vazia |
| Busca por identificador conhecido retorna "ausente" e o fluxo segue com padrão | Converter em erro `NaoEncontrado` com identificador e origem |
| Dependência fora do ar retorna "não encontrado" | Propagar erro de indisponibilidade; ausência só para resposta afirmativa de "não existe" |
| `-1`, `""`, `0` ou data distante significando "sem valor" | Opcional ou variante; sentinela só em camada de tradução de formato legado |
| Campo `dataFim` nulo para "contrato sem prazo" e também para "ainda não definida" | Variantes: `SemPrazo`, `PrazoDefinido(d)`, `PrazoPendente` |
| Extração sem mensagem de opcional em código de produção | Tratar com `ou_erro(contexto)`, `ou_senão` justificado ou casamento de padrões |
| Opcional de lista ou mapa | Coleção vazia; se há estado "não carregado", tipo explícito |
| Parâmetro do tipo opcional | Sobrecarga/funções separadas ou valor padrão na função |
| Objeto nulo que engole operação que deveria falhar (pagamento, envio) | Opcional/erro explícito; objeto nulo só para comportamento realmente inócuo |
| Valor padrão mascara campo obrigatório ausente em dado externo | Rejeitar na validação com erro nomeando o campo |
| Mesmo nulo com três significados (não informado, não se aplica, apagado) | Modelar cada estado explicitamente |

## Exemplo agnóstico

Pseudocódigo. Três consultas com semânticas distintas, conversão de ausência em erro na fronteira obrigatória e objeto nulo para comportamento neutro.

```
// Tipos
tipo Opcional<T> = Presente(valor: T) | Ausente
tipo Resultado<T, E> = Ok(valor: T) | Erro(erro: E)

// 1. Consulta por critério: zero ou N. Vazio é resposta normal.
função listarPedidosAbertos(clienteId: Id) -> Lista<Pedido>
    return repositorio.consultar(clienteId, estado = ABERTO)   // nunca nulo; [] se nada

// 2. Consulta por identificador onde ausência é normal.
função buscarPedido(id: Id) -> Opcional<Pedido>
    linha = repositorio.obter(id)
    se linha é nulo: return Ausente
    return Presente(paraPedido(linha))

// 3. Mesma consulta quando a existência é pré-condição: converte na fronteira.
função obterPedido(id: Id) -> Resultado<Pedido, ErroDominio>
    return buscarPedido(id)
        .ouErro(ErroDominio.NaoEncontrado(recurso = "pedido", id = id))

// Cadeia que pode ausentar: curto-circuita na primeira ausência.
função cidadeDeEntrega(pedidoId: Id) -> Opcional<Texto>
    return buscarPedido(pedidoId)
        .andThen(p -> p.enderecoEntrega)        // Opcional<Endereco>
        .map(e -> e.cidade)

// Falha de infraestrutura NÃO vira Ausente:
função buscarPedido(id):
    tente: linha = repositorio.obter(id)
    capture IndisponibilidadeError e:
        lançar ErroInfra("repositório indisponível", causa = e)   // não retorna Ausente

// Estados distintos modelados no tipo, não por nulo
tipo DataDeNascimento = Informada(d: Data) | NaoInformada | Recusada
tipo Vigencia = Indeterminada | Ate(d: Data)         // "não aplicável" vs "pendente"
                | Pendente

// Objeto nulo para comportamento neutro único
interface Permissoes { pode(acao) -> Booleano }
classe PermissoesDoUsuario implements Permissoes { ... }
classe SemPermissoes implements Permissoes {
    pode(acao) -> Falso                                   // visitante: nada permitido
}
função permissoesDe(usuarioId) -> Permissoes
    return buscarUsuario(usuarioId).map(u -> u.permissoes).ouSenão(SemPermissoes)
// Chamador usa permissoesDe(...).pode(X) sem checar nulo.
// Contraexemplo: faturamento NÃO usa objeto nulo para "cliente"; precisa saber que não existe.

// Fronteira: dado externo opcional vira tipo interno uma única vez
função parsearCadastro(entrada) -> Resultado<Cadastro, Lista<ErroValidacao>>
    apelido = entrada.apelido  se não vazio  senão Ausente      // opcional legítimo
    documento = entrada.documento
    se documento é nulo ou vazio:
        return Erro([ErroValidacao("documento", "obrigatório")]) // obrigatório: erro, não padrão
    return Ok(Cadastro(documento, apelido))
```

## Referências

**Livros**

- Joshua Bloch, *Effective Java*, itens "Return empty arrays or collections, not nulls" (item 43 na 2ª edição, item 54 na 3ª) e "Return optionals judiciously" (item 55 na 3ª) — (não aberto: citado por conhecimento consolidado; o texto do livro não foi acessado por caminho legítimo; confirmado pelas fontes abertas abaixo: https://dev.to/kylec32/effective-java-return-empty-collections-or-arrays-not-nulls-1ik6, https://dev.to/kylec32/effective-java-return-optionals-judiciously-129o e https://cmu-sei.github.io/secure-coding-standards/sei-cert-oracle-coding-standard-for-java/recommendations/methods-met/met55-j) — embasa: coleção vazia em vez de nulo; opcional apenas para retorno que pode não ter resultado; não retornar nulo de função com retorno opcional; não embrulhar contêineres em opcional; parâmetro opcional como cheiro.
- Martin Fowler, *Patterns of Enterprise Application Architecture* (padrão Special Case) e *Refactoring* (Introduce Null Object) — páginas abertas listadas em Sites e Blogs abaixo — embasa: caso especial / objeto nulo (livros em si não abertos).

**Artigos/papers**

- SEI CERT, regra MET55-J "Return an empty array or collection instead of a null value for methods that return an array or collection" — https://cmu-sei.github.io/secure-coding-standards/sei-cert-oracle-coding-standard-for-java/recommendations/methods-met/met55-j — embasa: nulo como indicador de erro dentro da faixa do dado; chamadores lidam melhor com coleção vazia; risco de negação de serviço por falha não tratada.

**Blogs**

- Tony Hoare, "Null References: The Billion Dollar Mistake" (apresentação, InfoQ) — https://www.infoq.com/presentations/Null-References-The-Billion-Dollar-Mistake-Tony-Hoare/ — embasa: origem da referência nula, custo, alternativas (uniões disjuntas, inicialização completa na criação, referências não nulas com verificação em compilação).
- Martin Fowler, "Special Case" (catálogo PoEAA) — https://martinfowler.com/eaaCatalog/specialCase.html — embasa: nulo quebra polimorfismo e duplica checagens; devolver subclasse que implementa a mesma interface.
- Kyle Carter, resenha de Effective Java, "Return Empty Collections or Arrays, Not Nulls" — https://dev.to/kylec32/effective-java-return-empty-collections-or-arrays-not-nulls-1ik6 — embasa: resumo do item (chamador esquecido falha tarde; instância vazia compartilhada como otimização).
- Kyle Carter, resenha de Effective Java, "Return Optionals Judiciously" — https://dev.to/kylec32/effective-java-return-optionals-judiciously-129o — embasa: quando usar e quando não usar opcional; nunca retornar nulo de retorno opcional; parâmetro opcional é cheiro.

**Sites/guias de referência**

- The Rust Programming Language / documentação da biblioteca padrão, `Option` — https://doc.rust-lang.org/std/option/ — embasa: usos do tipo opcional (valor inicial, funções parciais, sinalização simples, campos e parâmetros opcionais), combinadores (`map`, `and_then`, `ok_or`, `filter`, `or_else`), propagação com `?`, política de extração (`expect` com mensagem, `unwrap_or`, evitar extração sem verificação).
- Documentação da linguagem Kotlin, "Null safety" — https://kotlinlang.org/docs/null-safety.html — embasa: tipos anuláveis versus não anuláveis, chamada segura em cadeia, operador de fallback com `return`/`throw` à direita, asserção de não nulo como exceção explícita, filtragem de nulos em coleções.
- Refactoring.Guru, "Introduce Null Object" — https://refactoring.guru/introduce-null-object — embasa: mecânica do refactoring, custo de mais uma classe, remoção de checagens repetidas.
