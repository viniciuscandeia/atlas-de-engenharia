---
assunto: erros-e-validacao
topico: fundamentos-de-validacao-e-camadas
resumo: "Modelo geral de validação: níveis sucessivos do mais barato ao mais caro, responsabilidade de cada camada, fronteiras de confiança, revalidação e a diferença entre validar entrada e proteger invariante."
quando_ler: "ao projetar onde e em que ordem validar dados em um sistema novo, ao decidir em qual camada uma regra vive, ou ao revisar código com checagens repetidas ou ausentes"
relacionados: [erros-e-validacao/01-fundamentos-de-erros-e-validacao, erros-e-validacao/03-fail-fast-assercoes-e-programacao-defensiva, erros-e-validacao/13-validacao-de-forma-e-parsing-na-fronteira, erros-e-validacao/14-rigor-tolerancia-e-normalizacao-de-entrada, erros-e-validacao/15-validacao-semantica-e-regras-de-negocio, erros-e-validacao/16-acumulacao-e-relato-de-erros-de-validacao, erros-e-validacao/17-consistencia-de-regras-entre-cliente-servidor-e-armazenamento, erros-e-validacao/18-validacao-de-entradas-que-nao-sao-requisicoes, seguranca-por-design, banco-de-dados]
---
# Fundamentos de validação: tipos, camadas e responsabilidades

## Conceitos

**Validação** é a verificação de que um dado satisfaz condições exigidas antes de ele ser usado. O problema que ela resolve: código que recebe dado inesperado se comporta de forma indefinida (falha longe da causa, corrompe estado, gasta recurso em excesso). Validar é decidir, em um ponto definido, o que o sistema aceita e rejeitar o restante com um erro claro.

**Níveis de validação.** Cada nível responde a uma pergunta diferente, tem custo diferente e exige informação diferente:

| Nível | Pergunta | Informação necessária | Custo |
|---|---|---|---|
| 1. Origem | Quem enviou? Pode enviar? | Identidade, rede, credencial | Muito baixo |
| 2. Tamanho | Cabe nos limites? | Só o comprimento/contagem | Muito baixo |
| 3. Léxico | Os caracteres e a codificação são permitidos? | O próprio valor | Baixo |
| 4. Sintaxe | A estrutura e o formato estão corretos? | O próprio valor e a gramática | Médio |
| 5. Semântica | O valor faz sentido para o domínio e para esta operação? | Modelo de domínio; às vezes outros campos | Médio a alto |
| 6. Regra dependente de estado | A operação é permitida agora, dado o estado armazenado? | Leitura de estado externo (banco, outro serviço) | Alto |

Os níveis 3 e 4 juntos formam a **validação de forma**; 5 e 6 formam a **validação de significado**. A regra de ordenação: cada nível barato protege os caros que vêm depois. Um limite de tamanho evita que um analisador sintático consuma memória sem limite; uma checagem sintática evita uma consulta ao banco com valor impossível.

**Camadas e o que cada uma valida.**

| Camada | Valida | Não valida |
|---|---|---|
| Borda (entrada do sistema: rota, consumidor de mensagem, leitor de arquivo) | Origem, tamanho total, decodificação, forma (léxico e sintaxe), presença de campos obrigatórios; converte texto cru em tipos precisos | Regra de negócio |
| Aplicação (casos de uso, orquestração) | Autorização da operação, pré-condições do caso de uso, regras que cruzam várias entidades ou exigem leitura de estado; traduz falha em erro de contrato | Formato de campo já tipado na borda |
| Domínio (entidades, valores, agregados) | Invariantes: condições que sempre valem para o objeto, independentemente de quem o usa | Formato de transporte, autenticação |
| Armazenamento | Última barreira declarativa: unicidade, referência, nulidade, faixa (ver [banco-de-dados](../banco-de-dados/INDICE.md)) | Mensagem amigável ao usuário |

**Fronteira de confiança** é a linha onde dados passam de uma origem que o sistema não controla para uma região que ele controla. Tudo que cruza a fronteira é não confiável até ser verificado: requisição de cliente, mensagem de fila, resposta de outro serviço, arquivo, configuração, registro lido de armazenamento escrito por outro sistema. Dentro da região confiável, o código opera sobre dados já verificados e **pode assumir** as propriedades que a verificação estabeleceu. Fronteiras existem também entre componentes internos quando equipes ou ciclos de implantação diferem: um serviço interno não deve presumir que o chamador interno sempre envia dado válido, se o contrato não o garante.

