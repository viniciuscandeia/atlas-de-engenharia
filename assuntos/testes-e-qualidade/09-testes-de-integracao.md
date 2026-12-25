---
assunto: testes-e-qualidade
topico: testes-de-integracao
resumo: "Como testar o código junto com as dependências reais que ele usa (banco, fila, cache, arquivos, serviços vizinhos), com isolamento, espera por efeitos assíncronos sem sleep e velocidade suficiente para rodar a cada mudança."
quando_ler: "ao escrever ou revisar testes de repositórios, consultas, mapeamentos, transações, consumidores de fila ou clientes de serviços vizinhos, e ao decidir entre dependência real descartável e substituto em memória"
relacionados: [testes-e-qualidade/02-niveis-e-escopos-de-teste, testes-e-qualidade/03-estrategia-de-testes-piramide-e-trofeu, testes-e-qualidade/07-dubles-de-teste, testes-e-qualidade/10-testes-de-contrato, testes-e-qualidade/13-dados-de-teste, testes-e-qualidade/14-isolamento-hermeticidade-e-dependencias-externas, testes-e-qualidade/19-testes-flaky, testes-e-qualidade/20-suite-de-testes-em-escala, banco-de-dados/11-acesso-a-dados-pela-aplicacao, banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/15-migrations-de-schema]
---
# Testes de integração

## Conceitos

**Definição de trabalho.** Teste de integração verifica que o código sob teste funciona corretamente quando conectado a código ou sistemas desenvolvidos separadamente: banco de dados, broker de mensagens, cache, sistema de arquivos, serviço vizinho. O termo é ambíguo na prática; sempre declare qual das duas formas abaixo está em uso.

- **Integração estreita**: exercita apenas o trecho do seu serviço que fala com uma dependência, uma fronteira por vez. Pode usar a dependência real (banco descartável) ou um dublê do outro lado (serviço vizinho simulado). Muitos testes pequenos, com escopo próximo ao de um teste de unidade e rodados com a mesma ferramenta.
- **Integração ampla**: exercita caminhos que atravessam vários serviços reais ao mesmo tempo. Exige ambiente completo, rede e dados em todos os serviços. Na prática é teste de sistema ou ponta a ponta; veja [11-testes-ponta-a-ponta-e-de-aceitacao](./11-testes-ponta-a-ponta-e-de-aceitacao.md).

Este tópico trata principalmente da forma estreita, que é a que deve dominar o portfólio de integração.

**O que o teste de integração prova e o de unidade não prova.** O teste de unidade, com a fronteira substituída por dublê, prova a lógica. Ele não prova nada sobre a fronteira em si. O teste de integração prova:

1. A consulta é sintaticamente válida e devolve as linhas certas no motor real (filtros, ordenação, paginação, junções, tratamento de nulos, collation, precisão numérica, fuso).
2. O mapeamento entre objeto e linha, ou entre objeto e mensagem, serializa e desserializa sem perda (campos opcionais, enums, datas, decimais, unicode).
3. As restrições do schema (chave única, chave estrangeira, not null, check) realmente rejeitam o que a regra de negócio assume que rejeitam, e o código traduz a violação no erro de domínio correto.
4. As fronteiras transacionais fazem o que se espera: tudo-ou-nada, visibilidade após commit, comportamento sob concorrência e deadlock.
5. A ligação (configuração, credenciais, cadeia de conexão, injeção de dependência, nomes de filas e tópicos) está correta. Um repositório com consulta gerada pelo framework ainda precisa de teste porque ele prova a ligação, não só a consulta.
6. Consumidores e produtores assíncronos reagem ao comportamento real do broker: entrega ao-menos-uma-vez, reentrega, mensagem venenosa, fila de mensagens mortas, ordem.
7. O cliente de um serviço vizinho monta requisições corretas e interpreta respostas, incluindo erro, timeout e payload inesperado.

