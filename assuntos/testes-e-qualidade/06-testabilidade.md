---
assunto: testes-e-qualidade
topico: testabilidade
resumo: "Testabilidade é propriedade de design: controlar entradas e estado, observar saídas, isolar lógica pura de efeitos e tornar explícitas as fontes de não determinismo."
quando_ler: "ao projetar módulos ou fronteiras de serviço novos, ao ter dificuldade para escrever um teste, ao decidir onde ficam relógio, aleatoriedade, E/S e estado global, ou ao definir hooks de teste no sistema"
relacionados: [testes-e-qualidade/05-anatomia-de-testes-e-test-smells, testes-e-qualidade/07-dubles-de-teste, testes-e-qualidade/14-isolamento-hermeticidade-e-dependencias-externas, testes-e-qualidade/19-testes-flaky, arquitetura-e-estilos, design-de-codigo]
---
# Testabilidade

## Conceitos

**Testabilidade** é o quanto o sistema permite verificar seu comportamento de forma barata, rápida e confiável. Não é característica do framework de testes: é propriedade do design, decidida quando as dependências e os efeitos são colocados no código. Um código que "não dá para testar" quase sempre é um código com acoplamento oculto.

Duas dimensões descrevem o custo de um teste:

- **Controlabilidade:** capacidade de colocar o sistema sob teste (SUT) em um estado e fornecer entradas escolhidas pelo teste. Piora com não determinismo (relógio, aleatoriedade, rede, sistema de arquivos, concorrência), estado global mutável e dependências construídas dentro do próprio código.
- **Observabilidade:** capacidade de verificar o resultado. Piora quando o efeito é invisível (só grava log, só altera estado privado, só dispara chamada externa sem registro) ou quando a única forma de ver o resultado é acoplar o teste à implementação.

Uma terceira propriedade afeta as duas: **custo de isolamento**, ou seja, quanta infraestrutura precisa existir para executar o teste. Código com muitas colaborações compartilhadas ou mutáveis exige montagem pesada.

**Modelo mental central.** O custo de testar um trecho de código cresce com o número de colaboradores e com a quantidade de decisões que ele concentra. Dois eixos bastam para classificar código:

| | Poucos colaboradores | Muitos colaboradores |
|---|---|---|
| **Muita lógica/regra de negócio** | Modelo de domínio e algoritmos: teste unitário barato e valioso | Código supercomplicado: o pior custo; dividir |
| **Pouca lógica** | Trivial: geralmente não vale testar | Orquestradores/controladores: testar com integração, poucos caminhos |

Testabilidade em nível de design consiste em empurrar o código para as duas células "boas": lógica em unidades puras com poucas dependências, orquestração fina em torno delas.

**Núcleo funcional, casca imperativa.** Padrão de separação: o núcleo contém as decisões (funções que recebem valores e devolvem valores, sem efeito colateral); a casca lê o mundo, chama o núcleo e aplica o resultado (grava, envia, exibe). O núcleo tem muitos caminhos e poucas dependências; a casca tem poucos caminhos e muitas dependências. Consequência: o núcleo é testado por entrada e saída, sem dublês; a casca é testada por poucos testes de integração. Variações equivalentes: portas e adaptadores (as portas expressam o que o núcleo precisa do mundo, os adaptadores implementam), objeto humilde (o elemento difícil de testar fica com o mínimo de comportamento e delega o resto a um colaborador testável).

**Fontes de não determinismo.** Todo resultado que o código obtém sem que o teste o tenha fornecido é uma entrada oculta: relógio, gerador aleatório, identificadores gerados, rede, sistema de arquivos, variáveis de ambiente, configuração global, ordem de execução de threads, estado deixado por outro teste. Controlar a testabilidade é converter entradas ocultas em entradas explícitas.