**Parsear em vez de apenas validar.** Validar devolve "ok/erro" e descarta o que foi aprendido; o chamador continua com o tipo impreciso e precisa confiar que a checagem ocorreu (ou repeti-la). Parsear devolve um valor de tipo mais preciso (por exemplo, "e-mail" em vez de texto, "lista não vazia" em vez de lista) e o tipo carrega a prova adiante. Nesse modelo, o sistema tem uma fase de parsing na borda e uma região interna que só manipula tipos precisos; a revalidação interna deixa de ser necessária por construção. O antipadrão oposto é o *shotgun parsing*: checagens espalhadas pelo código de processamento, de modo que o programa pode já ter agido sobre parte da entrada quando descobre que outra parte é inválida, e é difícil saber quais casos foram de fato checados. Ver [13-validacao-de-forma-e-parsing-na-fronteira](./13-validacao-de-forma-e-parsing-na-fronteira.md).

**Validação de entrada versus invariante.** São conceitos próximos que respondem a perguntas diferentes:

- *Validação de entrada* decide se **este dado recebido** pode ser aceito. Seu objeto é a requisição, a mensagem, o campo. Ela falha com um erro endereçado a quem enviou. Pode variar por contexto (um mesmo valor é aceito em uma operação e rejeitado em outra).
- *Invariante* é uma condição que **o objeto do modelo garante sobre si mesmo em todo instante**. Seu objeto é o estado. Ela falha quando o código interno tenta levar o objeto a um estado impossível, o que indica defeito do chamador, não má entrada do usuário. Vale em qualquer caminho de criação ou alteração, inclusive os que não passam pela borda (migração, tarefa agendada, outro caso de uso).

A mesma regra de negócio costuma aparecer nas duas formas: na camada de aplicação como validação de entrada (para devolver erro útil ao remetente), no domínio como invariante (para que o objeto nunca exista inválido). Quem valida a entrada não protege a invariante, porque outro caminho de código pode construir o objeto sem passar pela validação; e quem só protege a invariante entrega ao remetente uma falha genérica de programação. Detalhes de modelagem de agregados: ver [Invariantes de agregados e modelagem tática](../arquitetura-e-estilos/) e [design-de-codigo](../design-de-codigo/). Validação como defesa contra ataque e injeção: ver [seguranca-por-design](../seguranca-por-design/); aqui ela é tratada só como requisito de correção.

**Validação única versus revalidação.** Validar uma vez, na fronteira, e carregar a prova no tipo é a regra. Revalidar é justificado quando (a) cruza-se nova fronteira de confiança, (b) o dado pode ter mudado (estado lido mais cedo e usado depois), (c) a checagem depende de estado concorrente (verificar e agir precisam ser atômicos, ver [15-validacao-semantica-e-regras-de-negocio](./15-validacao-semantica-e-regras-de-negocio.md)), ou (d) é uma barreira deliberada de defesa em profundidade com custo baixo (restrição declarativa no armazenamento). Revalidar por insegurança, porque o tipo não carrega a garantia, é ruído: multiplica código, testes e divergência entre cópias da regra.

## Regras