**Modelo mental: fronteira, não fluxo.** Cada teste estreito escolhe uma fronteira (código ↔ banco, código ↔ fila, código ↔ HTTP externo) e prova só ela. Regras de negócio ficam em testes de unidade; jornadas ficam em poucos testes amplos. Teste de integração que reverifica regra de negócio duplica custo sem ganho.

**Dependência real descartável.** Instância real da dependência, criada para a suíte (ou por teste), com o mesmo motor e versão compatível com produção, destruída ao fim. Remove a classe inteira de divergência de comportamento entre teste e produção.

**Substituto em memória.** Implementação leve que imita a dependência (banco embutido de outro motor, broker simulado em processo). É rápido e dispensa instalação, mas é outro software: dialeto SQL, tipos, modo de isolamento, travas, índices, funções e semântica de erro divergem. O risco é teste verde com defeito em produção.

**Divergência de duplo.** Dublê de serviço vizinho só é confiável enquanto fiel ao real. Teste estreito com dublê deve ser acompanhado de verificação do dublê por contrato ([10-testes-de-contrato](./10-testes-de-contrato.md)).

**Efeito eventual.** Resultado que aparece depois de um intervalo não determinístico (consumidor processa a mensagem, projeção é atualizada, cache expira). O teste não pode assumir quando; deve observar até a condição valer, com limite de tempo. Asserção de ausência ("não houve segunda cobrança") exige antes um sinal positivo de que o trabalho terminou; sem ele, nenhum prazo a torna correta. Fila vazia não é esse sinal: a mensagem pode ter sido entregue e ainda estar em processamento.

**Fora do escopo deste tópico.** Técnica de migrations: [banco-de-dados/15-migrations-de-schema](../banco-de-dados/15-migrations-de-schema.md). Compatibilidade entre serviços por contrato: [10-testes-de-contrato](./10-testes-de-contrato.md). Provisionamento de ambientes: ver [infraestrutura-e-runtime](../infraestrutura-e-runtime/).

## Regras

