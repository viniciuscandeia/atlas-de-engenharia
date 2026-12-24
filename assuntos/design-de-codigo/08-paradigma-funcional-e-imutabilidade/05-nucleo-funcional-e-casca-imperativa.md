---
assunto: "design-de-codigo"
topico: "08-paradigma-funcional-e-imutabilidade/05-nucleo-funcional-e-casca-imperativa"
resumo: "Como separar decisão de efeito: núcleo funcional com a lógica de negócio pura, casca imperativa fina que lê, chama o núcleo e executa, sanduíche impuro-puro-impuro, valores como fronteira, e testes sem simulação."
quando_ler: "ao estruturar um caso de uso que lê dados, decide e grava; ao refatorar lógica de negócio presa a repositório e serviços externos; ao decidir onde fica o estado; ou ao escolher entre injeção de dependência e passar valores"
relacionados: [design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/08-paradigma-funcional-e-imutabilidade/01-funcoes-puras-e-efeitos, design-de-codigo/08-paradigma-funcional-e-imutabilidade/02-imutabilidade-e-estruturas-persistentes, design-de-codigo/09-injecao-de-dependencia, design-de-codigo/11-organizacao-da-logica-de-negocio, design-de-codigo/16-servicos-de-aplicacao-e-objetos-de-transferencia, arquitetura-e-estilos, testes-e-qualidade, concorrencia-e-estado]
---
# Núcleo funcional, casca imperativa

Event sourcing e fluxos de eventos como estilo de armazenamento estão em [arquitetura e estilos](../../arquitetura-e-estilos/); aqui basta saber que uma função pura que decide (estado atual + comando → eventos) é a mesma ideia do núcleo. Infraestrutura imutável está em [infraestrutura e runtime](../../infraestrutura-e-runtime/).

## Conceitos

**Núcleo funcional.** Maior parte do programa: funções puras que recebem valores e devolvem valores. Tem muitos caminhos de decisão (regras, ramos, cálculos) e poucas dependências. É onde está a lógica de negócio.

**Casca imperativa.** Camada fina ao redor: toca disco, banco, rede, relógio, teclado, tela, filas. Tem muitas dependências e poucos caminhos de decisão. Lê o mundo, entrega valores ao núcleo, recebe valores de volta e executa as ações correspondentes. O estado vive aqui: a casca guarda o estado atual, passa-o ao núcleo com a entrada nova e substitui o estado pelo valor devolvido.

**Sanduíche impuro-puro-impuro.** Forma mínima do padrão: (1) coletar dados de fontes impuras; (2) chamar função pura com esses dados; (3) mudar o estado ou a saída com base no retorno. As duas fatias impuras são o "pão". Funções puras não podem chamar impuras, mas impuras podem chamar puras; como observar o resultado de um cálculo puro já é um efeito, o ponto de entrada é necessariamente impuro. O padrão é aplicável com muita frequência, mas não é universal: fluxos em que a decisão seguinte depende de uma leitura que só se sabe necessária depois da primeira decisão pedem mais de um ciclo de leitura e cálculo, e a camada impura inferior pode ser maior que as outras.

**Entrada indireta → direta; saída indireta → direta.** Mecanismo concreto de purificar: em vez de a função consultar o repositório (entrada indireta), recebe a lista como argumento; em vez de a função gravar (saída indireta), devolve um valor que *descreve* a decisão (a reserva a criar, os comandos a executar, os eventos a anexar). Quem executa é a casca. A função pura não tem dependência para injetar; "injeção de dependência" torna a unidade impura, enquanto a rejeição da dependência a mantém pura.

**Valores como fronteira.** Os limites entre componentes deveriam ser dados simples e imutáveis (números, textos, registros, listas) e não objetos com comportamento e referências vivas. Um valor pode atravessar classes, módulos, processos e linguagens sem alteração. Dois resultados práticos: (1) testes constroem valores de entrada e comparam valores de saída, sem simulação e sem subir a aplicação; (2) quando os componentes se comunicam por mensagens-valor, rearranjar a execução (paralelizar, mover para outro processo) altera pouco o código.

**Por que testa melhor.** O núcleo tem quase toda a combinatória de caminhos; sendo puro, é coberto exaustivamente por testes rápidos de entrada e saída. A casca tem poucos caminhos e, por isso, poucos testes de integração a custo alto. Simulações de objetos ainda podem divergir do real; com valores, não há simulação a sincronizar.

