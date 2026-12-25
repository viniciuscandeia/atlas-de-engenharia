---
assunto: testes-e-qualidade
topico: dubles-de-teste
resumo: "Tipos de dublê (dummy, stub, spy, mock, fake), verificação de estado versus de interação, escolas clássica e mockista, e critérios para substituir ou não uma dependência sem congelar a implementação."
quando_ler: "ao decidir como isolar uma dependência num teste, ao escolher entre mock, stub e fake, ou ao revisar testes que quebram em refatorações sem mudança de comportamento"
relacionados: [testes-e-qualidade/05-anatomia-de-testes-e-test-smells, testes-e-qualidade/06-testabilidade, testes-e-qualidade/08-tdd, testes-e-qualidade/09-testes-de-integracao, testes-e-qualidade/10-testes-de-contrato, testes-e-qualidade/14-isolamento-hermeticidade-e-dependencias-externas]
---
# Dublês de teste

## Conceitos

**Dublê de teste** (*test double*) é qualquer objeto ou função que substitui, durante um teste, um colaborador real do código sob teste (SUT). O termo é genérico; os subtipos diferem pelo que o dublê faz e, principalmente, pela asserção que o teste passa a fazer. Os dublês existem para tornar testes rápidos, determinísticos e capazes de levar o SUT a estados difíceis de produzir com o colaborador real. Exigem um ponto de substituição (*seam*) no design; como criá-lo está em [Testabilidade](./06-testabilidade.md).

**Os cinco tipos (vocabulário de Meszaros, adotado por Fowler)**

| Tipo | O que faz | Asserção que induz |
|---|---|---|
| Dummy | Preenche um parâmetro obrigatório; nunca é usado de fato. | Nenhuma. Se for chamado, é defeito do teste. |
| Stub | Devolve respostas fixas e pré-programadas a chamadas. Não reage ao que não foi programado. | Sobre o **estado** ou a saída do SUT. |
| Spy | Stub que também registra como foi chamado (contagem, argumentos). | Consulta ao registro **depois** da execução. |
| Mock | Pré-programado com expectativas das chamadas que deve receber; falha em chamada inesperada ou faltante. É uma especificação de interação. | Sobre o **comportamento**: quais chamadas de saída o SUT fez. |
| Fake | Implementação funcional com atalhos que a tornam imprópria para produção (por exemplo, repositório em memória). | Sobre o **estado** do SUT ou do próprio fake. |

Dublê que verifica comportamento só é mock "de verdade" quando as expectativas são declaradas antes da execução; se a verificação é feita depois, sobre um registro, é spy. Na prática muitas bibliotecas chamam tudo de "mock". Use o vocabulário de papéis (stub, spy, mock, fake), não o nome da ferramenta.

**Verificação de estado e de interação**

- *Estado*: após exercitar o SUT, asserta-se o resultado devolvido e/ou o estado observável do SUT e dos colaboradores. Independe do caminho percorrido.
- *Interação* (comportamento): asserta-se que o SUT chamou certos colaboradores com certos argumentos. Depende do caminho.

**Entrada e saída.** Interações de **entrada** (consultas: o SUT pede dados) devem ser tratadas com stub. Interações de **saída** (comandos com efeito colateral: enviar mensagem, gravar, cobrar) são as candidatas a mock ou spy. Verificar chamadas feitas a um stub de consulta é o erro mais comum: a resposta já prova que a consulta aconteceu, e o teste passa a depender do "como".

**Detalhe de implementação e comportamento observável.** A comunicação entre objetos internos de um mesmo processo é detalhe de implementação: pode mudar numa refatoração sem que nenhum cliente perceba. A comunicação com sistemas externos (outro processo, outra equipe, outro serviço) faz parte do contrato observável e precisa permanecer compatível. Essa distinção é o critério central deste tópico: mock se justifica onde a chamada **é** o comportamento observável.

**Escolas**