1. **DEVE** escrever testes de integração para toda fronteira que serializa, desserializa, consulta ou persiste: consultas, mapeamentos, transações, restrições, consumidores, produtores e clientes de serviços vizinhos. Porque: é exatamente o código que testes de unidade com dublê não conseguem verificar.
2. **DEVE** testar uma fronteira por teste, com as demais dependências substituídas ou ausentes. Porque: falha aponta uma causa, e o teste continua rápido e estreito.
3. **DEVE** usar, para banco e broker de produção, dependência real do mesmo motor e de versão compatível, criada de forma descartável (instância efêmera sob demanda). Porque: substituto em memória valida o substituto, não o sistema.
4. **DEVE** subir o schema do banco de teste pelo mesmo mecanismo de migrations usado em produção, uma vez por suíte (ou por instância). Porque: o teste prova também que as migrations produzem o schema que o código espera e deixa o schema versionado como fonte única.
5. **DEVE** garantir que cada teste parta de estado conhecido e não dependa de outro teste nem de ordem de execução. Porque: estado compartilhado vazando entre testes gera falhas intermitentes difíceis de diagnosticar.
6. **DEVE** escolher uma única estratégia de isolamento por suíte e aplicá-la de modo uniforme (veja Decisões). Porque: misturar estratégias deixa resíduo imprevisível.
7. **DEVE** limpar dados no início do teste ou da suíte (ou garantir dados únicos por teste), e não apenas no fim. Porque: um teste interrompido não executa a limpeza final e deixa lixo para o seguinte.
8. **DEVE** confirmar a gravação no teste de persistência por uma leitura feita em unidade de trabalho e conexão separadas daquela que gravou. Porque: leitura na mesma sessão pode ser servida do cache de objetos e esconder falha de mapeamento ou de commit.
9. **DEVE** esperar efeitos assíncronos por observação com limite de tempo: repetir a verificação em intervalo curto até que valha ou o prazo estoure, com mensagem de falha que nomeia a condição esperada. Porque: espera fixa ou é longa demais (suíte lenta) ou é curta demais (falha sob carga).
10. **DEVE** deixar o prazo máximo de espera generoso (ordem de segundos a dezenas de segundos) e o intervalo de observação curto (dezenas a centenas de milissegundos). Porque: o teste passa assim que a condição vale, então prazo largo só custa tempo em caso de falha real.
11. **DEVE** testar consumidores contra redelivery: processar a mesma mensagem duas vezes e verificar que o estado final é o mesmo, só depois de as duas entregas terminarem de ser tratadas. Porque: a maioria dos brokers entrega ao-menos-uma-vez.
12. **DEVE** testar o caminho de falha do consumo: mensagem malformada seguida de válida (o consumidor continua), falha persistente (reentrada limitada e envio à fila de mensagens mortas, sem perda). Porque: é o comportamento que mais quebra em produção e o que menos se testa.
13. **DEVE** usar nomes únicos de fila, tópico, bucket, chave de cache ou prefixo por teste (ou por execução) quando o recurso é compartilhado e não pode ser recriado barato. Porque: elimina colisão sem precisar de limpeza global.
14. **DEVE** manter dados mínimos e explícitos em cada teste: criar apenas as linhas relevantes ao comportamento, com construtores de dados de teste ([13-dados-de-teste](./13-dados-de-teste.md)). Porque: seeds enormes compartilhados escondem a causa da falha e acoplam testes.
15. **DEVERIA** aplicar a mesma configuração de acesso a dados de produção (mapeamento, serialização, pool, modo de isolamento) no teste. Porque: configuração divergente reintroduz o risco que a dependência real eliminou.
16. **DEVERIA** reaproveitar o código de produção para preparar e verificar estado quando isso não mascara defeito (por exemplo, usar o repositório real para ler o resultado), e usar acesso direto ao banco apenas na verificação independente (regra 8). Porque: reduz código de teste sem perder a prova de persistência.
17. **DEVERIA** executar a parte estreita rápida junto com os testes de unidade no mesmo estágio do pipeline, e separar a parte lenta (broker pesado, serviços vizinhos reais) em estágio próprio. Porque: o critério de posicionamento é velocidade e escopo, não o rótulo do teste.
18. **DEVERIA** reutilizar uma instância da dependência por suíte (ou por processo de teste) e isolar por teste dentro dela, em vez de criar uma instância por teste. Porque: o custo dominante é o arranque da dependência.
19. **DEVERIA** limitar paralelismo a unidades que não compartilham recurso (um banco ou schema por processo de teste), ou rodar serialmente os testes que dividem recurso. Porque: paralelismo sobre recurso comum reintroduz interferência.
20. **EVITAR** substituto em memória de motor diferente para testar consultas, restrições, transações ou travas. Porque: a divergência é invisível justamente onde o teste importa. É aceitável quando o objetivo é só ligação trivial ou quando o substituto é do mesmo motor.
21. **EVITAR** espera fixa (dormir N segundos) para aguardar efeito assíncrono. Porque: é a principal fonte de testes flaky nesta categoria ([19-testes-flaky](./19-testes-flaky.md)).
22. **EVITAR** teste de integração que reverifica regra de negócio já coberta em unidade. Porque: multiplica custo e acopla regra à infraestrutura.
23. **EVITAR** testes de integração contra ambiente compartilhado ou de produção. Porque: tráfego de teste polui dados, logs e capacidade, e o teste passa a depender da disponibilidade de terceiros.
24. **EVITAR** dublê que o time não verifica. Porque: dublê desatualizado dá confiança falsa; pareie com teste de contrato.
25. **EVITAR** dependência entre testes por dados deixados por outro teste ou por ordem de execução. Porque: impede executar um teste isolado e paralelizar.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A dependência é um recurso gerenciado pelo seu serviço (banco da aplicação, fila própria, cache próprio) | Use a dependência real, efêmera, com schema vindo das migrations reais | Se ela é de outro time ou de terceiro, use dublê de integração estreita e verifique o dublê por contrato |
| O teste verifica consulta, restrição, transação, trava, tipo de dado ou tratamento de erro do banco | Banco real do mesmo motor | Substituto em memória só se for do mesmo motor, ou se o teste cobre ligação trivial |
| O motor de produção é caro ou impossível de subir localmente (serviço gerenciado proprietário) | Use o emulador oficial do fornecedor mais uma pequena camada de testes contra instância dedicada de teste | Registre explicitamente o risco de divergência e cubra com teste em ambiente de teste do tipo staging |
| Os testes escrevem pouco e o banco suporta transações aninhadas ou savepoints | Transação revertida ao fim de cada teste | Limpeza por truncamento ou exclusão em ordem de dependência |
| O código sob teste abre suas próprias transações, confirma depois do commit (ouvintes pós-commit, outbox, consumidores) | Não use rollback; use limpeza por truncamento no início, ou banco/schema por teste | Transação revertida (mais rápida) |
| Muitos testes, alto paralelismo, alto custo de truncamento | Schema ou banco por worker, com clone a partir de modelo já migrado | Uma instância serial com truncamento antes de cada teste |
| Cada teste cria o recurso (fila, tópico, bucket) com nome único | Dispense limpeza global; remova no fim por conveniência | Limpe o recurso compartilhado antes de cada teste |
| Efeito assíncrono observável por consulta ao estado ou por captura de mensagem de saída | Observação com limite de tempo e intervalo curto | Exponha ponto de sincronização de teste (sinal de conclusão, latch, contador) apenas se não houver estado observável ou se a asserção for de ausência |
| O consumidor puder ser acionado direto (handler chamado com a mensagem) | Teste a lógica do handler e o mapeamento da mensagem sem broker, e mantenha poucos testes com broker real para entrega, reentrega e mensagem morta | Teste tudo via broker real, com poucos cenários |
| A suíte de integração passa de poucos minutos | Separe em camadas: estreita rápida a cada mudança, ampla/lenta no merge ou agendada | Otimize arranque e reuso de instância antes de cortar cobertura |
| O fluxo cruza vários serviços reais | Teste amplo, em número mínimo (fumaça), em ambiente de teste | Prefira estreito com dublê verificado por contrato |