**Limite do padrão.** O trecho de composição impura (qual data consultar, em que ordem chamar) não é coberto por teste unitário do núcleo. Compensa-se com testes de integração baseados em estado, em proporção ao risco.

**A pureza não protege contra leitura obsoleta.** Entre ler e aplicar, outro fluxo pode mudar o que foi lido: o núcleo decide certo sobre dados velhos e a casca grava o resultado errado. Os testes de tabela passam assim mesmo. A proteção é da casca: uma fronteira de consistência em volta de ler, decidir e aplicar ([unidade de trabalho](../19-unidade-de-trabalho-e-fronteira-transacional.md), [concorrência e estado](../../concorrencia-e-estado/)).

**Relação com arquitetura em camadas e hexagonal.** O núcleo funcional corresponde ao domínio e a casca aos adaptadores e à orquestração do caso de uso ([16](../16-servicos-de-aplicacao-e-objetos-de-transferencia.md)); a regra de dependência (dentro não conhece fora) é a mesma, só que aqui garantida pela pureza e não por interface injetada.

## Regras

1. **DEVE** concentrar a lógica de decisão em funções puras que recebem todos os dados de que precisam e devolvem a decisão como valor. Porque: é isso que permite testar a regra com valores e raciocinar sobre ela isoladamente.
2. **DEVE** manter a casca fina: ler, chamar o núcleo, executar o resultado. Sem regra de negócio, sem ramos que dependam do conteúdo dos dados. Porque: lógica na casca não é coberta pelos testes rápidos.
3. **DEVE** fazer o núcleo devolver a decisão (comandos, eventos, mudança desejada) em vez de executá-la. Porque: a decisão devolvida pode ser inspecionada, registrada, adiada e executada com política de repetição pela casca.
4. **DEVE** deixar o estado mutável (se houver) na casca e passá-lo ao núcleo como valor imutável a cada passo. Porque: o núcleo continua puro e o estado tem um dono único.
5. **DEVE** definir os tipos de fronteira como valores imutáveis e simples, sem referência a recurso vivo (conexão, cursor, relógio). Porque: valor atravessa componentes e processos sem acoplamento.
6. **DEVERIA** estruturar casos de uso como sanduíche (ler, decidir, aplicar) e aceitar mais de um ciclo quando a decisão seguinte depende de leitura nova. Porque: o padrão é um alvo, não um dogma; ciclos encadeados são a generalização honesta.
7. **DEVERIA** passar dependência como argumento (valor ou função) quando o núcleo precisa de uma capacidade, em vez de interface injetada por construtor, se a capacidade pode ser reduzida a dado de entrada. Porque: injetar acesso a repositório no núcleo torna-o impuro.
8. **DEVERIA** usar interface injetada apenas na casca, onde as dependências realmente existem. Porque: é o lugar em que a substituição por dublê de teste de integração faz sentido; ver [09](../09-injecao-de-dependencia.md).
9. **DEVERIA** cobrir o núcleo com testes de tabela (entrada → saída) e a casca com poucos testes de integração. Porque: a pirâmide fica barata onde há combinatória e cara só onde há risco de integração.
10. **EVITAR** que o núcleo registre log, leia relógio ou chame serviço "só para isto". Porque: cada exceção reintroduz o teste por simulação; devolva a mensagem como dado ou receba o instante como parâmetro.
11. **EVITAR** reimplementar o domínio inteiro em estilo de "efeito como valor" quando o sanduíche simples resolve. Porque: a camada extra de interpretação custa mais que o problema.
12. **EVITAR** o oposto: dividir em núcleo e casca coisa que é só "buscar e devolver" (consulta direta sem decisão). Porque: sem decisão não há o que isolar.
13. **EVITAR** esconder escritas em getters, propriedades ou construtores do núcleo. Porque: é a quebra mais comum e menos visível da pureza.
14. **DEVE** rodar o ciclo ler, decidir, aplicar dentro de uma fronteira de consistência (versão conferida na gravação, isolamento suficiente ou restrição no armazenamento) e, no conflito, repetir o ciclo inteiro a partir da leitura. Porque: a decisão só vale para os dados lidos; regravar uma decisão velha viola a regra que o núcleo garantiu.
15. **DEVE** gravar os eventos decididos na mesma transação da mudança, para entrega posterior ([15](../15-eventos-de-dominio-no-codigo.md)), em vez de publicar depois de gravar. Porque: uma queda entre gravar e publicar perde o evento.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O caso de uso lê, decide e grava | Sanduíche: ler (casca), decidir (núcleo), gravar (casca) | Fluxo único na casca se não há decisão |
| A decisão depende de leitura que só se sabe necessária após decidir parte | Ciclos: ler, decidir, ler mais, decidir, aplicar | Pré-carregar o conjunto mínimo se for barato |
| O núcleo precisa de dado externo | Receber como parâmetro | Casca pré-carrega e entrega |
| O núcleo precisa de hora ou aleatório | Receber instante ou semente como parâmetro | — |
| O núcleo precisa "notificar" | Devolver o comando de notificação | A casca decide como entregar |
| Há estado que evolui no tempo (sessão, tela, fluxo) | Casca guarda o estado e aplica a função de transição (estado + entrada → estado + saídas) | Objeto mutável encapsulado se o estado é local e simples |
| O volume de dados que o núcleo precisa é enorme | Ler em lotes ou incrementalmente e dobrar | Empurrar o cálculo para onde estão os dados (consulta) |
| A linguagem favorece objetos | Objetos imutáveis e serviços de domínio sem estado no núcleo; objetos com dependências na casca | — |
| O risco está na composição (qual dado, qual ordem) | Teste de integração com estado real | Teste unitário do núcleo basta |