1. **DEVE** validar no servidor (ou no componente dono do dado) toda entrada que cruza uma fronteira de confiança. Porque: checagem no cliente pode ser contornada e serve só para resposta imediata ao usuário.
2. **DEVE** definir o que é aceito (lista de permitidos) e rejeitar o resto, em vez de listar o que é proibido. Porque: o conjunto de entradas maliciosas ou malformadas é aberto; o de entradas válidas é finito e especificável.
3. **DEVE** aplicar os níveis do mais barato ao mais caro: origem, tamanho, léxico, sintaxe, semântica, regra dependente de estado. Porque: cada nível barato impede que um nível caro receba dado que o sobrecarregue ou que o torne inseguro de processar.
4. **DEVE** limitar tamanho total e profundidade/contagem estrutural antes de armazenar em memória ou aplicar qualquer analisador. Porque: limites de comprimento depois do parsing já permitiram consumo desproporcional de recurso.
5. **DEVE** limitar o comprimento de um valor antes de aplicar nele expressões regulares ou outra correspondência de padrão. Porque: o custo do casamento pode crescer de forma desproporcional ao tamanho da entrada.
6. **DEVE** decodificar a entrada uma única vez, antes das regras de campo. Porque: dupla decodificação cria diferença entre o que foi validado e o que será usado.
7. **DEVE** parsear a entrada para tipos precisos na borda e passar adiante só esses tipos. Porque: a prova da checagem viaja com o valor e as camadas internas não precisam repeti-la.
8. **DEVE** terminar toda a validação de forma antes de executar qualquer efeito colateral sobre a entrada. Porque: validar no meio do processamento obriga a desfazer o que já foi feito (shotgun parsing).
9. **DEVE** rejeitar a requisição inteira com erro claro quando a entrada é inválida, em vez de seguir com dado parcialmente validado ou "limpo" silenciosamente. Porque: processar o que sobrou muda o significado do pedido sem o remetente saber.
10. **DEVE** impor invariantes no próprio objeto de domínio (construtor ou operação que altera estado), de modo que ele não possa existir inválido. Porque: qualquer caminho de código, não só a borda, passa pela mesma proteção.
11. **DEVE** garantir que uma operação que altera estado ou muda por inteiro ou não muda nada quando uma invariante falha. Porque: validar campo a campo enquanto atribui deixa o objeto meio alterado em caso de erro.
12. **DEVE** tratar como fronteira de confiança tudo que o sistema não produz sob o mesmo controle: mensagens de fila, respostas de dependências, arquivos, configuração, registros escritos por outros sistemas. Porque: a origem "interna" não torna o conteúdo confiável (ver [18-validacao-de-entradas-que-nao-sao-requisicoes](./18-validacao-de-entradas-que-nao-sao-requisicoes.md)).
13. **DEVE** verificar autorização separadamente da validação de dados. Porque: um identificador bem formado e existente não significa que o chamador pode operar sobre ele.
14. **DEVERIA** representar valores com regras próprias como tipos de valor imutáveis que se validam na criação (e-mail, quantidade, identificador). Porque: a existência do valor prova que ele é válido e as camadas não repetem a checagem.
15. **DEVERIA** manter cada regra com um único dono (a camada que tem a informação para decidi-la) e expressar nas outras camadas só tradução ou espelho declarado. Porque: cópias independentes divergem (ver [17-consistencia-de-regras-entre-cliente-servidor-e-armazenamento](./17-consistencia-de-regras-entre-cliente-servidor-e-armazenamento.md)).
16. **DEVERIA** manter no armazenamento as restrições declarativas que protegem integridade (unicidade, nulidade, referência), mesmo com validação no domínio. Porque: é a última barreira contra escrita por outro caminho e contra corrida; o custo é baixo.
17. **DEVERIA** preferir tornar estados ilegais impossíveis de representar (estrutura de dados que não admite o caso) a checá-los em tempo de execução. Porque: o que o tipo proíbe não precisa de teste nem de tratamento de erro.
18. **DEVERIA** fortalecer o tipo da entrada de uma função (exigir "lista não vazia") em vez de enfraquecer a saída (devolver "talvez valor" para um caso que não ocorre). Porque: a saída fraca obriga cada chamador a tratar um caso impossível.
19. **EVITAR** repetir em cada camada a mesma checagem de formato sobre um valor que já chegou como tipo preciso. Porque: é ruído que parece segurança e produz divergência quando só uma cópia é atualizada.
20. **EVITAR** confiar em validação feita "por alguém antes" sem que o tipo ou o contrato diga isso. Porque: quando o chamador anterior muda, a suposição quebra em silêncio.
21. **EVITAR** tentar "sanitizar" entrada inválida em vez de rejeitá-la, como regra geral. Porque: a transformação altera significado e esconde defeitos do remetente (ver [14-rigor-tolerancia-e-normalizacao-de-entrada](./14-rigor-tolerancia-e-normalizacao-de-entrada.md)).
22. **EVITAR** um método de validação separado que o chamador precisa lembrar de invocar depois de construir o objeto. Porque: o objeto passa a existir em estado inválido e a invariante deixa de valer.
23. **EVITAR** tratar a validação de entrada como defesa suficiente contra injeção. Porque: a defesa correta é no ponto de uso (consulta parametrizada, codificação de saída), ver [seguranca-por-design](../seguranca-por-design/).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A regra depende só do valor (tamanho, caracteres, formato) | Valide na borda e produza um tipo preciso | Suba para aplicação ou domínio, onde há a informação |
| A regra depende de outros campos da mesma operação (início antes do fim) | Valide como semântica no tipo composto ou no caso de uso, após a forma | Se depende de estado armazenado, trate como regra dependente de estado |
| A regra depende de estado armazenado (saldo, unicidade, situação do pedido) | Valide no domínio/aplicação com leitura de estado e proteja a decisão contra corrida (atomicidade ou restrição no armazenamento) | Se o estado é imutável após leitura, validar uma vez basta |
| A regra é verdadeira para o objeto em qualquer caminho de uso | Modele como invariante no domínio | Se é específica de uma operação ou de um remetente, deixe na aplicação como validação de entrada |
| O mesmo valor é usado em várias operações com a mesma regra | Crie um tipo de valor validado na criação | Se só uma operação o usa, validação local na criação do comando basta |
| Dado vem de fora da fronteira de confiança (cliente, fila, dependência, arquivo, configuração) | Valide e parseie na entrada dessa fronteira, como se fosse requisição externa | Dado produzido por código do mesmo módulo e já tipado: assuma válido |
| Dado já é tipo preciso e passa entre camadas do mesmo processo | Não revalide formato | Se o tipo não carrega a garantia, fortaleça o tipo em vez de repetir a checagem |
| Dado foi lido antes e será usado depois, e pode ter mudado | Revalide no momento do uso, de preferência de forma atômica com a ação | Se é imutável, não revalide |
| Há risco de escrita por outro caminho ou de corrida | Mantenha restrição declarativa no armazenamento como barreira final | Se só um componente escreve e há controle estrito, a barreira ainda é barata: mantenha |
| Operação orientada a tarefa (uma ação com nome de negócio) | Erro genérico da operação costuma bastar; domínio recusa a transição inválida | Para formulário com vários campos editáveis, o erro precisa apontar o campo (ver [16-acumulacao-e-relato-de-erros-de-validacao](./16-acumulacao-e-relato-de-erros-de-validacao.md)) |
| A regra de validação muda com frequência por configuração do cliente | Isole em regra externa ao modelo, sem comprometer invariantes essenciais | Regras estáveis ficam no tipo |

