---
assunto: erros-e-validacao
topico: mecanismos-de-sinalizacao-de-erros
resumo: "Compara exceções verificadas e não verificadas, tipos resultado, códigos de retorno, valores sentinela e aborto, com critérios para escolher o mecanismo por tipo de erro e por fronteira."
quando_ler: "ao definir a convenção de sinalização de falhas de um módulo, biblioteca ou serviço novo, ou ao decidir se uma função deve lançar, retornar um resultado ou abortar"
relacionados: [erros-e-validacao/01-fundamentos-de-erros-e-validacao, erros-e-validacao/02-taxonomia-de-erros, erros-e-validacao/03-fail-fast-assercoes-e-programacao-defensiva, erros-e-validacao/05-ausencia-de-valor-e-nulos, erros-e-validacao/06-design-de-tipos-e-codigos-de-erro, erros-e-validacao/07-propagacao-traducao-e-contexto-entre-camadas, erros-e-validacao/09-limpeza-de-recursos-e-garantias-de-seguranca-a-excecoes, design-de-codigo, apis-e-contratos]
---
# Mecanismos de sinalização de erros: exceções, tipos resultado e códigos de retorno

## Conceitos

**Sinalização** é o canal pelo qual uma operação diz ao chamador que não cumpriu seu contrato. Cada mecanismo é uma combinação de quatro propriedades:

- **Visibilidade na assinatura**: o chamador vê, só pela assinatura, que a operação pode falhar e como?
- **Obrigatoriedade de tratamento**: o compilador ou o ambiente impede ignorar a falha?
- **Fluxo de controle**: a falha segue o fluxo normal (valor retornado) ou um fluxo paralelo invisível (desvio não local)?
- **Custo**: no caminho feliz e no caminho de falha, em tempo, em código repetitivo e em ruído de leitura.

Mecanismos existentes:

| Mecanismo | Como a falha viaja | Visível na assinatura | Tratamento obrigatório |
|---|---|---|---|
| Exceção não verificada | Desvio não local pela pilha até um tratador | Não | Não |
| Exceção verificada | Idem, mas declarada na assinatura | Sim | Sim (capturar ou redeclarar) |
| Tipo resultado (sucesso ou falha como valor) | Valor de retorno | Sim | Sim, se o valor for consumido por pattern matching ou se a linguagem avisar valor descartado |
| Código de retorno ou valor de erro | Valor de retorno (inteiro, enumeração ou objeto de erro ao lado do resultado) | Parcial (o tipo mostra, a obrigação não) | Não, salvo anotação de "uso obrigatório" |
| Valor sentinela (nulo, -1, string vazia) | Valor dentro do domínio do resultado | Não | Não |
| Pânico ou falha de asserção | Desenrola a pilha executando a limpeza (destrutores, blocos adiados) e encerra a tarefa ou o processo | Não (é defeito, não contrato) | Não se aplica |
| Aborto | Encerra o processo de imediato, sem limpeza | Não (é defeito, não contrato) | Não se aplica |

**Modelo mental dominante.** A literatura converge em separar duas classes de falha:

- **Erro recuperável**: esperado, planejado, consequência de dados ou ambiente (entrada inválida, recurso ausente, rede indisponível). O chamador tem ação possível.
- **Defeito (bug)**: violação de pré-condição, invariante quebrada, estado inesperado. O chamador não tem ação útil, pois o estado próximo é suspeito.

Línguas que misturam as duas classes em um só mecanismo geram o problema clássico: ou o defeito é tratado como se fosse recuperável (e o programa continua com estado corrompido) ou o erro esperado é tratado como defeito (e o sistema cai por causa de uma entrada ruim). O critério de escolha parte dessa separação. A classificação do erro em si está em [Taxonomia de erros](./02-taxonomia-de-erros.md); aqui interessa qual canal cada classe usa.