- *Clássica (Detroit)*: usa objetos reais sempre que possível; dublê só quando o real é difícil de usar (lento, não determinístico, com efeito externo). Verifica estado. Menos acoplada à implementação; testes funcionam como mini-integração e podem detectar erros de colaboração. Custos: fixtures complexas, falhas em cascata quando um objeto muito usado quebra, testes grossos dificultam localizar a causa.
- *Mockista (Londres)*: dubla colaboradores com comportamento relevante e verifica interações. Conduz o design de fora para dentro: ao testar A, descobre-se o serviço S de que A precisa e define-se uma interface estreita de papel (*role interface*) antes de S existir. Falhas ficam isoladas no objeto com defeito e fixtures são simples. Custos: acoplamento às chamadas internas (refatoração quebra testes) e expectativas erradas produzem testes verdes que escondem defeitos.
- Na formulação original da técnica de mocks, o valor principal é **descoberta de interfaces e de papéis**, e não isolar o código de bibliotecas de terceiros. Mock é, antes de tudo, ferramenta de design.

**Posição prática dominante.** Preferir implementação real; usar fake quando o real não serve; usar stub para casos pontuais; restringir verificação de interação a comandos com efeito externo. Mock em todas as dependências mutáveis (mockismo estrito) e mock em toda dependência fora do processo (classicismo estrito) são ambos criticados por excesso.

**Dependências gerenciadas e não gerenciadas.** Gerenciada é a dependência fora do processo que só a sua aplicação acessa (o banco de dados da própria aplicação): seus efeitos não são observáveis por terceiros e ela deve ser usada **real** nos testes de integração. Não gerenciada é aquela que outros sistemas também enxergam (servidor de e-mail, barramento de mensagens, API de terceiros): suas interações são contrato observável; somente essas devem virar mock (comandos) ou stub (consultas).

## Regras

