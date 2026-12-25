---
assunto: erros-e-validacao
topico: reducao-de-casos-de-erro-por-design
resumo: "Eliminar casos de erro em vez de tratá-los: redefinir semântica, mascarar em nível baixo, agregar o tratamento, tornar estados inválidos irrepresentáveis e desenhar interfaces difíceis de usar errado, sem esconder falhas reais."
quando_ler: "ao desenhar a interface de um módulo ou operação nova, ao notar que muitos chamadores repetem o mesmo tratamento de erro, ou ao revisar uma lista de erros declarados que ninguém sabe tratar"
relacionados: [erros-e-validacao/03-fail-fast-assercoes-e-programacao-defensiva, erros-e-validacao/04-mecanismos-de-sinalizacao-de-erros, erros-e-validacao/05-ausencia-de-valor-e-nulos, erros-e-validacao/06-design-de-tipos-e-codigos-de-erro, erros-e-validacao/08-pontos-de-tratamento-e-estrategias-de-recuperacao, erros-e-validacao/11-falha-parcial-em-operacoes-em-lote, erros-e-validacao/13-validacao-de-forma-e-parsing-na-fronteira, erros-e-validacao/15-validacao-semantica-e-regras-de-negocio, erros-e-validacao/23-antipadroes-e-criterios-de-escolha-em-erros-e-validacao, design-de-codigo, resiliencia-e-tolerancia-a-falhas]
---
# Redução de casos de erro por design

## Conceitos

**Ideia central.** Tratar erro é a parte mais cara e menos testada do código. Lançar ou devolver um erro é fácil; decidir o que fazer com ele é difícil. Muitas vezes o autor da operação passa o problema adiante e o chamador também não sabe resolvê-lo. A técnica deste tópico é **reduzir o número de situações que precisam ser tratadas**, em vez de melhorar a forma de tratá-las. Cada caso de erro que deixa de existir elimina código de detecção, código de tratamento, testes do caminho raro e documentação.

**Custo de um caso de erro exposto.** Cada condição de erro que faz parte da interface de um módulo:

- aumenta a interface (o módulo fica mais "raso": mais coisas a saber para pouco serviço entregue);
- obriga cada chamador a decidir o que fazer, normalmente o mesmo que os demais (repetição);
- cria um caminho de execução raramente exercitado, logo propenso a defeitos quando finalmente roda;
- pode gerar novos erros dentro do próprio tratamento (reenvio que duplica, limpeza que falha);
- compromete evolução: remover um caso de erro da interface é mudança incompatível.

**As quatro técnicas de eliminação** (em ordem de preferência, da mais forte para a mais fraca):

1. **Redefinir a semântica** para que a condição deixe de ser erro. A operação passa a garantir um *estado final*, não a executar uma *transição*. Exemplo: "garantir que o item não existe" em vez de "remover o item" (se já não existe, o objetivo está cumprido). Operações definidas assim são idempotentes por construção (o conceito de idempotência como mecanismo de resiliência está em [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/)).
2. **Mascarar** a condição em nível baixo: o módulo que está perto do problema detecta e resolve (retentativa, reconexão, reordenação), e as camadas acima nunca veem o erro. Só é legítimo se a recuperação for completa e nenhuma informação relevante para quem chama for perdida.
3. **Agregar** o tratamento: muitas condições de erro propagam até um único ponto que as traduz de forma uniforme (por exemplo, o ponto de entrada de uma requisição converte qualquer falha de "parâmetro ausente" em resposta de erro do cliente). Cada ponto de chamada deixa de ter tratamento próprio. Detalhes de onde ficam esses pontos: [pontos de tratamento e estratégias de recuperação](./08-pontos-de-tratamento-e-estrategias-de-recuperacao.md).
4. **Falhar de vez** ("crash"): para condições que não valem o custo de tratar e que não têm recuperação útil (memória esgotada, invariante interna violada), imprimir diagnóstico e abortar é a solução mais simples. Não vale quando o sistema precisa sobreviver à condição (armazenamento replicado que deve recuperar dados). Ver [fail fast](./03-fail-fast-assercoes-e-programacao-defensiva.md).