**Exceções não verificadas** mantêm o caminho feliz limpo e propagam por padrão, de modo que a falha não é esquecida por omissão: sem tratador, ela sobe até a fronteira. O custo é fluxo oculto: nenhuma linha do código indica que pode sair dali por falha, e garantir consistência de estado em cada ponto potencial de saída exige disciplina ([Limpeza de recursos](./09-limpeza-de-recursos-e-garantias-de-seguranca-a-excecoes.md)). O código errado e o código correto ficam quase idênticos na leitura.

**Exceções verificadas** tentam tornar a falha parte do contrato. A crítica consolidada: o conjunto declarado cresce a cada camada de agregação; adicionar uma falha a uma operação publicada quebra todos os chamadores; a pressão leva a declarações genéricas ("lança qualquer coisa") e a blocos de captura vazios, que são pior do que nenhum contrato; e não se compõem bem com funções de ordem superior e genéricos. O aprendizado não é "contrato de falha é ruim", e sim "contrato de falha granular e obrigatório em todas as camadas é caro demais".

**Tipos resultado** modelam a falha como valor: um tipo soma com os casos sucesso e falha. A falha aparece na assinatura, o compilador força considerar os dois casos e a composição é uma operação ordinária (ver abaixo). O custo é verbosidade onde a falha não é tratada localmente, a necessidade de unificar o tipo de erro ao longo de uma cadeia, e a perda de rastreamento de pilha gratuito.

**Códigos de retorno e valores de erro** são o mecanismo mais antigo e provado em escala. Falham em três pontos: custo de um desvio em cada chamada, ergonomia ruim (o resultado útil precisa sair por parâmetro de saída ou par de retorno) e, principalmente, a verificação esquecida, que é silenciosa. Uma variante moderna os melhora tratando o erro como valor de primeira classe, que pode ser programado (acumular o primeiro erro, adiar a verificação), sem abandonar a explicitude.

**Valores sentinela** codificam falha dentro do domínio do resultado ("não encontrado" como índice negativo, texto vazio, nulo). São o pior dos mundos: invisíveis na assinatura, não obrigatórios e indistinguíveis de resultados legítimos em casos de borda. A ausência de valor como conceito legítimo tem tópico próprio: [Ausência de valor e nulos](./05-ausencia-de-valor-e-nulos.md).

**Pânico e aborto** encerram a unidade de execução e são os mecanismos adequados a defeitos: não tentam continuar sobre estado suspeito. O pânico, em geral, desenrola a pilha e executa a limpeza de cada função; o aborto encerra o processo de imediato, sem limpeza. Como a limpeza pode rodar durante um pânico, ela não deve supor invariantes íntegras. Só é aceitável quando a unidade de aborto é pequena e reiniciável (tarefa, processo isolado) e há supervisão. Ver [Fail fast, asserções e programação defensiva](./03-fail-fast-assercoes-e-programacao-defensiva.md).

**Composição de operações falíveis.** O problema: encadear N passos, cada um podendo falhar, sem testar a falha manualmente em cada linha e sem esconder o fluxo de erro. Duas soluções estruturais:

- **Exceções**: a composição é implícita (a falha pula tudo até um tratador). Ergonomia máxima, visibilidade mínima.
- **Resultado com encadeamento (modelo de duas trilhas)**: cada passo é um "desvio" que devolve sucesso ou falha. Operações `mapear` (aplica função pura ao sucesso), `encadear` (aplica passo falível ao sucesso) e curto-circuito (a falha pula os passos restantes) formam a "trilha de sucesso" e a "trilha de falha". Uma sintaxe de propagação (um operador que devolve a falha ao chamador e extrai o sucesso) dá a ergonomia das exceções mantendo a falha como valor explícito no tipo e no ponto de uso. Exigência: o tipo de falha deve ser o mesmo ao longo da cadeia, o que obriga a uma conversão de erro em cada fronteira de módulo.