1. **DEVE** preferir a implementação real quando ela for rápida, determinística e de dependências simples (objetos de valor, coleções, lógica pura). Porque: fidelidade máxima e nenhum custo de manutenção do dublê.
2. **DEVE** substituir dependências lentas, não determinísticas (relógio, aleatoriedade, rede) ou com efeito externo irreversível (cobrança, envio de mensagem). Porque: sem isso o teste fica lento, instável ou perigoso.
3. **DEVE** tratar interações de entrada com stub e verificar o resultado do SUT, não as chamadas ao stub. Porque: asserir consultas congela o caminho de implementação sem validar comportamento.
4. **DEVE** limitar verificação de interação (mock/spy) a comandos com efeito colateral em dependência não gerenciada, ou a casos em que o estado não revela o que importa (por exemplo, quantas vezes um cache consultou a origem). Porque: nesses casos a chamada é o comportamento observável.
5. **DEVE** usar a dependência gerenciada real (por exemplo, banco de dados da própria aplicação em instância de teste) nos testes de integração em vez de dublê. Porque: mapeamentos, restrições e transações só são exercitados no real. Ver [Testes de integração](./09-testes-de-integracao.md).
6. **NÃO DEVE** criar dublê para tipos que você não controla (biblioteca de terceiros, tipos da plataforma, API externa). Em vez disso, crie um adaptador fino de sua propriedade, expresso nos termos da aplicação, e dubele o adaptador; cubra o adaptador com teste de integração contra o real. Porque: sem poder mudar o tipo, o mock vira cópia do que você *acha* que a dependência faz e continua verde quando ela muda. Ver também [Testes de contrato](./10-testes-de-contrato.md).
7. **NÃO DEVE** dublar o próprio SUT, nem objetos de valor, nem objetos sem colaboradores (cálculos, estruturas de dados). Porque: o teste deixa de exercitar código de produção; para esses objetos basta asserir o valor devolvido.
8. **DEVERIA** dublar apenas vizinhos imediatos do SUT. Se montar o teste exige uma rede de mocks encadeados, revise o design (violação de "diga, não pergunte") ou teste outro objeto. Porque: a dificuldade de montagem é sintoma de acoplamento excessivo.
9. **DEVERIA** especificar o mínimo necessário: só as chamadas que fazem parte do requisito, com argumentos relevantes; nada sobre ordem ou contagem quando irrelevantes. Porque: especificação além do necessário gera teste frágil que quebra em mudanças não relacionadas.
10. **DEVERIA** tornar explícito o que não deve acontecer (por exemplo, "nenhuma notificação enviada quando a validação falha") quando isso for requisito. Porque: omitir a chamada no teste não diz ao leitor se ela é erro.
11. **DEVE** manter o comportamento do dublê trivial e óbvio. Dublê que interpreta entrada para decidir a saída é sinal de responsabilidade mal alocada e arrisca testar a infraestrutura de teste. Porque: lógica no dublê não é verificada por ninguém.
12. **DEVE** dar a fakes **dono**: a equipe que mantém a API real cria e mantém o fake, e o fake tem testes próprios executados contra o fake e contra a implementação real (mesma suíte nos dois). Porque: fake sem verificação contra o real deriva silenciosamente e deixa de representar a produção.
13. **DEVERIA** exigir fidelidade de contrato, não de desempenho: mesmas saídas e mesmas transições de estado para a mesma entrada; latência e uso de recursos podem diferir. Porque: o fake serve para validar lógica do cliente, não carga.
14. **DEVE** complementar testes com dublês por testes de escopo maior (integração, contrato, ponta a ponta) que exercitem as dependências reais. Porque: dublê prova que o SUT segue o contrato *assumido*, não que o contrato assumido é verdadeiro.
15. **EVITAR** stub por ferramenta em dezenas de pontos de um mesmo teste. Porque: o teste vira detalhe de implementação, torna-se ilegível e "afirma" respostas que o real pode nunca dar.
16. **EVITAR** dublar para contornar design intestável (construção de dependências dentro do SUT, estado global). Porque: o mock mascara o problema; corrija o ponto de substituição. Ver [Testabilidade](./06-testabilidade.md).
17. **DEVERIA** marcar tipos amplamente usados como "não dublar" quando a API real tem muitos consumidores, e publicar junto um fake oficial. Porque: dezenas de mocks independentes divergem do contrato e dificultam evoluir a API.

## Decisões

| Se a dependência é | Faça | Senão |
|---|---|---|
| Lógica pura, objeto de valor, coleção, rápida e determinística | Usar a real | Ver linhas seguintes |
| Banco de dados exclusivo da aplicação (gerenciada) | Real em teste de integração; no teste unitário, preferir isolar a lógica de domínio para dispensá-la | Fake em memória só se o comportamento exercitado for simples e o fake for verificado |
| Relógio, aleatoriedade, gerador de identificador | Injetar fonte controlável (stub ou fake simples) | Passar o valor como parâmetro |
| Consulta a sistema externo ou serviço lento (entrada) | Stub com a resposta necessária; asserir o resultado | Fake mantido pelo dono, se vários testes precisam de comportamento realista |
| Comando com efeito externo (enviar mensagem, cobrar, publicar evento) | Mock ou spy na fronteira; asserir a chamada e os argumentos relevantes | Se o efeito é observável no estado (por exemplo, registro em outbox), asserir o estado |
| API de terceiros ou tipo que você não controla | Adaptador próprio fino; dubar o adaptador; teste de integração do adaptador | Contrato verificado (ver [Testes de contrato](./10-testes-de-contrato.md)) |
| Colaborador interno do mesmo módulo | Real | Dubar só se difícil de montar, e então revisar o design |
| Cache ou otimização cujo estado não revela acertos | Spy/mock para contar consultas à origem | Asserir estado se o cache expõe métricas |
| Parâmetro obrigatório irrelevante ao cenário | Dummy | Builder com padrão neutro |
| Objeto com muitos consumidores e comportamento rico | Fake oficial do dono, com suíte compartilhada contra o real | Mock local apenas para estados de erro específicos |