**Eliminação pelo sistema de tipos e pela interface.** Complementa as quatro técnicas: em vez de decidir o que fazer com um dado ou uso inválido, torná-lo **impossível de expressar**.

- **Estados inválidos irrepresentáveis.** Modelar os dados de modo que apenas combinações válidas possam ser construídas. Um registro com um rótulo de estado e vários campos opcionais admite combinações absurdas (rótulo "conectando" com identificador de sessão, rótulo "desconectado" sem data). Trocar por uma união de casos, cada um com só os campos que lhe cabem e todos obrigatórios, remove essas combinações e as verificações que as guardariam.
- **Analisar em vez de validar** ("parse, don't validate"). Validar verifica e descarta o que aprendeu (retorna "ok"); analisar verifica e devolve um tipo mais preciso que *carrega* a garantia. Uma função que só funciona para listas não vazias deve receber um tipo "lista não vazia", não uma lista comum seguida de teste. A verificação ocorre uma vez, na fronteira ([validação de forma e parsing na fronteira](./13-validacao-de-forma-e-parsing-na-fronteira.md)); o interior opera sobre tipos que já provam a propriedade e não precisa de ramos de erro para ela.
- **Fortalecer a entrada, não enfraquecer a saída.** Para tornar total uma função parcial há dois caminhos: (a) enfraquecer a saída (devolver "talvez valor"), o que obriga todos os chamadores a tratar um caso que eles sabem impossível; (b) fortalecer a entrada (exigir um tipo que exclui o caso). A segunda é superior: se a garantia for perdida depois, o compilador acusa; a primeira esconde o problema. A versão fraca sempre pode ser obtida da forte, nunca o contrário.
- **Interface fácil de usar, difícil de usar errado.** Tarefas simples devem ser simples, tarefas complexas possíveis, e usos errados impossíveis ou ao menos difíceis. Meios: falhar o mais cedo possível (de preferência em compilação), não exigir do chamador o que a biblioteca pode fazer, devolver coleção vazia em vez de ausência, usar tipos específicos em vez de textos genéricos, evitar parâmetros consecutivos do mesmo tipo (trocáveis), manter a mesma ordem de parâmetros em operações irmãs.
- **Valores padrão seguros.** Opções omitidas devem produzir o comportamento mais seguro e menos surpreendente, de modo que o caso "não configurei nada" não seja um caso de erro.

**Fronteira com outros tópicos.** Modelagem com tipos e invariantes em profundidade e design geral de interfaces de módulos são tratados em [design de código](../design-de-codigo/); aqui entram apenas como ferramentas para reduzir erros. Ausência de valor: [ausência de valor e nulos](./05-ausencia-de-valor-e-nulos.md). Mecanismos de sinalização que restam depois da redução: [mecanismos de sinalização](./04-mecanismos-de-sinalizacao-de-erros.md).

**Limite.** Redefinir o erro para fora de existência só é correto quando a condição, de fato, **não é falha para o objetivo do chamador**. Se o chamador precisa saber (o arquivo "não existia" era um sinal de bug de configuração, a leitura estava fora do intervalo por erro de cálculo), esconder a condição transforma erro barulhento em defeito silencioso. A meta é eliminar *não-erros* modelados como erros, jamais engolir erros reais.

## Regras