O mesmo modelo de duas trilhas tem limites declarados pelo próprio autor: serve a **resultados de domínio esperados**, não a toda falha possível. Usá-lo para modelar toda falha de E/S, ou para reproduzir exceções com envelopes, aumenta o ruído sem ganho, porque exceções "vazam" de qualquer modo e o nível superior precisa tratá-las.

## Regras

1. **DEVE** separar por classe de falha antes de escolher o mecanismo: erro recuperável esperado usa canal explícito para o chamador (resultado, exceção verificada ou valor de erro); defeito usa aborto ou exceção não verificada que não se espera capturar localmente. Porque: misturar as classes num mesmo canal faz o chamador tratar defeito como se fosse recuperável, ou derrubar o sistema por entrada ruim.
2. **DEVE** adotar um mecanismo primário por camada e por fronteira e documentá-lo na convenção do projeto. Porque: duas convenções disputando o mesmo módulo obrigam o chamador a tratar as duas e geram lacunas (a falha escapa pelo canal que ninguém olhou).
3. **DEVE** tornar a falha esperada visível na assinatura quando o chamador tem ação possível e a falha é parte do contrato (parse de entrada, regra de negócio, recurso que pode não existir). Porque: quem não vê a falha no contrato não a trata, e a compilação deixa de ajudar.
4. **DEVE** tratar violação de pré-condição, invariante quebrada e estado impossível como defeito (aborto ou exceção não verificada), nunca como valor de retorno. Porque: o chamador não pode agir, e devolver erro convida a continuar sobre estado suspeito.
5. **DEVE** garantir que ignorar uma falha sinalizada por valor seja um ato explícito (consumo obrigatório do resultado, aviso do compilador por valor descartado, ou chamada marcada como "ignorar"). Porque: a verificação esquecida de código de retorno é a falha mais cara historicamente deste mecanismo, pois é silenciosa.
6. **DEVE** unificar o tipo de erro em cada cadeia de composição e converter na fronteira do módulo, não dentro dos passos. Porque: tipos de erro heterogêneos quebram o encadeamento e empurram o chamador a conhecer detalhes internos. Ver [Propagação, tradução e contexto](./07-propagacao-traducao-e-contexto-entre-camadas.md).
7. **DEVE** anexar às falhas recuperáveis os dados estruturados de que o chamador precisa para agir (campo, valor, quanto faltou), em vez de só texto. Porque: obrigar o chamador a interpretar mensagens é frágil e varia entre versões. Estrutura do erro: [Design de tipos, hierarquias e códigos de erro](./06-design-de-tipos-e-codigos-de-erro.md).
8. **DEVE** capturar exceções no ponto que tem contexto e ação útil; no restante, deixar propagar para o tratador de fronteira. Porque: captura sem ação vira engolimento. Ver [Pontos de tratamento e estratégias de recuperação](./08-pontos-de-tratamento-e-estrategias-de-recuperacao.md).
9. **DEVERIA** usar o tipo resultado para resultados de domínio esperados que o chamador deve decidir (rejeição de negócio, validação, conflito) e exceção ou aborto para o restante. Porque: é o ponto em que o compilador agrega valor e o ruído é pago uma só vez.
10. **DEVERIA** evitar exceções verificadas em APIs públicas largas e em interfaces de extensão; reservá-las, se o mecanismo existir, a falhas realmente recuperáveis pelo chamador imediato, com poucos tipos. Porque: o custo de versionamento e de agregação cresce com a distância entre quem lança e quem trata.
11. **DEVERIA** preferir um tipo que torne a pré-condição impossível de violar (tipo validado na construção) a verificá-la em cada função. Porque: a verificação acontece uma vez, na fronteira, e o restante do código não precisa mais tratar a falha.
12. **DEVERIA** diferir a verificação de erro em sequências de operações do mesmo objeto quando o objeto guarda o primeiro erro e ignora operações posteriores, com consulta única ao final. Porque: elimina repetição sem perder o erro; só vale se o ponto de verificação final é garantido e não importa quanto trabalho já foi feito.
13. **DEVERIA** capturar localmente, na mesma linha, apenas quando a exceção vem de uma biblioteca que não se controla e o fluxo exige tratamento imediato; converter para o mecanismo do módulo. Porque: impede que um canal estrangeiro atravesse a fronteira do módulo.
14. **EVITAR** usar exceção para fluxo normal de controle (término de laço, "não encontrado" esperado e frequente). Porque: obscurece a intenção, custa mais (captura de rastreamento) e transforma o caso rotineiro em evento excepcional.
15. **EVITAR** valor sentinela dentro do domínio do resultado. Porque: confunde-se com resultado legítimo e não obriga tratamento. Use ausência explícita ([Ausência de valor e nulos](./05-ausencia-de-valor-e-nulos.md)) ou resultado.
16. **EVITAR** modelar como resultado toda falha técnica possível (cada modo de falha de E/S, cada indisponibilidade). Porque: o chamador raramente distingue, o ruído é grande e o nível superior ainda precisa tratar as exceções restantes. Modele o que o domínio decide; o restante propaga como falha técnica.
17. **EVITAR** capturar o tipo mais genérico de falha e continuar (catch-all, "engolir e logar"). Porque: transforma defeito em estado corrompido silencioso; só se justifica em tratador de fronteira que registra e encerra a unidade de trabalho.
18. **EVITAR** que o mesmo erro seja ao mesmo tempo retornado e lançado, ou registrado em cada camada que o repassa. Porque: gera duplicidade de tratamento e de logs. Quem trata, registra uma vez ([Registro e agregação de erros](./20-registro-e-agregacao-de-erros.md)).