**Sintomas de design ruim revelados pelo teste.** A dificuldade de montar o teste informa algo sobre o design (o teste é o primeiro cliente do código). Quando o setup é enorme, quando é preciso simular uma cadeia de objetos para chegar ao que importa, ou quando o teste quebra a cada refatoração sem mudança de comportamento, o problema costuma estar no design e não no teste. Há exceção: às vezes o teste está no nível errado (ver Decisões).

## Regras

1. **DEVE** separar a lógica de decisão (pura) da orquestração e dos efeitos. Porque: a lógica pura se testa por entrada e saída, sem dublês, sem infraestrutura e de forma rápida.
2. **DEVE** tornar explícita toda fonte de não determinismo que influencia o resultado (tempo, aleatoriedade, identificadores, rede, arquivos, ambiente), recebendo-a por argumento ou por colaborador substituível. Porque: entrada oculta torna o teste impossível de controlar e gera testes intermitentes.
3. **DEVE** encapsular o relógio atrás de uma abstração própria (ou receber o instante como valor) e proibir leitura direta do relógio do sistema fora dessa abstração. Porque: sem isso nenhum teste de prazo, expiração ou janela é determinístico.
4. **DEVE** receber geradores de aleatoriedade e de identificadores como dependência, com semente fixa ou sequência previsível nos testes. Porque: resultado que muda a cada execução impede reprodução de falhas.
5. **DEVE** fazer o código de produção ser construído por quem o usa: dependências chegam de fora (argumento, construtor, parâmetro de função), nunca são criadas ou buscadas dentro da lógica de negócio. Porque: construção interna elimina o ponto onde o teste substituiria a dependência (a técnica de injeção está em [testes-e-qualidade/07-dubles-de-teste](./07-dubles-de-teste.md) e em design-de-codigo).
6. **DEVE** manter o construtor/inicialização de objetos sem trabalho real: apenas atribuir dependências. Porque: criar conexões, ler configuração ou iniciar threads na construção impede instanciar o objeto em um teste.
7. **DEVE** evitar estado global mutável (singletons, campos estáticos, registros, localizadores de serviço, contexto ambiente). Quando inevitável, concentrar em um ponto e resetar a cada teste. Porque: o estado global é entrada e saída ocultas e faz um teste alterar o resultado do seguinte.
8. **DEVE** garantir que os testes passem em qualquer ordem e isoladamente. Porque: dependência de ordem é falta de isolamento e vira falha intermitente.
9. **DEVE** dividir código supercomplicado (muita regra e muitas colaborações) em um núcleo de decisão e uma orquestração. Porque: é a célula de maior custo de teste e de manutenção.
10. **DEVE** usar o tipo de retorno para expor o resultado de decisões (valores, erros como valores), em vez de efeitos que só se observam via colaborador. Porque: observabilidade por saída é a mais barata e a menos acoplada à implementação.
11. **DEVERIA** passar valores simples e imutáveis pelas fronteiras entre núcleo e casca, em vez de objetos com comportamento e referências ao mundo externo. Porque: valores são fáceis de construir no teste, de comparar por igualdade e seguros contra mutação inesperada.
12. **DEVERIA** passar o instante atual como argumento nos métodos de domínio e injetar o serviço de relógio nos orquestradores. Porque: argumento dá controle por chamada e mantém o domínio sem estado global; o serviço injetado evita poluir cada assinatura na camada de orquestração.
13. **DEVERIA** concentrar as decisões que dependem de dados externos em duas etapas: a casca obtém os dados, o núcleo decide com eles. Se a decisão depende do resultado de uma consulta, dividir em verificação rápida e execução, de modo que cada uma possa ser testada sem a infraestrutura da outra. Porque: evita que a regra de negócio dependa de leitura de banco no meio do cálculo.
14. **DEVERIA** definir portas (interfaces estreitas pertencentes ao núcleo, expressas na linguagem do domínio) para as dependências não gerenciadas (mensageria, serviços de terceiros, relógio, e-mail) e implementar adaptadores na borda. Porque: a porta marca o ponto de substituição e protege o núcleo de mudanças no fornecedor.
15. **DEVERIA** criar interfaces ou pontos de substituição apenas onde há motivo de variação ou de teste (dependência não gerenciada). Dependência gerenciada, que só o sistema acessa (como o próprio banco), costuma ser usada real nos testes de integração. Porque: interface com uma única implementação e sem motivo de substituição só adiciona indireção e camadas a testar.
16. **DEVERIA** envolver bibliotecas de terceiros em um adaptador próprio mínimo e substituir somente o adaptador nos testes. Porque: substituir tipo que você não controla acopla o teste ao comportamento de terceiros.
17. **DEVERIA** evitar cadeias de navegação em objetos recebidos (`a.b().c().d()`), objetos que só servem para chegar a outros (contexto, ambiente, gerenciador) e métodos estáticos que operam sobre parâmetros e precisariam ser substituídos. Porque: o teste precisa montar toda a cadeia, e o acoplamento a estruturas internas quebra o teste a cada mudança.
18. **DEVERIA** manter cada classe/módulo descritível sem a palavra "e". Campos usados em apenas alguns métodos e métodos independentes dentro de um mesmo tipo sugerem responsabilidades misturadas. Porque: classe que faz demais exige muito setup e testes que não isolam nada.
19. **DEVERIA** tratar a dificuldade de escrever o teste como informação sobre o design, e corrigir o design antes de recorrer a artifício no teste. Porque: o artifício (dublê profundo, acesso a estado privado, reflexão) esconde o acoplamento e o mantém.
20. **DEVERIA** incluir no sistema recursos explícitos de testabilidade quando o teste de ponta a ponta ou de integração precisar deles: modo determinístico (relógio, geradores e atrasos controlados), identidades e dados de teste marcados e segregados, pontos de inspeção de leitura (consultas de estado, filas observáveis, eventos emitidos), e ganchos de espera por condição em vez de pausas fixas. Porque: sem eles, os testes de nível mais alto dependem de sondagem às cegas e de dados reais.
21. **DEVERIA** isolar o código assíncrono e concorrente em uma camada fina e deixar a lógica em código síncrono. Porque: o objeto humilde assíncrono tem pouco comportamento a testar e o restante pode ser exercitado deterministicamente (ver [testes-e-qualidade/18-testes-de-sistemas-concorrentes-e-distribuidos](./18-testes-de-sistemas-concorrentes-e-distribuidos.md)).
22. **EVITAR** esperar com pausa fixa por resultado assíncrono. Usar notificação (callback, evento) quando houver; senão, sondar em intervalo curto com limite alto e erro de tempo esgotado específico, com tempos em constante configurável. Porque: pausa curta gera falsa falha, pausa longa deixa a suíte lenta.
23. **EVITAR** recursos de teste dentro do código de produção que alterem a lógica de negócio (`if modo_teste`, desvios por variável de ambiente no meio da regra). Porque: o código testado deixa de ser o código executado em produção e os desvios espalham-se.
24. **EVITAR** métodos ou campos públicos criados só para os testes lerem o estado interno quando o comportamento puder ser observado pela saída ou por uma consulta legítima do domínio. Porque: expõe detalhe de implementação e fixa a estrutura interna.
25. **EVITAR** relaxar o encapsulamento de forma geral (tornar tudo visível) para ganhar observabilidade. Porque: o teste passa a depender de detalhes, e cada refatoração quebra testes sem mudança de comportamento observável.
26. **EVITAR** testar a casca imperativa com testes unitários cheios de dublês e verificação de chamadas. Porque: replica a implementação; um número pequeno de testes de integração cobre a fiação e a persistência.
27. **EVITAR** que singletons, relógio, configuração e usuário corrente fiquem em contexto ambiente consultado de qualquer lugar. Porque: parecem convenientes e são justamente entradas ocultas; quando necessários, limitar a quem pode consultar e fornecer o valor de cima para baixo.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Código com muita lógica e muitas dependências | Extrair o núcleo puro (decisão) e deixar a orquestração fina | Se já é só orquestração, testar por integração |
| Regra depende do instante atual | Receber o instante como argumento no domínio; relógio injetado na orquestração | Relógio global só em código trivial sem regra de prazo |
| Regra depende de aleatoriedade ou de identificador gerado | Injetar o gerador; semente ou sequência fixa em teste | Se o valor não afeta o resultado, não precisa controlar |
| Regra precisa de dado externo no meio do cálculo | A casca busca antes, o núcleo recebe; ou dividir em verificação + execução | Se a consulta decide o fluxo, usar duas etapas explícitas |
| Dependência é não gerenciada (terceiro, mensageria, e-mail, relógio) | Porta própria e dublê no teste (spy escrito à mão quando possível) | Dependência gerenciada: usar a real em teste de integração |
| Há uma só implementação e nenhum motivo de variação | Não criar interface; usar a implementação real | Se houver variação ou fronteira de terceiro, criar a porta |
| Dependência é biblioteca de terceiros | Adaptador próprio mínimo, substituir só o adaptador | Se o tipo é estável e puro (valor), usar direto |
| O teste exige simular cadeia de objetos ou muito setup | Tratar como sinal de design: reduzir colaboradores, passar só o necessário | Se o setup é grande por natureza de integração, subir de nível de teste |
| O teste quebra a cada refatoração sem mudar comportamento | Trocar verificação de chamadas por verificação de saída/estado; reduzir acoplamento | Se o contrato com o colaborador é o comportamento (efeito para fora), manter verificação de interação |
| Estado global inevitável | Isolar em um ponto, resetar por teste, falhar alto no reset | Tentar eliminar via parâmetro ou dependência |
| Resultado assíncrono | Sondagem com limite e erro específico, ou notificação | Se dá, tornar a lógica síncrona e deixar a parte assíncrona mínima |
| Teste de nível alto precisa de dados e tempo controlados | Construir modo determinístico, identidades de teste e pontos de inspeção | Subir a lógica para nível mais baixo e testar lá |
| Dor do teste vem de infraestrutura real (banco, rede) | Provavelmente é teste de integração: aceitar o custo e manter poucos | Se a lógica pura está presa à infraestrutura, extrair |
| Lógica complexa e muitos colaboradores ao mesmo tempo | Dividir em núcleo e casca | Não aceitar como está |