**Estratégias de isolamento: comparação.**

| Estratégia | Prós | Contras | Quando |
|---|---|---|---|
| Transação revertida por teste | Rápida, sem resíduo, simples | Não vale se o código sob teste faz commit próprio ou usa outra conexão; esconde comportamento pós-commit | Camada de persistência simples, uma conexão |
| Limpeza (truncar ou excluir) antes de cada teste | Funciona com commit real | Mais lenta; exige ordem por chaves estrangeiras ou desativar restrições temporariamente | Teste com commit real, outbox, concorrência |
| Recurso por teste (schema, banco, fila, prefixo) | Isolamento total; permite paralelismo | Custo de criação; precisa de modelo clonável | Suíte grande e paralela |
| Instância descartável por suíte, sem isolamento interno | Máxima simplicidade | Só serve a poucos testes serializados | Suíte minúscula |

**Seleção entre limpar no início e no fim.** Limpar no início é obrigatório para robustez; limpar no fim é complemento opcional.

> Nota (posição minoritária): parte dos autores aceita banco em memória de outro motor como padrão por simplicidade e velocidade (Fowler, no guia da pirâmide prática, apresenta esse caminho e o chama de arriscado). A posição dominante em guias recentes, e adotada aqui, é preferir instância real descartável, porque a diferença de custo praticamente sumiu quando a dependência sobe em segundos e é reutilizada por suíte.

> Nota (posição minoritária): há quem trate "teste de integração" como o que aqui se chama de unidade sociável (várias classes reais, sem fronteira externa), como nas formas de portfólio tipo troféu. Aqui, integração significa atravessar uma fronteira de processo ou de propriedade. Confirme o significado ao ler outras fontes ([03-estrategia-de-testes-piramide-e-trofeu](./03-estrategia-de-testes-piramide-e-trofeu.md)).