## Decisões

Escolha por tipo de erro:

| Se o erro é | Faça | Senão |
|---|---|---|
| Resultado de domínio esperado, que o chamador decide (rejeição de regra, conflito, validação) | Tipo resultado com casos de falha enumerados no tipo, ou exceção verificada se a linguagem a tem e o conjunto é pequeno | Exceção não verificada com tipo dedicado, se o chamador imediato raramente age e quase sempre repassa |
| Falha técnica de ambiente (rede, disco, tempo esgotado), transitória ou não | Exceção não verificada com tipo estruturado (transitória x permanente) ou resultado se a operação é de biblioteca de E/S com política de nova tentativa no chamador | Resultado apenas se o chamador tem ação por caso; evite um caso por modo de falha |
| Defeito (pré-condição violada, invariante quebrada, estado impossível) | Aborto da unidade de trabalho ou exceção não verificada tratada só na fronteira | Nunca resultado nem código de retorno |
| Ausência esperada de valor | Representação explícita de ausência | Resultado, se o chamador precisa saber o motivo |
| Esgotamento de recurso (memória, pilha) | Aborto, salvo operações marcadas como "pode falhar" por contrato | Exceção apenas se a operação foi desenhada para degradação graciosa |

Escolha por fronteira:

| Fronteira | Mecanismo recomendado | Observação |
|---|---|---|
| Dentro de um módulo coeso, fluxo local complexo | O mais simples localmente, inclusive exceção local que não cruza a fronteira do módulo | Exceção de uso interno não deve vazar |
| Entre módulos da mesma aplicação | Resultado para erros de domínio esperados; exceção não verificada para o restante | Converter o erro na fronteira |
| API pública de biblioteca | O mecanismo idiomático da linguagem do cliente | Interoperabilidade: chamadores que não entendem tipos soma preferem o idioma da linguagem |
| Fronteira de processo ou rede | Representação serializável da falha (código, categoria, dados), nunca exceção ou tipo da linguagem | Formato: [APIs e contratos](../apis-e-contratos/) |
| Fronteira de código assíncrono | Falha como valor da promessa, tarefa ou canal, com política explícita para falha não observada | [Erros em código assíncrono e concorrente](./10-erros-em-codigo-assincrono-e-concorrente.md) |
| Topo do processo ou da requisição | Tratador único que registra, traduz e encerra a unidade | Todo mecanismo termina aqui |