> Nota (posição minoritária): parte dos autores defende que a validação de comando (formato e pré-condições do pedido) deve ficar em componente de validação separado, com a entidade responsável só por invariantes de estado; outra corrente defende que não há distinção real, pois a mesma regra é invariante no domínio e validação de entrada na aplicação. A posição adotada aqui é a segunda como modelo mental (a mesma regra, duas funções) e a primeira como organização de código quando o erro precisa ser endereçado a campos do remetente.

> Nota (posição minoritária): checagens de origem, tamanho e léxico são descritas por algumas fontes como parte da borda; outras as tratam como parte do tipo de valor (cada valor verifica seu próprio tamanho e caracteres ao ser criado). Ambas coexistem: limite global de tamanho na borda, limite por campo no tipo de valor.

## Checklist

**Ao planejar**

- [ ] As fronteiras de confiança estão desenhadas, incluindo fila, dependências, arquivos, configuração e dados armazenados por outros.
- [ ] Cada regra tem um dono (borda, aplicação, domínio ou armazenamento) e um nível (origem, tamanho, léxico, sintaxe, semântica, estado).
- [ ] Limites de tamanho total, profundidade e contagem estão definidos antes dos limites por campo.
- [ ] Existe uma fase de parsing que produz tipos precisos antes de qualquer efeito colateral.
- [ ] Está decidido quais valores viram tipos de valor com regra própria.
- [ ] As invariantes do modelo estão listadas à parte das regras de entrada.
- [ ] Está definido o que vira restrição no armazenamento e quem garante a mesma regra nos outros pontos.
- [ ] Está definido o formato do erro de validação por camada e como a falha de invariante (defeito) se distingue de entrada inválida.

**Ao revisar**