> Nota (posição minoritária): a escola "mockista" aceita e até prefere verificação de comportamento com dublês, porque isso empurra o design para interfaces de papel (papéis pequenos) e "diga, não pergunte"; a escola clássica prefere objetos reais e verificação de estado e aceita, em troca, algumas consultas criadas para teste. A posição dominante nas fontes consultadas é minimizar o acoplamento do teste à implementação: preferir saída e estado a verificação de chamadas, e reservar dublês de interação para dependências não gerenciadas. Há também quem defenda testes com conexões reais a serviços de outras equipes; a posição dominante é eliminar o não determinismo dos testes de feedback rápido e verificar a fidelidade do dublê por testes de contrato periódicos (ver [testes-e-qualidade/10-testes-de-contrato](./10-testes-de-contrato.md)).

> Nota (nível de teste): nem toda dor de teste é defeito de design. Orquestradores e adaptadores têm muitas dependências por natureza, e o remédio é o teste de integração (ver [testes-e-qualidade/09-testes-de-integracao](./09-testes-de-integracao.md) e [testes-e-qualidade/03-estrategia-de-testes-piramide-e-trofeu](./03-estrategia-de-testes-piramide-e-trofeu.md)). Sinal de defeito de design: a dor aparece ao testar **regra de negócio**. Sinal de nível errado: a dor aparece ao testar **fiação, persistência ou protocolo** com dublês.