| Se o estilo de trabalho é | Faça | Senão |
|---|---|---|
| Modelar o domínio primeiro, de dentro para fora | Escola clássica: real e estado | Mockista, se objetos ficam sem comportamento |
| Projetar de fora para dentro, descobrindo papéis e interfaces | Mockista **nas fronteiras de papel**, com testes de aceitação acima | Clássica quando os papéis já existem |
| Falhas em cascata dificultam o diagnóstico | Reduzir a granularidade dos testes; dublar vizinhos instáveis | Aceitar a cascata se a suíte é rápida |
| Refatorações frequentes quebram testes sem mudança de comportamento | Trocar asserções de interação por asserções de estado; remover mocks de colaboradores internos | Manter só os mocks em fronteira externa |

> Nota (posição minoritária): a escola mockista sustenta que a verificação de interações entre objetos internos é desejável porque conduz o design (papéis estreitos, "diga, não pergunte"), mesmo ao custo de acoplamento. A posição dominante em guias recentes é restringir interação a comandos em fronteiras não gerenciadas e preferir real e fake internamente. Quem adota mockismo deve compensar com testes de aceitação do sistema e interfaces de papel estáveis. Também é minoritária a leitura de que "não dubar o que você não controla" seja regra absoluta: é diretriz, com exceções quando a dependência é estável e pequena e há teste de integração cobrindo-a.

## Checklist

**Ao planejar**

- [ ] A dependência é gerenciada ou não gerenciada? Só as não gerenciadas viram mock.
- [ ] Existe versão real rápida e determinística? Então use-a.
- [ ] O ponto de substituição existe no design (parâmetro, interface de papel)? Se não, corrigir o design antes de dubar.
- [ ] Tipos de terceiros estão atrás de adaptador de sua propriedade?
- [ ] Haverá teste de integração/contrato que exerça o que o dublê assume?
- [ ] Se for usar fake: quem é o dono e qual suíte o verifica contra o real?

**Ao revisar**

- [ ] O teste asserta resultado ou estado sempre que possível; interação só em comando de fronteira?
- [ ] Nenhum stub de consulta tem chamadas verificadas?
- [ ] Nenhum mock de objeto de valor, de tipo de terceiro ou do próprio SUT?
- [ ] Refatorar sem mudar comportamento não quebraria o teste? (Simule mentalmente renomear/reordenar chamadas internas.)
- [ ] O teste falharia se a produção estivesse quebrada? (Remova a lógica sob teste: ele deve ficar vermelho.)
- [ ] Quantidade de configuração de dublês é pequena frente à asserção?
- [ ] Há lógica dentro de stub ou mock? Remover. Em fake, cada regra implementada tem caso na suíte compartilhada?
- [ ] O fake mudou junto com a implementação real, e a suíte compartilhada continua verde nos dois?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Teste quebra ao renomear método interno ou reordenar chamadas, sem mudança de comportamento | Trocar interação por estado; dublar só fronteira externa. |
| Teste passa com a lógica de produção apagada ou quebrada | Asserir resultado real; reduzir dublês; adicionar teste de integração. |
| Setup do teste tem mais linhas que a asserção | Revisar design (vizinhos demais), usar fake ou objeto real. |
| Mock de biblioteca de terceiros (resposta "inventada") | Adaptador próprio + teste de integração contra o real. |
| Mock encadeando mocks (retorna mock que retorna mock) | Violação de "diga, não pergunte"; introduzir papel que esconda a navegação. |
| Verificação de chamadas a um stub de consulta | Remover; asserir só o resultado do SUT. |
| Dublê contém `if`, parsing ou laço | Mover a lógica para dado fixo do teste ou para um fake verificado. |
| Fake divergente da produção (aceita entrada que o real rejeita) | Suíte de contrato rodando contra fake e real, com um caso por regra que o fake promete, inclusive as de rejeição; dono mantém ambos. |
| Cada equipe escreve seu próprio mock da mesma API | Fake oficial do dono, publicado junto da API. |
| Mock de objeto de valor ou de estrutura sem colaboradores | Instanciar o real com builder. |
| Mock do banco de dados da própria aplicação em toda a suíte | Banco real em integração; isolar domínio puro para o unitário. |
| Cobertura alta com poucos defeitos detectados | Revisar proporção de dublês; ver [Anatomia de testes e test smells](./05-anatomia-de-testes-e-test-smells.md). |
| Teste com asserção de ordem/contagem de chamadas irrelevantes | Especificar só o requisito. |