- [ ] Nenhum dado externo chega ao código de negócio sem ter sido parseado para tipo preciso.
- [ ] A ordem das checagens vai do mais barato ao mais caro; tamanho vem antes de qualquer parser ou padrão.
- [ ] Não há checagem de entrada espalhada depois de efeitos colaterais.
- [ ] Objetos de domínio não podem ser construídos ou alterados para estado inválido por nenhum caminho.
- [ ] Nenhuma operação deixa o objeto parcialmente alterado quando falha.
- [ ] Não há a mesma regra de formato repetida em várias camadas sobre um tipo já preciso.
- [ ] Verificações dependentes de estado são atômicas com a ação, ou protegidas por restrição no armazenamento.
- [ ] Autorização é verificada à parte da validação do dado.
- [ ] Entrada inválida é rejeitada inteira, sem "correção" silenciosa.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| A mesma regra de formato aparece escrita em borda, serviço, entidade e armazenamento, com versões ligeiramente diferentes | Eleger um dono; transformar em tipo de valor; manter nas demais camadas só espelho declarativo |
| Funções que recebem texto cru e começam com checagens (`se vazio, erro`) | Receber tipo já validado; mover a checagem para o parse na borda |
| Verificação no meio do processamento, com compensação manual dos efeitos já feitos | Fase única de parsing antes de agir (rejeitar tudo antes do primeiro efeito) |
| Objeto criado vazio e depois preenchido por atribuições, com método de validação invocado depois | Construtor ou fábrica que recebe todos os dados e falha se inválidos |
| Validação só no cliente | Validar também no servidor; cliente apenas melhora a resposta |
| Lista de caracteres ou palavras proibidas | Lista de formatos permitidos por campo |
| Regex aplicada antes de limitar o tamanho | Limitar tamanho primeiro |
| Dado vindo de fila ou de outro serviço tratado como já válido | Tratar como entrada externa: validar e parsear na entrada |
| Checagem "por segurança" de nulidade em toda função interna sobre dado que nunca é nulo | Fortalecer o tipo para não admitir ausência; remover a checagem |
| Operação altera dois campos e falha no terceiro, deixando os dois primeiros alterados | Validar tudo antes de atribuir, ou atribuir em objeto novo e substituir ao final |
| Regra de negócio dependente de estado verificada, e depois executada em outro passo sem atomicidade | Verificar e agir na mesma transação ou protegê-la por restrição no armazenamento |
| Erro de invariante (defeito interno) devolvido ao usuário como "entrada inválida" | Separar: falha de invariante é erro interno; entrada inválida é erro de contrato |
| Falha de validação resulta em correção silenciosa do valor | Rejeitar com erro e deixar o remetente corrigir |
| "A validação foi feita na tela, então o serviço pode confiar" | O serviço valida por conta própria; tela e serviço compartilham a definição da regra |

## Exemplo agnóstico

Fluxo de uma operação "reservar período" mostrando níveis, camadas e tipos precisos. Pseudocódigo.

```
// ---------- BORDA ----------
funcao tratar_requisicao(requisicao, credencial):
    // 1. Origem
    se nao origem_permitida(credencial): devolver erro(NAO_AUTENTICADO)

    // 2. Tamanho: a leitura para ao passar do limite, sem confiar no tamanho declarado
    bytes_brutos = ler_corpo(requisicao, max = LIMITE_CORPO)
    se estourou o limite: devolver erro(TAMANHO_EXCEDIDO)

    // 3-4. Léxico e sintaxe: parser com limite de profundidade
    documento = analisar(bytes_brutos, profundidade_max = 5)
    se documento falhou: devolver erro(FORMATO_INVALIDO)

    // campos obrigatórios, tipos, tamanho por campo, formato
    comando = parsear_ReservarPeriodo(documento)       // devolve Resultado
    se comando falhou: devolver erro(CAMPOS_INVALIDOS, comando.erros)

    resultado = caso_de_uso_reservar(comando, credencial)
    devolver traduzir(resultado)

funcao parsear_ReservarPeriodo(doc):
    erros = []
    id_sala   = IdSala.criar(doc.sala)          // valida léxico+sintaxe+tamanho, falha se inválido
    inicio    = DataHora.criar(doc.inicio)
    fim       = DataHora.criar(doc.fim)
    acumular erros de cada criar acima
    se erros nao vazio: devolver falha(erros)
    devolver ok(ReservarPeriodo{id_sala, inicio, fim})   // tipos precisos

// ---------- APLICAÇÃO ----------
funcao caso_de_uso_reservar(comando, ator):
    se nao autorizado(ator, "reservar", comando.id_sala): devolver erro(PROIBIDO)

    // 5. Semântica entre campos: pertence ao tipo composto
    periodo = Periodo.criar(comando.inicio, comando.fim)  // falha se fim <= inicio
    se periodo falhou: devolver erro(PERIODO_INVALIDO)

    transacao:                                   // qualquer devolução de erro desfaz
        sala = repositorio.obterParaAtualizar(comando.id_sala)   // trava a sala: reservas concorrentes entram em fila
        se sala nao existe: devolver erro(SALA_INEXISTENTE)

        // 6. Regra dependente de estado: dentro da transação, com a sala travada
        reserva = sala.reservar(periodo, ator)   // domínio decide
        se reserva falhou: devolver erro(REGRA_DE_NEGOCIO, reserva.motivo)
        repositorio.salvar(sala)
            em violacao da restrição de sobreposição: devolver erro(REGRA_DE_NEGOCIO, SOBREPOSTO)
    devolver ok(reserva)

// ---------- DOMÍNIO ----------
classe Sala:
    operacao reservar(periodo, ator):
        // invariante: reservas da sala nunca se sobrepõem
        se existe reserva que sobrepoe(periodo): devolver falha(SOBREPOSTO)
        // nada foi alterado até aqui; só muda após todas as checagens
        nova = lista_de_reservas + [Reserva(periodo, ator)]
        this.reservas = nova
        devolver ok(a reserva criada)

// Tipo de valor: existir prova validade
classe IdSala:
    criar(texto):
        se tamanho(texto) > 36 ou nao casa(texto, "[a-z0-9-]+"): devolver falha
        devolver ok(IdSala(texto))

// ---------- ARMAZENAMENTO ----------
// restrição declarativa: exclusão de períodos sobrepostos por sala e referência a sala existente
// (unicidade de (sala, inicio) não serve: 10h-12h e 11h-13h têm inícios diferentes)
// barreira final contra escrita concorrente por outro caminho
```