Escolha entre mecanismos quando a linguagem permite vários:

| Se | Faça | Senão |
|---|---|---|
| A linguagem tem tipo resultado e propagação por operador | Use-o para erros de domínio; reserve exceção e aborto para técnicos e defeitos | Use exceções com tipos nomeados e documente o contrato |
| A linguagem só tem códigos de retorno | Retorne um valor de erro de primeira classe e imponha verificação (marcação "uso obrigatório", análise estática) | Evite sentinelas |
| A linguagem tem exceções verificadas | Use-as só em fronteiras estreitas e estáveis, com poucos tipos | Prefira não verificadas com contrato em documentação |
| Código crítico de desempenho no caminho de falha frequente | Meça; falha frequente não é excepcional, use retorno por valor | Exceção para raridade |
| Há integração com código legado de outro mecanismo | Adaptador na fronteira que converte para o mecanismo do módulo | Não deixe o mecanismo legado atravessar |

> Nota (posição minoritária): parte dos praticantes rejeita exceções por completo, argumentando que o fluxo invisível é inaceitável (a revisão de código não revela onde o código pode sair) e que falha deve sempre voltar como valor verificado explicitamente. Outra corrente, também minoritária, considera exceções suficientes e vê o tipo resultado como ruído importado. A posição dominante na literatura recente é híbrida: erro de domínio esperado como valor, defeito como aborto, falha técnica como exceção tratada na fronteira. A mesma literatura registra que o código com exceções é difícil de escrever corretamente porque exige analisar cada subexpressão, e que isso pesa mais em linguagens onde qualquer ponto pode lançar.

> Nota (posição minoritária sobre exceções verificadas): uma posição defende que a ideia estava correta e que o problema foi de desenho de biblioteca (muitos tipos, declarações genéricas); outra, majoritária entre projetistas de linguagens recentes, defende que o contrato obrigatório de falha não escala e opta por tipo resultado, que dá a mesma visibilidade com composição melhor.

## Checklist

**Ao planejar**

- [ ] A convenção de sinalização do módulo está escrita (qual mecanismo para qual classe de erro).
- [ ] Cada operação pública tem classificada a sua lista de falhas esperadas (domínio) separada dos defeitos.
- [ ] Definido onde cada mecanismo termina: tratador de fronteira por requisição, por tarefa, por processo.
- [ ] Definida a conversão de erro em cada fronteira de módulo e de processo.
- [ ] Definido o tipo de erro unificado para cadeias de composição.
- [ ] Decidido o que é aborto e qual é a unidade reiniciável e a supervisão.
- [ ] Decidido como se lida com falhas de bibliotecas que usam outro mecanismo.

**Ao revisar**

- [ ] Nenhuma função devolve valor sentinela para falha.
- [ ] Nenhum valor de erro é descartado sem marca explícita.
- [ ] Nenhum bloco de captura vazio, catch-all que continua, ou declaração genérica de "pode lançar qualquer coisa".
- [ ] Exceção não é usada para fluxo normal.
- [ ] Defeitos não são devolvidos como resultado; resultados de domínio não são lançados como exceção.
- [ ] A falha é tratada uma vez, no ponto com contexto; não registrada em toda camada.
- [ ] Todo caminho de saída por falha libera recursos e preserva invariantes.
- [ ] O tipo de erro exposto na assinatura pública não revela detalhes internos (driver, biblioteca).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Função retorna -1, vazio ou nulo para "falhou" | Resultado ou ausência explícita, conforme o caso |
| Chamada cujo código de retorno nunca é lido | Tornar o descarte erro de compilação ou exigir marca de "ignorar" |
| `try { ... } catch (qualquer) { }` | Remover; tratar no ponto com contexto ou deixar propagar |
| Declaração "pode lançar qualquer falha" em toda assinatura | Reduzir a poucos tipos estáveis ou passar a não verificadas |
| Laço que termina pelo lançamento de exceção | Condição de término explícita |
| Pré-condição violada vira erro retornado e o chamador continua | Aborto ou exceção de defeito; corrigir o chamador |
| Resultado envolvendo exceções capturadas em todo ponto de E/S | Remover o envelope; propagar como falha técnica; modelar só o que o domínio decide |
| Tipo de erro diferente em cada passo, exigindo conversões manuais em cadeia | Unificar na fronteira e converter uma vez |
| Mesma falha lançada, capturada, registrada e relançada em cada camada | Um ponto de tratamento e um registro |
| Camada traduz exceção de baixo nível em exceção genérica sem causa | Traduzir para tipo do módulo preservando a causa |
| Dois mecanismos no mesmo módulo, escolhidos por preferência do autor | Convenção única por classe de erro |
| Tratador de fronteira ausente e a falha mata a unidade sem registro | Tratador único que registra e traduz |
| Falha frequente do caminho quente implementada com exceção | Retornar por valor e tratar como fluxo normal |