## Exemplo agnóstico

Cenário: serviço de pedidos confirma um pedido, consulta estoque (entrada), grava (dependência gerenciada) e notifica o cliente (comando em dependência não gerenciada).

```
// Papéis (interfaces estreitas, de propriedade da aplicação)
interface Estoque       { disponivel(sku) -> inteiro }                 // consulta
interface RepositorioPedidos { salvar(pedido); buscar(id) -> pedido }  // gerenciada
interface Notificador   { avisar(cliente, mensagem) }                  // comando externo

// Fake mantido pelo dono do repositório
class RepositorioPedidosEmMemoria implements RepositorioPedidos {
    mapa = {}
    salvar(p)  { se p.id em mapa: erro IdDuplicado      // mesma regra do real
                 mapa[p.id] = copia(p) }
    buscar(id) { return copia(mapa[id]) ou erro NaoEncontrado }
}

// Suíte de contrato: roda contra o fake E contra o repositório real
suite ContratoRepositorioPedidos(fabrica):
    teste "buscar devolve o que foi salvo":
        r = fabrica(); r.salvar(pedido(1)); asserir r.buscar(1) == pedido(1)
    teste "buscar inexistente sinaliza NaoEncontrado":
        asserir_erro NaoEncontrado em fabrica().buscar(99)
    teste "salvar id já existente sinaliza IdDuplicado":
        r = fabrica(); r.salvar(pedido(1)); asserir_erro IdDuplicado em r.salvar(pedido(1))
// executada com fabrica = EmMemoria e fabrica = RepositorioReal; cada fabrica() devolve repositório vazio
// toda regra que o fake promete tem um caso aqui: sem o terceiro, um fake que sobrescreve passaria

// Teste 1: stub (entrada) + fake (estado) + estado final — sem mocks
teste "confirma pedido quando há estoque":
    estoque = stub Estoque { disponivel(_) -> 10 }
    repo    = new RepositorioPedidosEmMemoria()
    notif   = dummy Notificador                  // irrelevante neste cenário
    servico = new ServicoPedidos(estoque, repo, notif)

    servico.confirmar(pedido(1, sku="A", qtd=2))

    asserir repo.buscar(1).situacao == CONFIRMADO   // estado, não chamadas

// Teste 2: spy/mock somente no comando externo
teste "avisa o cliente exatamente uma vez ao confirmar":
    notif   = spy Notificador
    servico = new ServicoPedidos(stub_estoque_ok, new RepositorioPedidosEmMemoria(), notif)

    servico.confirmar(pedido(1, cliente="c7"))

    asserir notif.chamadas == [ avisar("c7", mensagem_de_confirmacao(1)) ]

// Teste 3: o que NÃO deve acontecer
teste "não avisa nem grava quando falta estoque":
    estoque = stub Estoque { disponivel(_) -> 0 }
    repo    = new RepositorioPedidosEmMemoria()
    notif   = spy Notificador
    servico = new ServicoPedidos(estoque, repo, notif)

    asserir_erro SemEstoque em servico.confirmar(pedido(1, sku="A", qtd=2))

    asserir notif.chamadas == []
    asserir_erro NaoEncontrado em repo.buscar(1)

// Nunca: verificar que estoque.disponivel("A") foi chamada (consulta), nem
// dubar a biblioteca do cliente HTTP do notificador. O Notificador real é um
// adaptador próprio, coberto por teste de integração contra o serviço externo
// ou por teste de contrato.
```