1. **DEVE** perguntar, para cada condição de erro que uma operação nova expõe, "o chamador conseguiria fazer algo útil com isto?". Se a resposta for "não" ou "o mesmo que todos fariam", redefinir, mascarar ou agregar. Porque: erro sem tratamento útil só transfere o problema.
2. **DEVE** definir operações pelo estado final desejado quando o objetivo do chamador é esse estado (garantir ausência, garantir presença, definir valor). Porque: se o estado já vale, nada falhou, e a operação fica idempotente de graça.
3. **DEVE** preferir tornar o estado inválido irrepresentável a validá-lo em cada uso, quando as combinações válidas forem enumeráveis. Porque: a regra vira tipo, é verificada pelo compilador e mudanças de regra quebram a compilação onde há impacto.
4. **DEVE** concentrar a verificação de uma propriedade em um ponto (fronteira ou construtor) e devolver um tipo que prove a propriedade. Porque: validar sem registrar o resultado obriga todo código seguinte a reverificar ou a supor.
5. **DEVE** mascarar um erro em nível baixo somente se a recuperação for completa e nenhuma informação necessária ao chamador for perdida. Porque: mascaramento parcial mantém o erro, só que invisível.
6. **DEVE** tornar observáveis (métrica, registro) os eventos mascarados que indicam degradação (retentativas repetidas, dados clampados, valores substituídos por padrão). Porque: o chamador deixa de ver o erro, mas a operação ainda precisa vê-lo. Ver [registro e agregação de erros](./20-registro-e-agregacao-de-erros.md).
7. **DEVE** manter na interface qualquer condição que o chamador precise conhecer para construir comportamento robusto, mesmo que "incomode". Porque: um módulo que esconde tudo impede quem o usa de decidir (por exemplo, se esperar, abortar ou usar alternativa).
8. **DEVERIA** fortalecer o tipo de entrada em vez de enfraquecer o tipo de saída para tornar total uma função parcial. Porque: devolver "talvez valor" para um caso impossível cria tratamento morto que apodrece.
9. **DEVERIA** agregar o tratamento quando a mesma resposta serve a vários pontos de chamada e o erro propaga vários níveis (condições de requisição inválida, falhas de dependência convertidas em resposta padrão). Porque: um único ponto é testável e consistente; N pontos divergem.
10. **DEVERIA** devolver coleção vazia (e não "ausente") para "nenhum resultado" e usar objeto nulo/vazio para casos especiais frequentes (seleção vazia, desconto nenhum). Porque: remove ramos especiais de todos os chamadores.
11. **DEVERIA** usar tipos específicos de domínio (identificador, quantia, endereço de contato) em vez de texto ou número genérico, e distinguir tipos de unidade diferentes. Porque: troca de argumentos e unidades vira erro de compilação, não incidente.
12. **DEVERIA** escolher valores padrão que sejam seguros, que não abram acesso e não destruam dados, e documentá-los como parte do contrato. Porque: o padrão é o caminho mais usado; se for perigoso, o uso mais comum é o erro.
13. **DEVERIA** reservar exceções/erros para condições realmente excepcionais, não para o fluxo normal esperado do método. Porque: erro para caso comum empurra clientes a usar exceção como controle de fluxo (código ilegível, lento, com falhas).
14. **EVITAR** declarar na interface erros que o chamador não pode tratar nem prevenir (esgotamento de recurso interno, violação de invariante). Porque: aumenta a interface sem benefício; essas condições vão para falha total ou para o ponto agregador.
15. **EVITAR** redefinir semântica de modo que dados sejam perdidos ou truncados sem aviso quando isso mudar o significado do resultado (valor clampado que o chamador toma por exato). Porque: o chamador não pode distinguir "resultado correto" de "resultado ajustado".
16. **EVITAR** substituir silenciosamente entrada inválida por padrão quando a entrada veio de um ser humano ou de outro sistema e o erro indica defeito do emissor. Porque: o defeito não é corrigido e se propaga em silêncio. Aqui a condição é erro real; ver [rigor, tolerância e normalização](./14-rigor-tolerancia-e-normalizacao-de-entrada.md).
17. **EVITAR** modelar com tipos invariantes cuja codificação custe mais que o benefício (reestruturar o sistema inteiro para eliminar uma única verificação). Porque: nem toda invariante compensa; nesses casos tratar com cuidado, documentar e verificar em asserção basta.
18. **EVITAR** promover qualquer erro pequeno a falha total do processo quando o erro é frequente. Porque: a promoção reaproveita um único caminho de recuperação, mas só é barata para erros raros.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A operação visa um estado final e a condição "já está no estado" é comum | Redefinir como "garantir estado" e retornar sucesso | Manter a transição e o erro, pois o chamador precisa distinguir |
| Intervalo/índice fora dos limites e o chamador só quer "o que existir" | Ajustar ao intervalo válido (documentado) e devolver resultado possivelmente vazio | Se índice errado indica bug do chamador, falhar rápido |
| Falha transitória de infraestrutura com recuperação completa e barata (perda, reordenação) | Mascarar em nível baixo, com limite de tentativas e observabilidade | Se a espera pode ser ilimitada e o chamador precisa decidir (prazo), expor erro com tempo-limite |
| Mesma tradução de erro repetida em N chamadores | Agregar em um ponto único acima e deixar propagar | Se os chamadores respondem de forma diferente, tratar localmente |
| Dado com combinações válidas enumeráveis | Tipo-soma/união com campos obrigatórios por caso | Se as regras dependem de estado externo mutável, validar semanticamente ([validação semântica](./15-validacao-semantica-e-regras-de-negocio.md)) |
| Propriedade verificável uma única vez na fronteira (não vazio, formato, faixa) | Tipo refinado com construtor que verifica (devolve erro ou valor do tipo) | Se o tipo preciso for impraticável, tipo abstrato com construtor inteligente |
| Função parcial usada em muitos lugares | Fortalecer o parâmetro | Se o caso é raro e local, tratar e documentar a invariante |
| Muitos resultados "nenhum" com tratamento especial | Coleção vazia ou objeto de caso especial | Se "ausente" tem significado distinto de "vazio", tipo explícito ([ausência de valor](./05-ausencia-de-valor-e-nulos.md)) |
| Condição irrecuperável e sem valor para o chamador | Falhar de vez com diagnóstico | Se o sistema precisa sobreviver (replicação, serviço de longa duração), isolar e recuperar |
| Eliminação esconderia informação que o chamador usa para decidir | Manter o erro na interface | — |
| Lote com itens que falham independentemente | Resultado por item, não aborto global ([falha parcial em lote](./11-falha-parcial-em-operacoes-em-lote.md)) | Se o lote é atômico, falha total |