## Checklist

**Ao planejar**

- [ ] Cada módulo tem seu papel classificado: decisão (núcleo), orquestração (casca) ou adaptador.
- [ ] As fontes de não determinismo (tempo, aleatoriedade, identificadores, rede, arquivos, ambiente) foram listadas e cada uma tem ponto de substituição.
- [ ] As dependências não gerenciadas têm porta própria; as gerenciadas estão previstas para teste de integração.
- [ ] Nenhum estado global mutável está planejado; se houver, tem dono, reset e acesso restrito.
- [ ] Está definido como o resultado de cada decisão será observado (retorno, estado consultável, evento emitido), sem depender de log.
- [ ] Os recursos de testabilidade do sistema (modo determinístico, identidades de teste, pontos de inspeção, espera por condição) foram decididos para os níveis de teste altos.
- [ ] A fronteira entre núcleo e casca troca valores simples e imutáveis.
- [ ] O nível de teste esperado para cada tipo de módulo está definido (unitário para núcleo, integração para casca).

**Ao revisar**

- [ ] O código de decisão não lê relógio, aleatoriedade, rede, arquivo ou ambiente diretamente.
- [ ] Construtores e inicializadores só atribuem dependências.
- [ ] Não há criação de dependência dentro da lógica nem busca em localizador de serviço.
- [ ] Não há singleton, campo estático mutável ou contexto ambiente consultado pela lógica.
- [ ] A lógica não navega por cadeias de objetos nem recebe objetos só para extrair outro.
- [ ] Um teste de regra de negócio cabe em poucas linhas de preparação, sem dublê, ou com no máximo um por dependência não gerenciada.
- [ ] Os testes passam isolados e em ordem aleatória.
- [ ] Nenhum teste usa pausa fixa para esperar resultado assíncrono.
- [ ] Não há desvio por modo de teste dentro de regra de negócio.
- [ ] Nenhum membro ou campo foi exposto apenas para teste sem justificativa de domínio.
- [ ] Interfaces existem por motivo de variação ou de fronteira, não por hábito.
- [ ] Os testes verificam comportamento observável, não a sequência interna de chamadas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Teste precisa de banco, rede ou arquivo para verificar uma regra de cálculo | Extrair a regra para função pura; testar por entrada e saída |
| Teste de prazo ou expiração falha só em certas horas, no fim do mês ou perto da meia-noite | Injetar o relógio ou receber o instante; reinicializar o dublê a cada teste |
| Teste espera com pausa fixa e às vezes falha | Substituir por notificação ou sondagem com limite e erro específico |
| Construtor abre conexão, lê configuração ou inicia tarefa | Mover trabalho para uma fábrica ou para a casca; construtor só atribui |
| Teste de uma classe monta cadeia de cinco objetos para chegar ao que testa | Passar ao código só o que ele usa; remover navegação em cadeia |
| Teste passa sozinho e falha na suíte (ou o contrário) | Remover estado global ou compartilhado; resetar por teste; garantir independência de ordem |
| Dublê replica passo a passo a implementação (muitas expectativas de chamada) | Verificar saída ou estado; reservar verificação de interação para dependência não gerenciada |
| Todo teste exige o mesmo setup grande | Classe faz demais ou há dependência não necessária: dividir responsabilidades e reduzir parâmetros |
| Cada refatoração quebra dezenas de testes sem mudança de comportamento | Testes acoplados à implementação: subir a verificação para o contrato observável |
| Uma interface por classe, cada uma com uma só implementação, e dublês para todas | Remover interfaces sem variação; manter portas só para dependências não gerenciadas |
| Condicional `modo_teste` dentro da regra de negócio | Substituir a dependência na composição; manter a regra idêntica à de produção |
| Atributos privados tornados públicos só para os testes | Expor comportamento via saída ou consulta de domínio legítima |
| Orquestrador com regra de negócio embutida e testado só por mock | Extrair a regra para o núcleo; testar o orquestrador por integração |
| Gerador de identificadores ou de nomes aleatórios causa colisão ou falha intermitente | Injetar gerador com sequência previsível; deixar o gerador de teste devolver valor fixo para expor colisões |
| Dados de teste misturados com dados reais no ambiente de teste de ponta a ponta | Identidades de teste marcadas e segregadas, com criação e limpeza controladas pelo sistema |
| Teste só consegue verificar efeito lendo log | Emitir evento ou resultado estruturado observável; log não é contrato |
| Concorrência misturada com lógica, sem como controlar a ordem | Isolar a parte assíncrona em camada fina; lógica síncrona |
| Teste de serviço depende de ambiente de terceiros instável | Dublê controlado mais teste de contrato periódico fora do caminho crítico |
| Casca imperativa com muitos condicionais e testes unitários pesados | Mover condicionais para o núcleo; manter casca fina e coberta por poucos testes de integração |