## Referências

**Livros**

- Titus Winters, Tom Manshreck, Hyrum Wright (orgs.), *Software Engineering at Google*, cap. 13 "Test Doubles" — https://abseil.io/resources/swe-book/html/ch13.html — embasa: preferir implementação real, fake mantido pelo dono e verificado por testes de contrato, stubbing e interaction testing com moderação, riscos de fragilidade e de divergência do contrato.
- Gerard Meszaros, *xUnit Test Patterns: Refactoring Test Code* (não aberto: citado por conhecimento consolidado; capítulos "Test Double Patterns" e "Behavior Verification"/"State Verification"); o vocabulário dummy, stub, spy, mock e fake e a distinção entre verificação de estado e de comportamento foram confirmados em fonte aberta (Fowler, abaixo). Páginas do livro no site oficial não foram acessíveis neste ambiente.
- Steve Freeman, Nat Pryce, *Growing Object-Oriented Software, Guided by Tests* (não aberto: citado por conhecimento consolidado; capítulos sobre mocks e "Only Mock Types You Own"); a regra de não dublar tipos que não se controla e o uso de mocks para descoberta de papéis foram confirmados no artigo dos mesmos autores (abaixo).
- Vladimir Khorikov, *Unit Testing Principles, Practices, and Patterns* (não aberto: citado por conhecimento consolidado; capítulos sobre mocks e dependências gerenciadas e não gerenciadas); as regras foram confirmadas no post do autor (abaixo).

**Artigos/papers**

- Steve Freeman, Nat Pryce, Tim Mackinnon, Joe Walnes, "Mock Roles, not Objects", OOPSLA 2004 — https://www.jmock.org/oopsla2004.pdf — embasa: mock como técnica de descoberta de interfaces de papel, "only mock types you own", especificar o mínimo, não adicionar comportamento ao mock, mockar só vizinhos imediatos, não usar mock em objetos de fronteira.

**Blogs**

- Martin Fowler, "Mocks Aren't Stubs" — https://martinfowler.com/articles/mocksArentStubs.html — embasa: definições dos cinco tipos, estado versus comportamento, escolas clássica e mockista, prós, contras e critérios de escolha.
- Martin Fowler, "TestDouble" — https://martinfowler.com/bliki/TestDouble.html — embasa: origem do termo e definições resumidas dos tipos.
- Google Testing Blog, "Testing on the Toilet: Don't Overuse Mocks" — https://testing.googleblog.com/2013/05/testing-on-toilet-dont-overuse-mocks.html — embasa: excesso de mocks dificulta o teste e mascara design; alternativas (fake em memória, versão local); mock para estados pontuais. A página aberta trouxe trechos e comentários, não o artigo completo.
- Vladimir Khorikov, "When to Mock" — https://enterprisecraftsmanship.com/posts/when-to-mock/ — embasa: dependências gerenciadas e não gerenciadas, mock para comandos e stub para consultas, comunicação interna como detalhe de implementação, crítica a ambos os extremos das escolas.

**Sites/guias de referência**

- Guia "How to write good tests" da documentação de uma biblioteca de mocks (wiki do projeto) — https://github.com/mockito/mockito/wiki/How-to-write-good-tests — embasa: não dubar tipos que não possui, não dubar objetos de valor, não dubar tudo; a regra apresentada como orientação, não proibição absoluta.
- xunitpatterns.com — tentativa de abrir `Test Double.html` e `Mock Object.html` falhou (conexão recusada); não usado como fonte aberta.