> Nota (posição minoritária): parte da literatura de tipos defende que "tornar ilegais estados irrepresentáveis" deve ser levado ao máximo, inclusive com tipos dependentes e provas, enquanto autores de design de interface orientado a profundidade de módulo advertem que codificar toda regra em tipos eleva a complexidade da interface. A posição adotada aqui é intermediária: usar tipos quando o ganho (regra explícita, quebra de compilação ao mudar) superar o custo de codificação, e usar asserção documentada nos demais casos.

> Nota (posição minoritária): há quem trate a redefinição de semântica (por exemplo, clampar índices) como perigosa por mascarar bugs do chamador. A posição dominante na fonte principal é redefinir quando o resultado "tolerante" é o que o chamador quer na maioria dos usos, e mostrar a limitação (documentar, observar) quando não for. Diferenciar *não-erro* de *erro real* é o critério.

## Checklist

**Ao planejar**

- [ ] Para cada erro previsto na interface do módulo, existe uma ação útil que o chamador pode tomar? Se não, foi eliminado, mascarado ou agregado?
- [ ] A operação está formulada como objetivo (estado final) ou como transição frágil?
- [ ] Quais combinações de campos são válidas? Existe tipo que só permita essas?
- [ ] A verificação de cada propriedade acontece uma vez, em um ponto, e o resultado é carregado no tipo?
- [ ] Os valores padrão são seguros? O que acontece se o chamador não configurar nada?
- [ ] Parâmetros consecutivos do mesmo tipo são trocáveis? Há tipo específico possível?
- [ ] Onde ficam os pontos agregadores, e quais condições chegam a eles?
- [ ] Quais condições mascaradas precisam de métrica e alarme?

**Ao revisar**