## Exemplo agnóstico

Cenário: cobrança de assinatura vencida. Versão difícil de testar, depois versão testável.

```text
// ANTES: entradas ocultas (relógio, banco, rede) e decisão misturada com efeito
função processar_vencidas():
    agora = relógio_do_sistema()                       // não determinístico
    para cada a em banco.consultar("assinaturas vencidas antes de", agora):
        se a.tentativas < 3 e a.saldo_estimado > 0:    // regra de negócio
            resp = gateway_pagamento.cobrar(a.cliente, a.valor)  // rede
            se resp.ok: banco.gravar(a, status="paga")
            senão:      banco.gravar(a, tentativas=a.tentativas+1)

// DEPOIS: núcleo puro (decisão) + casca fina (efeitos)

// Núcleo: valores entram, valores saem. Sem relógio, sem E/S.
função decidir_cobrança(assinatura, agora, política) -> Decisão:
    se assinatura.vence_em > agora:                    retornar NÃO_VENCIDA
    se assinatura.tentativas >= política.max_tentativas: retornar SUSPENDER
    se assinatura.valor <= 0:                          retornar IGNORAR
    retornar COBRAR(assinatura.cliente, assinatura.valor)

função aplicar_resultado(assinatura, resultado_cobrança) -> NovoEstado:
    se resultado_cobrança.ok: retornar assinatura com status "paga"
    senão: retornar assinatura com tentativas + 1

// Portas (pertencem ao núcleo, linguagem de domínio)
interface RepositórioAssinaturas { vencidas_até(instante) -> lista; salvar(NovoEstado) }
interface Cobrador              { cobrar(cliente, valor) -> ResultadoCobrança }
interface Relógio               { agora() -> instante }

// Casca: orquestra. Poucos caminhos, sem regra de negócio.
função processar_vencidas(repo, cobrador, relógio, política):
    agora = relógio.agora()
    para cada a em repo.vencidas_até(agora):
        decisão = decidir_cobrança(a, agora, política)
        se decisão é COBRAR:
            repo.salvar(aplicar_resultado(a, cobrador.cobrar(decisão.cliente, decisão.valor)))
        senão se decisão é SUSPENDER:
            repo.salvar(a com status "suspensa")

// Testes
teste "assinatura no limite de tentativas é suspensa":                // unitário, sem dublê
    a = assinatura(vence_em = T0, tentativas = 3, valor = 50)
    afirmar decidir_cobrança(a, T0 + 1 dia, política(3)) == SUSPENDER

teste "assinatura ainda não vencida não é cobrada":                  // controla o tempo por argumento
    a = assinatura(vence_em = T0 + 1 dia, tentativas = 0, valor = 50)
    afirmar decidir_cobrança(a, T0, política(3)) == NÃO_VENCIDA

teste "casca grava resultado da cobrança":                           // integração, poucos casos
    repo = repositório_real_de_teste()
    cobrador = spy_escrito_à_mão(retorna = ok)
    relógio = relógio_fixo(T0 + 1 dia)
    repo.inserir(assinatura(vence_em = T0, tentativas = 0, valor = 50))
    processar_vencidas(repo, cobrador, relógio, política(3))
    afirmar repo.obter(id).status == "paga"
    afirmar cobrador.chamadas == [(cliente, 50)]
```