## Checklist

**Ao planejar**

- [ ] Listei as fronteiras do serviço (banco, fila, cache, arquivos, serviços vizinhos) e marquei qual teste estreito cobre cada uma.
- [ ] Para cada fronteira, decidi: dependência real efêmera, emulador do mesmo motor, ou dublê verificado por contrato.
- [ ] O schema de teste é criado pelas migrations de produção, uma vez por instância.
- [ ] Escolhi a estratégia de isolamento (transação revertida, limpeza, recurso por teste) e ela é compatível com commits que o código sob teste faz.
- [ ] Defini como a suíte roda em paralelo: instância ou schema por worker, ou serial para recurso compartilhado.
- [ ] Defini o mecanismo único de espera por efeito assíncrono (observação com limite de tempo) e seus valores padrão de prazo e intervalo.
- [ ] Estimei o tempo da suíte estreita e decidi o estágio do pipeline em que cada camada roda.
- [ ] Defini onde ficam os testes amplos e o número máximo deles.

**Ao revisar**

- [ ] O teste prova algo sobre a fronteira (consulta, mapeamento, restrição, transação, entrega), e não regra de negócio.
- [ ] A leitura que confirma a gravação usa sessão ou conexão diferente da gravação.
- [ ] Nenhum teste depende de ordem, de dados de outro teste ou de seed global opaco.
- [ ] A limpeza ocorre no início (ou os dados são únicos), não só no fim.
- [ ] Não há espera fixa; toda espera é observação com limite de tempo e mensagem de falha clara.
- [ ] Toda asserção de ausência espera antes um sinal de término, e não "fila vazia".
- [ ] Consumidor testado para reentrega (idempotência), mensagem malformada e falha persistente com fila de mensagens mortas.
- [ ] Teste com rollback não está verificando algo que só acontece após commit.
- [ ] Nomes de recursos compartilhados são únicos por teste ou por execução.
- [ ] Violações de restrição são testadas e traduzidas ao erro de domínio esperado.
- [ ] Dublês de serviços vizinhos têm teste de contrato correspondente.
- [ ] A configuração de acesso a dados do teste é a de produção.
- [ ] A suíte estreita roda no estágio rápido e dentro do orçamento de tempo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Teste passa em memória e falha no banco de produção (dialeto, tipo, trava, collation) | Trocar por instância real do mesmo motor; manter o substituto só para ligação trivial |
| `dormir(5s)` antes da verificação de consumo | Observação com limite de tempo: repetir a asserção até valer, prazo máximo generoso |
| Teste verde sozinho e vermelho na suíte (ou o contrário) | Remover dependência de ordem e de dados residuais; limpar no início; isolamento uniforme |
| Rollback ao fim do teste, mas o ouvinte pós-commit ou o outbox nunca dispara | Trocar por limpeza real; não usar transação revertida para código com commit próprio |
| Leitura de confirmação na mesma sessão que gravou e o mapeamento quebrado não é detectado | Ler em unidade de trabalho e conexão novas |
| Seed gigante compartilhado entre todos os testes | Criar só as linhas necessárias por teste, com construtores de dados |
| Falha só na CI porque uma fila ou tabela de outro teste ainda tem lixo | Nomes únicos por teste; limpeza no início |
| Suíte de integração leva dezenas de minutos e não roda localmente | Reusar instância por suíte, paralelizar por schema/worker, particionar camadas por estágio, cortar testes que reverificam regra de negócio |
| Um teste por serviço vizinho com todos reais e dados em todos | Trocar por estreito com dublê verificado por contrato; manter poucos testes amplos de fumaça |
| Dublê de HTTP antigo e a integração real quebrou | Adicionar teste de contrato; atualizar dublê a partir do contrato |
| Teste de integração roda contra ambiente compartilhado ou de produção | Mover para dependência efêmera local ou ambiente de teste dedicado |
| Todas as combinações de regra de negócio passam pelo banco | Mover para unidade; deixar no banco só os casos que dependem de persistência |
| Consumidor nunca testado com a mesma mensagem duas vezes | Teste de reentrega: duas entregas tratadas até o fim, estado idêntico |
| Teste de reentrega passa com consumidor que cobra duas vezes | A asserção roda antes de a duplicata terminar; esperar as duas conclusões do tratador |
| Mensagem venenosa trava a fila de testes | Teste que envia inválida seguida de válida e confirma que a válida foi processada |