- [ ] Algum erro mascarado muda o significado do resultado sem o chamador saber?
- [ ] Algum erro de entrada externa foi trocado por padrão silencioso?
- [ ] Há "talvez valor" cuja ausência é, na verdade, impossível? Dá para fortalecer a entrada?
- [ ] Existem ramos "isto nunca acontece" que tipos poderiam excluir?
- [ ] Houve aumento de erros declarados sem ação possível do chamador?
- [ ] A lista de erros de cada operação ficou menor que antes, ou pelo menos justificada?
- [ ] Existe teste para o comportamento redefinido (já está no estado, fora do intervalo, vazio)?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Todo chamador de "remover" embrulha a chamada em tratamento para ignorar "não existe" | Redefinir como "garantir ausência" |
| Operação devolve "talvez valor" e todos os chamadores fazem a mesma coisa (abortar, "impossível") | Fortalecer o tipo de entrada para excluir o caso |
| Registro com rótulo de estado e vários campos opcionais, e verificações "se estado X então campo Y existe" espalhadas | União de casos com campos obrigatórios por caso |
| Função que apenas verifica e devolve nada (ou booleano), com o dado original seguindo adiante | Função que analisa e devolve o tipo refinado |
| Verificações da mesma propriedade repetidas em várias camadas ("verificação em espingarda") | Analisar na fronteira; interior opera sobre o tipo refinado |
| Retentativa em loop sem limite e sem métrica dentro de biblioteca de rede, aplicações travam sem diagnóstico | Mascarar com limite, tempo-limite exposto e observabilidade |
| Módulo "mascara" tudo e o chamador não consegue construir política (esperar × desistir) | Expor as condições que o chamador usa para decidir |
| Valor clampado/truncado devolvido como se fosse exato; relatório numérico errado sem sinal | Sinalizar o ajuste (campo, contagem) ou manter o erro |
| Entrada vinda de usuário ou sistema externo corrigida em silêncio para um padrão | Tratar como erro de validação e relatar ([acumulação e relato](./16-acumulacao-e-relato-de-erros-de-validacao.md)) |
| Cada chamada tem o próprio tratamento duplicado para "parâmetro ausente" | Agregar em um ponto de entrada |
| Valor padrão inseguro (abre acesso, apaga dados, desliga verificação) | Padrão seguro e escolha explícita para o perigoso |
| Dezenas de erros declarados por operação, nenhum tratado de modo distinto | Reduzir o conjunto: eliminar, agrupar por ação do chamador |
| Reestruturação de todo o código para eliminar uma única asserção impossível | Documentar a invariante, manter asserção, seguir em frente |
| Muitos "se for vazio/nenhum" nos chamadores | Coleção vazia ou objeto de caso especial |

## Exemplo agnóstico

```
// 1) Redefinir semântica: "garantir ausência"
// Antes: lança erro se o item não existe
operação remover(chave):
    se não existe(chave): erro(NaoEncontrado)
    apagar(chave)

// Depois: o objetivo do chamador é "não existir"
operação garantir_ausente(chave):
    apagar_se_existir(chave)       // sucesso nos dois casos

// 2) Ajuste de intervalo definido na semântica
operação fatia(texto, inicio, fim):
    i = limitar(inicio, 0, tamanho(texto))
    f = limitar(fim,    i, tamanho(texto))
    retorna texto[i..f]            // pode ser vazio; nunca erro de índice

// 3) Estado inválido irrepresentável
// Ruim: combinações absurdas possíveis
registro Conexao:
    estado: texto
    id_sessao: opcional
    iniciada_em: opcional
    desconectada_em: opcional

// Bom: cada caso carrega só o que lhe pertence
união EstadoConexao:
    Conectando(iniciada_em)
    Conectada(id_sessao, ultimo_ping: opcional)
    Desconectada(desconectada_em)

registro Conexao:
    servidor: Endereco
    estado: EstadoConexao

// 4) Analisar em vez de validar
tipo ListaNaoVazia = (cabeca, cauda)

função analisar_nao_vazia(lista) -> Resultado<ListaNaoVazia>:
    se vazia(lista): retorna Erro("lista vazia")
    retorna Ok((primeiro(lista), resto(lista)))

// Interior: sem ramo de erro, a garantia está no tipo
função primeiro_item(l: ListaNaoVazia) -> Item:
    retorna l.cabeca

// 5) Fronteira: analisa uma vez, o resto confia no tipo
função tratar_requisicao(bruto):
    dados = analisar_requisicao(bruto)       // todas as falhas de forma aqui
    se dados é Erro: retorna resposta_cliente(dados)
    retorna executar(dados.valor)            // sem revalidar

// 6) Agregação: um ponto converte falhas conhecidas
despachante(requisicao):
    tente:
        retorna rota(requisicao)             // rotas deixam propagar
    capture ErroDeRequisicao como e:
        retorna resposta(e.codigo_cliente, e.mensagem)
    capture Inesperado como e:
        registrar(e); retorna resposta(500_generico)

// 7) Mascaramento com limite e observabilidade
função enviar_confiavel(msg):
    para tentativa em 1..MAX:
        r = enviar(msg, id = msg.id)     // mesmo id em toda tentativa: o destino descarta repetição
        se r é ok: retorna
        se r é falha permanente: erro(EnvioRecusado, causa = r)      // repetir não muda
        metrica("retentativa")
        se tentativa < MAX: esperar(espera_crescente_com_variacao(tentativa))
    erro(EntregaNaoConfirmada(msg.id))   // pode ter chegado: o chamador persiste e reenvia com o mesmo id
// sem id que o destino use para descartar repetidos, a recuperação não é completa e não se mascara (regra 5);
// espera e limites: ver resiliência, retentativas e idempotência

// 8) Interface difícil de usar errado
// Ruim: criar_ordem(texto, numero, numero)  // quantia/limite trocáveis
// Bom:  criar_ordem(Produto, Quantia, Preco)
// Padrão seguro: modo_de_acesso = somente_leitura
```