> Nota (posição minoritária): defensores de efeitos tipados argumentam que o sanduíche não escala para fluxos longos e que o efeito deve ser valor em toda parte, com interpretador na borda. A posição dominante em equipes comuns é manter o sanduíche como regra e só usar efeitos como valor onde o fluxo é realmente longo, interativo e ramificado.

## Checklist

**Ao planejar**

- [ ] Listei as leituras e gravações do caso de uso e a decisão entre elas.
- [ ] Defini o valor de entrada do núcleo e o valor que descreve a decisão.
- [ ] Decidi onde vive o estado e quem o substitui.

**Ao revisar**

- [ ] O núcleo não importa nada de infraestrutura.
- [ ] O núcleo é testado só com valores, sem simulação.
- [ ] A casca não contém regras (ramos sobre conteúdo).
- [ ] Hora, identificador e aleatoriedade chegam como parâmetro.
- [ ] A composição tem teste de integração proporcional ao risco.
- [ ] Duas execuções simultâneas do caso de uso não aplicam decisões tomadas sobre a mesma leitura.
- [ ] Os tipos de fronteira são valores imutáveis.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Regra de negócio dentro do tratador de requisição ou do repositório | Extrair função pura que recebe dados e devolve decisão |
| Núcleo com repositório injetado e testes com simulações encadeadas | Passar os dados lidos como argumento |
| Função de domínio que grava e depois devolve o resultado | Devolver o resultado; gravar na casca |
| Ramos `se` sobre dados na casca | Mover para o núcleo |
| Hora, aleatório e identificador gerados dentro do núcleo | Receber como parâmetro |
| Mensagens de log produzidas no meio do cálculo | Devolver o texto como parte do resultado |
| Objetos de fronteira com métodos que chamam recursos | Registros simples e imutáveis |
| Camadas e camadas de abstração para um fluxo de três passos | Sanduíche direto |
| Teste unitário que precisa subir o contêiner de dependências | Mover a lógica para o núcleo |
| Casca que lê, decide e grava sem versão, trava ou restrição | Fronteira de consistência em volta do ciclo; no conflito, reler e decidir de novo |
| Casca que grava e depois publica o evento | Gravar o evento na mesma transação e entregar por processo separado |
| Casca que repete a mesma decisão do núcleo "por segurança" | Decisão em um lugar só |

## Exemplo agnóstico