Observações: (1) os níveis 1 a 4 acontecem antes de qualquer leitura de estado; (2) o domínio recebe só `Periodo` e `IdSala`, nunca texto, então não repete checagem de formato; (3) a sobreposição é invariante da sala, e a checagem só é atômica porque a sala é lida com trava; as alternativas são versão esperada no `salvar`, com repetição do bloco inteiro em conflito, ou isolamento serializável ([15](./15-validacao-semantica-e-regras-de-negocio.md)); (4) o armazenamento repete a invariante com restrição de exclusão sobre o período, ou mecanismo transacional equivalente ([padrões de modelagem](../banco-de-dados/07-padroes-de-modelagem-recorrentes.md)), como barreira contra outro caminho de escrita; (5) quem repete depois de um tempo esgotado recebe `SOBREPOSTO` por causa da própria reserva: para distinguir, a requisição leva [chave de idempotência](../apis-e-contratos/12-idempotency-keys.md).

## Referências

**Livros**

- Dan Bergh Johnsson, Daniel Deogun e Daniel Sawano, *Secure by Design*, cap. 4 (checagem de origem, tamanho, conteúdo léxico, sintaxe e semântica) e cap. 5 (domain primitives) — https://www.manning.com/preview/secure-by-design/chapter-4 — embasa: os cinco níveis de validação e sua ordem do mais barato ao mais caro, camada de cada nível, validação semântica no modelo de domínio e valores validados na criação.
- Eric Evans, *Domain-Driven Design*, caps. sobre agregados e objetos de valor (não aberto: citado por conhecimento consolidado) — embasa: invariantes como responsabilidade do agregado; a regra aparece também na fonte aberta de Microsoft Learn listada abaixo.
- Vaughn Vernon, *Implementing Domain-Driven Design*, seção sobre validação (não aberto: citado por conhecimento consolidado; o texto de Microsoft Learn abaixo remete a essa seção) — embasa: validação diferida e relato de erros no domínio.

**Artigos/papers**

- Microsoft Learn, *Designing validations in the domain model layer* (.NET Microservices Architecture) — https://learn.microsoft.com/en-us/dotnet/architecture/microservices/microservice-ddd-cqrs-patterns/domain-model-layer-validations — embasa: regras de validação como invariantes, entidades sempre válidas, atribuição atômica, validação em construtor, notificação para acumular erros e validação em duas etapas (campo no comando, domínio na entidade).

**Blogs**

- Alexis King, *Parse, don't validate* — https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/ — embasa: parsear em vez de validar, fortalecer a entrada em vez de enfraquecer a saída, shotgun parsing, parsear na borda antes de agir.
- Vladimir Khorikov, *Validation and DDD*, Enterprise Craftsmanship — https://enterprisecraftsmanship.com/posts/validation-and-ddd/ — embasa: invariantes mantidas pelo agregado, separação entre domínio e validação de entrada na aplicação, validação de tarefa versus CRUD.

**Sites/guias de referência**

- OWASP, *Input Validation Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html — embasa: sintaxe versus semântica, lista de permitidos, validar no servidor e em fronteiras de confiança (filas, parceiros, dados armazenados), ordem das checagens com limites de tamanho antes do parser, rejeitar a requisição inteira, validação não substitui autorização nem as defesas de ponto de uso.