## Exemplo agnóstico

Convenção de uma aplicação com três classes de falha e três canais:

```
// Erro de domínio esperado: aparece no tipo
tipo ResultadoCobranca = Sucesso(Recibo) | Falha(MotivoCobranca)
tipo MotivoCobranca = SaldoInsuficiente(faltante) | CartaoExpirado | LimiteExcedido

funcao cobrar(pedido: PedidoValidado) -> ResultadoCobranca
  // pré-condição: pedido já validado na fronteira. Violação = defeito
  afirmar(pedido.total > 0)                 // defeito: aborta a unidade
  conta = repositorio.buscar(pedido.conta)  // falha técnica: pode lançar FalhaTecnica
  se conta.saldo < pedido.total
     retornar Falha(SaldoInsuficiente(pedido.total - conta.saldo))
  ...
  retornar Sucesso(recibo)

// Composição em duas trilhas, sem esconder a falha
funcao processar(entrada: Texto) -> Resultado<Recibo, ErroDoCaso>
  retornar interpretar(entrada)                    // Resultado<Pedido, ErroDeEntrada>
     .encadear(validar)                            // passo falível
     .mapear_erro(converter_para_ErroDoCaso)       // unifica o tipo uma vez
     .encadear(pedido => cobrar(pedido).mapear_erro(converter_para_ErroDoCaso))

// Topo da requisição: tratador único
funcao tratador_de_borda(requisicao)
  tentar
     r = processar(requisicao.corpo)
     responder(traduzir(r))                // domínio esperado -> resposta definida
  capturar FalhaTecnica e
     registrar(e, contexto); responder(erro_interno_sem_detalhes)
  // defeito (afirmação falhou) encerra a unidade; supervisor reinicia
```

Variante de erro como valor com verificação adiada, para sequências de escrita:

```
objeto EscritorComErro
  campo destino; campo erro = nenhum
  metodo escrever(bytes)
     se erro != nenhum  retornar          // ignora após o primeiro erro
     erro = destino.escrever(bytes)
// uso: n escritas, uma única verificação ao final
w = EscritorComErro(destino); w.escrever(a); w.escrever(b); w.escrever(c)
se w.erro != nenhum  tratar(w.erro)
```

## Referências

**Livros**

- Joshua Bloch, *Effective Java*, capítulo sobre exceções (itens sobre exceções só para condições excepcionais, verificadas para condições recuperáveis e de execução para erros de programação, e sobre evitar o uso desnecessário de verificadas) — (não aberto: citado por conhecimento consolidado) — embasa: separação recuperável x defeito, regra de usar verificadas só quando o chamador pode agir, dados estruturados de captura da falha. Confirmado de forma independente por https://doc.rust-lang.org/book/ch09-03-to-panic-or-not-to-panic.html e por https://fsharpforfunandprofit.com/posts/against-railway-oriented-programming/.
- Scott Wlaschin, *Domain Modeling Made Functional*, capítulo sobre tratamento de erros — (não aberto: citado por conhecimento consolidado) — embasa: resultados de domínio esperados como tipo, separação entre erro de domínio, pânico e erro de infraestrutura. Confirmado pelo artigo do mesmo autor abaixo.