Pontos do exemplo: o tempo entra como argumento no núcleo e como serviço injetado na casca; o núcleo é testado por entrada e saída em microssegundos e cobre todos os caminhos da regra; a casca tem três ou quatro testes de integração; apenas a dependência não gerenciada (o cobrador externo) é substituída; o repositório é gerenciado e usa-se real.

## Referências

**Livros**

- Vladimir Khorikov, *Unit Testing Principles, Practices, and Patterns*, caps. 6 e 7 (estilos de teste, arquitetura funcional, objeto humilde, código supercomplicado) — https://dzx.fr/blog/unit-testing-principles-practices-patterns/ — embasa: classificação do código por complexidade e colaboradores; núcleo funcional e casca mutável; teste por saída; tempo como serviço injetado nos controladores e argumento no domínio; mocks só para dependências não gerenciadas; evitar interfaces de implementação única (leitura via resenha técnica detalhada do livro; texto do livro não aberto)
- Gerard Meszaros, *xUnit Test Patterns*, padrão Humble Object e vocabulário de dublês — https://martinfowler.com/bliki/HumbleObject.html — embasa: mover a lógica de elementos difíceis de testar para partes testáveis (leitura de página que resume o padrão e o atribui ao livro; livro não aberto)
- Michael Feathers, *Working Effectively with Legacy Code*, e Steve Freeman e Nat Pryce, *Growing Object-Oriented Software, Guided by Tests* (cap. 20, "Listening to the Tests") — (não aberto: citado por conhecimento consolidado) — embasa: a leitura de que a dificuldade de testar é informação sobre o design; cada regra com apoio em outras fontes abertas listadas aqui