## Exemplo agnóstico

Teste estreito de repositório com banco real efêmero, isolamento por limpeza no início e leitura em sessão separada. Pseudocódigo:

```
// Por suíte, uma vez
before_all:
    instancia = dependencia_efemera.subir(motor="banco_relacional", versao=versao_de_producao)
    migrations.aplicar(instancia, ate="ultima")      // mesma ferramenta de produção
    config = configuracao_de_producao.com(instancia.url)

// Por teste
before_each:
    instancia.limpar_tabelas(ordem_por_dependencia)  // início, não só fim

test "persiste pedido com itens e recupera igual":
    // Arrange
    repo_gravacao = criar_repositorio(config, sessao_nova())
    pedido = pedido_de_teste(itens=2, desconto=null, moeda="BRL", criado_em=instante_fixo)

    // Act
    repo_gravacao.salvar(pedido)
    repo_gravacao.confirmar()

    // Assert: sessão e conexão novas, ignora cache de objetos
    repo_leitura = criar_repositorio(config, sessao_nova())
    lido = repo_leitura.buscar_por_id(pedido.id)
    assert lido == pedido

test "rejeita pedido duplicado por chave natural":
    repo.salvar(pedido_de_teste(numero="N1")); repo.confirmar()
    erro = esperar_erro(repo.salvar(pedido_de_teste(numero="N1")))
    assert erro.tipo == PedidoDuplicado          // traduz violação de restrição única

test "consulta pagina por data decrescente":
    inserir(pedidos_de_teste(n=25, datas_distintas=true))
    pagina = repo.listar(pagina=2, tamanho=10)
    assert ids(pagina) == ids_esperados_decrescentes(11..20)
```

Consumidor assíncrono com espera por observação, reentrega e fila de mensagens mortas:

```
before_all:
    broker = dependencia_efemera.subir(tipo="broker_de_mensagens")
before_each:
    fila = broker.criar_fila(nome="pedidos-" + id_unico())     // recurso por teste
    fila_morta = broker.criar_fila(nome="mortas-" + id_unico())
    tratadas = contador_por_id()
    consumidor = iniciar_consumidor(fila, morta=fila_morta, max_tentativas=3,
                                    ao_concluir = (msg) => tratadas.somar(msg.id))
    // ao_concluir roda sempre que o tratador termina sem erro, também quando descarta a duplicata;
    // na primeira entrega, isso é depois do commit do efeito;
    // contar confirmações ao broker não serve se o consumidor confirmar antes de gravar

// Espera sem sleep fixo
funcao eventualmente(condicao, prazo=15s, intervalo=100ms, mensagem):
    inicio = agora()
    enquanto agora() - inicio < prazo:
        se condicao(): retornar
        dormir(intervalo)
    falhar("condição não satisfeita em " + prazo + ": " + mensagem)

test "processa evento uma vez e é idempotente na reentrega":
    evento = evento_pedido_pago(id="E1", pedido="P1")
    fila.publicar(evento)
    fila.publicar(evento)                                       // duplicata
    eventualmente(() => tratadas.de("E1") >= 2, mensagem="as duas entregas de E1 devem terminar")
    assert repo.status("P1") == PAGO
    assert repo.contar_cobrancas("P1") == 1                     // consumidor não idempotente: 2 ou mais, sempre

test "mensagem malformada não trava consumo":
    fila.publicar(bytes_invalidos())
    fila.publicar(evento_pedido_pago(id="E2", pedido="P2"))
    eventualmente(() => repo.status("P2") == PAGO, mensagem="P2 deve ser processado")

test "falha persistente vai para fila de mortas sem perda":
    repo.forcar_falha_para("P3")
    fila.publicar(evento_pedido_pago(id="E3", pedido="P3"))
    eventualmente(() => fila_morta.contem(id="E3"), prazo=30s,
                  mensagem="E3 deve chegar à fila de mortas")
```