## Referências

**Livros**

- John Ousterhout, *A Philosophy of Software Design*, cap. 10 "Define Errors Out of Existence" (seções sobre exceções demais, redefinir semântica, mascarar, agregar, falhar de vez, casos especiais e quando exagerar) — (não aberto: citado por conhecimento consolidado; confirmado pelo resumo da estratégia no wiki abaixo) — embasa: as quatro técnicas de eliminação, o custo de erros expostos e o limite da abordagem.
- Scott Wlaschin, *Domain Modeling Made Functional*, caps. "Domain Modeling with Types", "Integrity and Consistency in the Domain" e "Implementation: Working with Errors" — https://pragprog.com/titles/swdddf/domain-modeling-made-functional/ — embasa: tipos restritos, invariantes no sistema de tipos, resultados explícitos (apenas a página da editora foi aberta, com descrição e sumário).
- Joshua Bloch, *Effective Java*, itens sobre desenho de assinaturas, uso de exceções apenas para condições excepcionais e retorno de vazio no lugar de nulo — (não aberto: citado por conhecimento consolidado; as mesmas recomendações foram confirmadas no artigo de Bloch abaixo) — embasa: interface difícil de usar errado, coleção vazia, exceção só para o excepcional.

**Artigos/papers**

- Joshua Bloch, "API Design Joshua Bloch" (InfoQ) — https://www.infoq.com/articles/API-Design-Joshua-Bloch — embasa: "fácil de usar, difícil de usar errado", falhar cedo, retornar vazio em vez de nulo, parâmetros trocáveis, tipos específicos.

**Blogs**

- Yaron Minsky (Jane Street), "Effective ML Revisited" — https://blog.janestreet.com/effective-ml-revisited/ — embasa: tornar estados ilegais irrepresentáveis (exemplo de conexão com campos por estado).
- Alexis King, "Parse, don't validate" — https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/ — embasa: analisar em vez de validar, fortalecer entrada em vez de enfraquecer saída, análise "em espingarda", limite de custo-benefício das invariantes.
- Scott Wlaschin, "Designing with types: Making illegal states unrepresentable" — https://fsharpforfunandprofit.com/posts/designing-with-types-making-illegal-states-unrepresentable/ — embasa: modelagem de regra de negócio como união de casos, ganho de documentação e de detecção de mudança.

**Sites/guias de referência**

- Tcl Wiki, "Define Errors Out of Existence" — https://wiki.tcl-lang.org/page/Define+Errors+Out+of+Existence — embasa: resumo da estratégia, exemplos de operações que não falham em casos-limite e as ressalvas (erros escondidos, bugs que passam despercebidos, perda de dados).