```
// núcleo: puro; sem repositório, sem relógio, sem rede
função decidirReserva(reservasDoDia, pedido, capacidade) -> Decisão:
    anterior = reservasDoDia.buscar(r -> r.id == pedido.idProposto)
    se anterior existe:                                     // o cliente repetiu o pedido
        devolve anterior.mesmosDados(pedido) ? JáFeita(anterior) : Falha(IdReutilizado)
    ocupados = soma(reservasDoDia.mapear(r -> r.lugares))
    se ocupados + pedido.lugares > capacidade:
        devolve Falha(SemLugares)
    senão:
        devolve Sucesso(Reserva(id=pedido.idProposto, ...pedido))

// casca: lê, chama o núcleo, aplica; a agenda do dia tem uma versão, conferida na gravação
função tratarPedido(pedido):
    repetir até LIMITE vezes:
        tentar:
            com uow = unidades.nova():                      // sair sem confirmar() descarta
                agenda  = uow.agendas.obter(pedido.dia)     // impuro: lê a versão e depois as reservas
                decisão = decidirReserva(agenda.reservas, pedido, 40)   // puro: decide
                se decisão é Sucesso(r):
                    uow.agendas.salvar(agenda.com(r))       // impuro: aplica; sobe a versão do dia
                    uow.registrarIntencao(ReservaFeita(r))  // na mesma transação; entregue depois
                    uow.confirmar()                         // versão mudou desde a leitura -> ConflitoDeVersao
            casar decisão com
                | Sucesso(r) -> devolve responder(201, r)
                | JáFeita(r) -> devolve responder(200, r)
                | Falha(m)   -> devolve responder(409, m)
        capturar ConflitoDeVersao: continuar                // relê e decide de novo
    devolve responder(503, TenteDeNovo)

// teste do núcleo: valores de entrada e saída, nada de simulação
afirma decidirReserva([reserva(lugares=38)], pedido(lugares=3), 40) == Falha(SemLugares)
afirma decidirReserva([reserva(lugares=30)], pedido(lugares=3), 40) é Sucesso(...)

// estado na casca: a função de transição é pura
laço:
    entrada = esperarEntrada()
    (novoEstado, saídas) = transição(estado, entrada)       // núcleo
    estado = novoEstado
    executar(saídas)                                        // casca
```

Percurso da casca com 38 lugares ocupados:

- Dois pedidos de 2 lugares ao mesmo tempo: os dois decidem `Sucesso`, mas a gravação é condicionada à versão do dia. Um confirma e chega a 40; o outro recebe o conflito, relê e responde `SemLugares`. Num dia ainda sem agenda, a chave única do dia faz a segunda inserção falhar com o mesmo conflito.
- Queda antes de confirmar: nada foi gravado. Queda depois: a reserva e o evento estão gravados juntos, e o processo de entrega publica o evento.
- O cliente não recebeu a resposta e repete com o mesmo `idProposto`: o núcleo encontra a reserva e devolve `JáFeita`, sem segunda gravação nem segundo evento.

## Referências

**Livros**

- Eric Normand, *Grokking Simplicity* (página oficial da editora) — https://www.manning.com/books/grokking-simplicity — embasa: separar ações e cálculos; transformar ações em cálculos reduz complexidade; entradas e saídas implícitas como fonte de complexidade.
- Scott Wlaschin, *Domain Modeling Made Functional* (página oficial da editora) — https://pragprog.com/titles/swdddf/domain-modeling-made-functional/ — embasa: fluxos de negócio como pipelines de funções; efeitos empurrados para as bordas; persistência na fronteira; arquitetura em camadas e hexagonal como consequência.

**Artigos/papers**

- Ben Moseley, Peter Marks, *Out of the Tar Pit* — https://curtclifton.net/papers/MoseleyMarks06a.pdf — embasa: limitar e gerenciar o estado; contaminação por procedimento com estado; testar um sistema com estado depende do estado de partida. Leitura por extração local de texto do PDF.

**Blogs**

- Gary Bernhardt, *Boundaries* (legendas oficiais da palestra) — https://www.destroyallsoftware.com/captions/talks/boundaries.vtt — embasa: núcleo funcional com muitos caminhos e poucas dependências; casca imperativa com poucos caminhos e muitas dependências; valores como fronteira; testes sem simulação; estado na casca; mensagens-valor facilitam paralelismo. (A página do screencast que dá nome ao padrão não pôde ser lida.)
- Mark Seemann, *Impureim sandwich* — https://blog.ploeh.dk/2020/03/02/impureim-sandwich/ — embasa: estrutura impuro-puro-impuro; por que o ponto de entrada é impuro; o padrão é frequentemente possível, não universal; ciclos de leitura em cascata como limite.
- Mark Seemann, *Dependency rejection* — https://blog.ploeh.dk/2017/02/02/dependency-rejection/ — embasa: injeção de dependência torna a unidade impura; entradas e saídas indiretas viram diretas; testes mais simples; o que o sanduíche deixa sem teste unitário.
- Rich Hickey, *The Value of Values* (transcrição) — https://github.com/matthiasn/talk-transcripts/blob/master/Hickey_Rich/ValueOfValues.md — embasa: valores como interfaces e como forma de mover componentes entre threads, linguagens e máquinas.

**Sites/guias de referência**

- *Mostly Adequate Guide to Functional Programming*, cap. 3 — https://mostly-adequate.gitbook.io/mostly-adequate-guide/ch03 — embasa: efeitos não são ruins por si; devem ser separados do código puro e controlados.