Ordem de custo sugerida para a suíte: muitos estreitos de persistência e consumo (segundos), alguns com broker real (dezenas de segundos), pouquíssimos amplos (minutos, fora do caminho a cada mudança).

## Referências

**Livros**

- Vladimir Khorikov, *Unit Testing Principles, Practices, and Patterns*, cap. 8 (Why integration testing?) e cap. 10 (Testing the database) — https://livebook.manning.com/book/unit-testing/chapter-10 — embasa: teste de banco real em dependência gerenciada, entrega do schema por migrations, gerência de transações, ciclo de vida de dados de teste (execução paralela versus sequencial, limpeza entre testes, evitar banco em memória), instância separada por desenvolvedor. Abertos apenas a introdução e os títulos de seção do capítulo 10 (https://livebook.manning.com/book/unit-testing/chapter-10/v-3); o texto detalhado das regras de limpeza e de banco em memória é citado por conhecimento consolidado, confirmado pelo guia da pirâmide prática (risco do banco em memória, limpeza entre testes) e pelo guia de engenharia da Microsoft (limpeza de recursos, uso de ambiente de teste).
- Sam Newman, *Building Microservices*; Jez Humble e David Farley, *Continuous Delivery*; Maurício Aniche, *Effective Software Testing* — (não aberto: citado por conhecimento consolidado) — embasa a visão geral de testes de serviço e de integração; nenhuma regra deste tópico depende exclusivamente deles.

**Artigos/papers**

- Martin Fowler, *On the Diverse And Fantastical Shapes of Testing* — https://martinfowler.com/articles/2021-test-shapes.html — embasa: ambiguidade do termo "teste de integração", relação com teste de unidade sociável, foco em fronteiras claras, rápidas e confiáveis.
- Toby Clemson, *Testing Strategies in a Microservice Architecture* — https://martinfowler.com/articles/microservice-testing/ — embasa: motivação de reconsiderar estratégias de teste quando há partição de rede. Apenas a introdução e o sumário foram obtidos; o conteúdo da seção de integração (persistência, gateways, mensageria) não foi lido, e nenhuma regra depende dele.

**Blogs**

- Martin Fowler, *IntegrationTest* — https://martinfowler.com/bliki/IntegrationTest.html — embasa: definição de integração estreita e ampla, fidelidade do dublê, uso de teste de contrato com testes estreitos, ampla como teste final de fumaça.
- Ham Vocke, *The Practical Test Pyramid* — https://martinfowler.com/articles/practical-test-pyramid.html — embasa: testes de integração na fronteira do serviço, teste de repositório (consulta e ligação), risco do banco em memória, limpeza entre testes, dependência local ou instância de teste, posicionamento no pipeline por velocidade e escopo.
- HelpMeTest, *Testing Event-Driven Architectures* — https://helpmetest.com/blog/event-driven-testing/ — embasa: observação com limite de tempo em vez de espera fixa, brokers reais efêmeros por suíte, teste de reentrega e idempotência, fila de mensagens mortas, mensagem venenosa, execução serial e separada da suíte de integração.

**Sites/guias de referência**

- Microsoft Engineering Fundamentals Playbook, *Integration Testing* — https://microsoft.github.io/code-with-engineering-playbook/automated-testing/integration-testing/ — embasa: uso de ambiente de teste e não de produção, limite de dublês, limpeza de recursos criados pelo teste, separar regra de negócio dos testes de integração, equilíbrio custo-cobertura.
- Martin Fowler, *Testing* (índice) — https://martinfowler.com/testing/ — embasa: mapa das fontes de Fowler sobre teste de integração, teste de contrato e formas de portfólio.