**Artigos/papers**

- Martin Fowler, *Mocks Aren't Stubs* — https://martinfowler.com/articles/mocksArentStubs.html — embasa: verificação de estado versus de comportamento, estilos clássico e mockista e seus efeitos sobre o design e o acoplamento

**Blogs**

- Martin Fowler, *Eradicating Non-Determinism in Tests* — https://martinfowler.com/articles/nonDeterminism.html — embasa: causas de não determinismo (isolamento, assíncrono, serviços remotos, tempo, vazamento de recursos), relógio substituível, espera por condição, objeto humilde para código assíncrono, dublê controlado mais testes de contrato
- Miško Hevery, *Guide: Writing Testable Code* (repositório do guia) — https://github.com/mhevery/guide-to-testable-code — embasa: sintomas de código difícil de testar (trabalho no construtor, navegação em colaboradores, estado global e singletons, classe que faz demais)
- Martin Fowler, *Test Double* — https://martinfowler.com/bliki/TestDouble.html — embasa: vocabulário de dublês (dummy, fake, stub, spy, mock)

**Sites/guias de referência**

- Gary Bernhardt, *Functional Core, Imperative Shell* (Destroy All Software) — https://www.destroyallsoftware.com/screencasts/catalog/functional-core-imperative-shell — embasa: separação entre núcleo funcional e casca imperativa; testes do núcleo sem dublês; casca com poucos condicionais
- Gary Bernhardt, *Boundaries* (Destroy All Software) — https://www.destroyallsoftware.com/talks/boundaries — embasa: valores simples como fronteira entre componentes; relação entre isolamento, mutabilidade e testes unitários com e sem dublês
- Martin Fowler, *Humble Object* — https://martinfowler.com/bliki/HumbleObject.html — embasa: deixar o elemento difícil de testar com o mínimo de comportamento