**Artigos/papers**

- Garcia, Rubira, Romanovsky e Xu, "A comparative study of exception handling mechanisms for building dependable object-oriented software", Journal of Systems and Software 59(2), 2001 — (não aberto: a página de registro não carregou e o texto não foi lido; só o resumo de busca) — embasa apenas a existência do estudo comparativo de mecanismos de exceção em várias linguagens; nenhuma regra deste tópico depende dele.

**Blogs**

- Joe Duffy, "The Error Model" — https://joeduffyblog.com/2016/02/07/the-error-model/ — embasa: separação entre erro recuperável e defeito, aborto para defeitos, crítica a códigos de retorno (verificação esquecida) e a exceções verificadas e não verificadas, contratos de pré-condição, custos de desempenho.
- Scott Wlaschin, "Railway Oriented Programming" — https://fsharpforfunandprofit.com/posts/recipe-part2/ — embasa: modelo de duas trilhas, `mapear`, `encadear`, curto-circuito, tipo de falha único na cadeia, advertência contra extremos.
- Scott Wlaschin, "Against Railway-Oriented Programming" — https://fsharpforfunandprofit.com/posts/against-railway-oriented-programming/ — embasa: limites do tipo resultado, três classes de erro (domínio, pânico, infraestrutura), exceção local em lógica privada complexa, não modelar toda falha de E/S.
- Rob Pike, "Errors are values" — https://go.dev/blog/errors-are-values — embasa: erro como valor programável, verificação adiada com escritor que guarda o primeiro erro, regra de que o erro ainda deve ser verificado.
- Joel Spolsky, "Exceptions" — https://www.joelonsoftware.com/2003/10/13/13/ — embasa: posição minoritária contra exceções (fluxo invisível, pontos de saída ocultos) e preferência por valores de erro explícitos.
- Raymond Chen, "Cleaner, more elegant, and harder to recognize" — https://devblogs.microsoft.com/oldnewthing/20050114-00/?p=36693 — embasa: código com exceções errado é difícil de distinguir do correto; erro por código esquecido é mais fácil de achar.
- Anders Hejlsberg, "The Trouble with Checked Exceptions" (entrevista) — https://www.artima.com/articles/the-trouble-with-checked-exceptions — embasa: crítica às exceções verificadas (versionamento, agregação, declarações genéricas, captura vazia) e o princípio de tratar no topo e limpar localmente.

**Sites/guias de referência**

- The Rust Programming Language, "Error Handling" — https://doc.rust-lang.org/book/ch09-00-error-handling.html — embasa: separação entre recuperável (tipo resultado) e irrecuperável (pânico).
- The Rust Programming Language, "Unrecoverable Errors with panic!" — https://doc.rust-lang.org/book/ch09-01-unrecoverable-errors-with-panic.html — embasa: pânico desenrola a pilha com limpeza por padrão; abortar sem limpeza é a alternativa.
- The Rust Programming Language, "To panic! or Not to panic!" — https://doc.rust-lang.org/book/ch09-03-to-panic-or-not-to-panic.html — embasa: padrão resultado, pânico para violação de contrato e invariante, validade codificada em tipos.
- The Rust Programming Language, "Recoverable Errors with Result" — https://doc.rust-lang.org/book/ch09-02-recoverable-errors-with-result.html — embasa: operador de propagação, conversão automática de erro na fronteira, tipo de erro unificado.
- The Go Blog, "Error handling and Go" — https://go.dev/blog/error-handling-and-go — embasa: erro como interface, tipos de erro com dados estruturados, centralização do tratamento.
