---
assunto: "design-de-codigo"
topico: "unidade-de-trabalho-e-fronteira-transacional"
resumo: "Como o código delimita o que é gravado junto: unidade de trabalho, rastreamento de mudanças, camada onde demarcar a transação, armadilhas da demarcação declarativa, efeitos externos dentro da unidade e operações de negócio que atravessam várias requisições."
quando_ler: "ao decidir quem abre e confirma a transação de um caso de uso, ao introduzir ou revisar uma abstração de unidade de trabalho, ao encontrar chamadas remotas ou publicação de mensagens dentro de uma transação, ou ao projetar uma edição que dura mais de uma requisição."
relacionados: [design-de-codigo/18-repository, design-de-codigo/17-padroes-de-mapeamento-objeto-relacional-no-codigo, design-de-codigo/16-servicos-de-aplicacao-e-objetos-de-transferencia, design-de-codigo/13-agregados, design-de-codigo/15-eventos-de-dominio-no-codigo, design-de-codigo/11-organizacao-da-logica-de-negocio, design-de-codigo/09-injecao-de-dependencia, banco-de-dados/11-acesso-a-dados-pela-aplicacao, banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/13-locks-e-contencao-no-banco, sistemas-distribuidos-e-consistencia, mensageria-e-processamento-assincrono, concorrencia-e-estado, resiliencia-e-tolerancia-a-falhas]
---
# Unit of Work e demarcação de transações no código

## Conceitos

**Transação de negócio** é a operação que o usuário ou o sistema enxerga como um todo: "aprovar o pedido", "transferir o estoque". **Transação de sistema** (ou do banco) é o mecanismo técnico que garante atomicidade de um conjunto de gravações em um recurso. As duas não coincidem: uma transação de negócio costuma caber em uma transação de sistema, mas pode se estender por várias requisições e, nesse caso, não pode ser mantida dentro de uma única transação de sistema aberta (ver "Transações longas de negócio"). Todo o tópico trata de ligar as duas de forma deliberada.

**Fronteira transacional** é o ponto do código onde se decide que um conjunto de mudanças será confirmado inteiro ou descartado inteiro. Ela é uma decisão de negócio ("o que precisa ser verdadeiro junto") expressa em código, e por isso pertence à camada que conhece o caso de uso.

**Unidade de trabalho** (Unit of Work) é o objeto que mantém a lista do que foi afetado durante uma transação de negócio (objetos novos, alterados e removidos), e na hora de confirmar decide a ordem das gravações, as envia ao armazenamento e trata conflitos de concorrência. Resolve quatro problemas além de "abrir e confirmar":

1. **Rastreamento**: sem ele, alguém precisa lembrar de gravar cada objeto alterado; esquecer uma gravação perde dados em silêncio.
2. **Agrupamento**: em vez de uma gravação por alteração (muitas idas ao banco), as mudanças são acumuladas e enviadas juntas, em lote, em uma transação curta.
3. **Ordenação**: inserções e remoções têm de respeitar dependências (pai antes do filho na inserção, filho antes do pai na remoção). A unidade conhece o conjunto inteiro e ordena.
4. **Decisão única de confirmar**: os repositórios deixam de decidir quando gravar; quem decide é a camada de cima, uma vez, no fim do caso de uso. Sem isso, cada repositório abre e fecha a sua transação e a atomicidade entre eles desaparece.

**Registro das mudanças**, três variantes clássicas:

- *Registro pelo chamador*: o código que altera o objeto avisa a unidade ("este mudou"). Simples, frágil: esquecer o aviso perde a gravação.
- *Registro pelo objeto*: o próprio objeto avisa a unidade ao mudar (ou nasce já registrado). Exige instrumentar o objeto de domínio ou uma classe base.
- *Controlador de unidade de trabalho*: a leitura dos objetos passa por um controlador que os registra na unidade automaticamente; quem altera não precisa avisar. Uma forma comum de implementá-lo é guardar uma cópia (instantâneo) de cada objeto lido e, no commit, comparar o estado atual com o instantâneo para deduzir o que mudou. É o chamado **rastreamento implícito** de mudanças (detecção de alterações por comparação).

**Rastreamento implícito × registro explícito.** No implícito, o código de domínio apenas altera objetos carregados e a gravação é consequência; o custo é a unidade precisar guardar instantâneos e compará-los (memória e tempo proporcionais ao número de objetos carregados) e o comportamento ser menos visível. No explícito, cada caso de uso chama algo como `adicionar(x)` e `marcar_alterado(x)`; o custo é código repetitivo e risco de esquecimento. O implícito domina onde existe uma biblioteca de mapeamento objeto-relacional madura; o explícito domina onde a persistência é escrita à mão e o conjunto de agregados é pequeno.

**Mapa de identidade** (Identity Map) garante que cada registro do armazenamento corresponda a no máximo um objeto em memória dentro da unidade. Sem ele, o mesmo registro carregado duas vezes gera dois objetos que divergem e se sobrescrevem na gravação. O escopo do mapa é a mesma unidade de trabalho: nasce e morre com ela. Na prática, o par mapa de identidade + rastreamento é o que uma biblioteca de mapeamento chama de "contexto de persistência" ou "sessão".

**Relação com repositório e agregado.** O repositório ([18](./18-repository.md)) é a coleção de agregados: carrega e adiciona. A unidade de trabalho é o contexto compartilhado em que os repositórios operam: todos os repositórios usados em um caso de uso trabalham na mesma unidade, logo na mesma transação e no mesmo mapa de identidade. O repositório **não** confirma. O agregado ([13](./13-agregados.md)) é a unidade de consistência: o padrão é alterar **um agregado por transação** e usar consistência eventual entre agregados. A unidade tecnicamente aceita vários, e [13](./13-agregados.md), regra 16, lista as exceções aceitas; o padrão existe para manter transações curtas e reduzir conflitos de concorrência.

**Onde cada coisa vive.** O domínio não conhece transação nem unidade de trabalho. A camada de aplicação ([16](./16-servicos-de-aplicacao-e-objetos-de-transferencia.md)) demarca. A infraestrutura implementa a unidade com os recursos do armazenamento. O contrato da unidade é uma interface mínima (iniciar, confirmar, descartar, expor repositórios) definida perto da aplicação e implementada na infraestrutura ([09](./09-injecao-de-dependencia.md)), o que também permite uma unidade falsa em memória nos testes de caso de uso.

**Fora do escopo deste tópico** (apenas links): isolamento, anomalias e propriedades transacionais em [banco-de-dados/12](../banco-de-dados/12-transacoes-e-niveis-de-isolamento.md); bloqueio de linha e implementação de bloqueio otimista e pessimista em [banco-de-dados/13](../banco-de-dados/13-locks-e-contencao-no-banco.md); pool de conexões em [banco-de-dados/11](../banco-de-dados/11-acesso-a-dados-pela-aplicacao.md); transações distribuídas, saga e outbox em [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/); idempotência em [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/) e [apis-e-contratos](../apis-e-contratos/); concorrência em memória em [concorrencia-e-estado](../concorrencia-e-estado/).

## Regras

1. **DEVE** demarcar a transação no caso de uso (serviço de aplicação ou manipulador de comando): um caso de uso = uma unidade de trabalho = uma confirmação. Exceção: quando uma chamada remota com efeito (cobrança) fica no meio, são duas unidades, uma antes e uma depois da chamada, e o estado gravado pela primeira permite retomar ([exemplo em 09](./09-injecao-de-dependencia.md)). Porque: só o caso de uso sabe quais mudanças precisam ter sucesso ou falhar juntas.
2. **DEVE** manter repositórios sem poder de confirmar. Repositório adiciona, busca e remove dentro da unidade corrente; nunca chama `confirmar()`. Porque: um repositório enxerga um agregado por vez e não sabe se a operação faz parte de algo maior; confirmar ali quebra a atomicidade do caso de uso.
3. **DEVE** manter o domínio livre de transação: entidades, objetos de valor e serviços de domínio não abrem, confirmam nem descartam unidades. Porque: transação é mecanismo de persistência; o domínio deve ser testável sem armazenamento.
4. **DEVE** confirmar explicitamente e descartar por padrão: a unidade só persiste após uma chamada deliberada de confirmação; sair do bloco por exceção ou retorno antecipado descarta. Porque: o padrão seguro é perder trabalho não confirmado, não gravar estado parcial.
5. **DEVE** criar uma unidade nova por execução do caso de uso (por requisição, por mensagem consumida, por comando) e descartá-la ao fim. Porque: unidade guarda estado mutável (mapa de identidade, instantâneos); reutilizá-la vaza estado entre fluxos.
6. **DEVE** tratar a unidade como confinada a um fluxo: nunca compartilhá-la entre fluxos concorrentes, nem guardá-la em campo de objeto de vida longa. Porque: o rastreamento e a transação não são seguros para uso concorrente e os efeitos aparecem como corrupção intermitente.
7. **DEVE** descartar a unidade (e seus objetos carregados) após uma falha de confirmação e, para repetir, começar uma unidade nova relendo os dados. Porque: o estado em memória deixou de refletir o armazenamento e a transação está invalidada.
8. **DEVE** executar chamadas externas (rede, serviços de terceiros, envio de e-mail, publicação em broker) fora da janela transacional ou garantir sua entrega por registro transacional de intenção (outbox, ver [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/)). Porque: uma chamada remota dentro da transação segura conexão e travas durante a latência da rede e não é desfeita por rollback.
9. **DEVE** fazer validações e leituras de dados externos **antes** de abrir a unidade, e só disparar depois do commit efeitos que toleram perda ou são reentregues; a janela transacional contém apenas leituras e gravações do armazenamento transacional. Porque: janela curta reduz contenção e conflitos.
10. **DEVE** tornar a demarcação visível: quem lê o caso de uso precisa ver onde começa e termina a unidade (bloco explícito, ou anotação declarativa na própria classe de caso de uso e testada). Porque: uma fronteira invisível é onde nascem confirmações esquecidas e transações maiores que o previsto.
11. **DEVE** configurar a demarcação declarativa para reverter em qualquer exceção, inclusive as verificadas/de negócio, salvo exceções listadas de forma explícita. Porque: o padrão de alguns mecanismos é confirmar na exceção verificada, e isso grava trabalho parcial após uma falha.
12. **DEVE** assegurar que todo escritor no mesmo caso de uso participe da mesma transação (mesma conexão/contexto). Porque: um escritor com conexão própria confirma sozinho e o rollback não o desfaz.
13. **DEVE** proteger edições que atravessam requisições com controle de concorrência otimista (número de versão verificado na gravação) e nunca com uma transação de sistema aberta durante o tempo de reflexão do usuário. Porque: transação aberta aguardando humano segura travas e conexão por tempo ilimitado.
14. **DEVERIA** alterar um agregado por transação e coordenar os demais por consistência eventual (evento, mensagem); exceções em [13](./13-agregados.md), regra 16. Porque: transação menor, menos conflito, limite claro de consistência.
15. **DEVERIA** repetir a unidade inteira (nova unidade, releitura, nova decisão de negócio) ao detectar conflito de versão ou falha de serialização, com limite de tentativas. Porque: repetir só a gravação aplica uma decisão tomada sobre dados obsoletos.
16. **DEVERIA** preferir um só ponto de confirmação por caso de uso, sem confirmações intermediárias. Porque: confirmações espalhadas tornam impossível raciocinar sobre atomicidade.
17. **DEVERIA** deixar consultas puras (leituras sem efeito) fora da unidade de escrita, usando um caminho de leitura sem rastreamento e sem transação de escrita. Porque: evita custo de instantâneos e travas desnecessárias.
18. **DEVERIA** limitar a unidade de trabalho a um contrato pequeno (iniciar/confirmar/descartar e acesso aos repositórios), sem expor a interface completa da biblioteca de persistência ao caso de uso. Porque: reduz acoplamento e facilita a unidade falsa nos testes.
19. **EVITAR** abrir a transação em middleware ou filtro de requisição para todas as rotas. Porque: a fronteira passa a seguir o protocolo de transporte, não o negócio; leituras pagam o custo e a transação cobre trabalho que não precisa dela.
20. **EVITAR** manter a unidade (ou a sessão de persistência) aberta durante a renderização da resposta para viabilizar carga preguiçosa. Porque: prende conexão durante a serialização, mascara consultas em excesso e esconde falta de planejamento de leitura; monte o DTO completo dentro do caso de uso.
21. **EVITAR** transações aninhadas independentes (nova transação por chamada interna) como forma de "confirmar parte do trabalho". Porque: gera estados parcialmente gravados e deadlocks entre a transação externa e a interna; prefira participar da transação existente.
22. **EVITAR** unidade de trabalho como recurso global, singleton ou variável ambiente implícita acessada de qualquer camada. Porque: oculta dependência, impede testes isolados e torna o escopo ambíguo.
23. **EVITAR** criar a abstração de unidade de trabalho quando a biblioteca de persistência já oferece contexto transacional adequado e o caso de uso é simples (ver Decisões). Porque: camada extra sem ganho é custo de leitura e manutenção.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Caso de uso grava um agregado | Uma unidade, um commit no fim do caso de uso | — |
| Caso de uso precisa alterar dois agregados e o caso é uma das exceções de [13](./13-agregados.md), regra 16 | Aceitar a transação com ambos, registrar a exceção e rever se o limite do agregado está errado | Alterar um por transação e propagar por evento com consistência eventual |
| Biblioteca de persistência já fornece contexto transacional com rastreamento | Usar o contexto como unidade; criar interface fina só se for necessária para isolar a aplicação ou para falsos em testes | Implementar unidade própria com registro explícito (lista de novos, alterados, removidos) |
| Persistência escrita à mão, poucos agregados | Registro explícito: `adicionar`, `marcar_alterado`, `remover` + ordem de gravação | Rastreamento implícito por instantâneo (cuidado com custo em grafos grandes) |
| Equipe pequena, sistema majoritariamente CRUD, fluxos simples | Demarcação declarativa na classe de caso de uso, regras de rollback explícitas e testadas | Bloco programático explícito |
| Fluxo com decisões condicionais, repetição por conflito ou parte do trabalho fora da transação | Demarcação programática (bloco com commit explícito) em torno só do trecho transacional | Declarativa com métodos transacionais pequenos chamados por outro componente |
| Efeito externo precisa acontecer "se e somente se" o commit ocorrer | Registrar a intenção na mesma transação (outbox) e entregar depois do commit | Fazer o efeito após o commit e aceitar que pode ser perdido, ou torná-lo repetível |
| Resultado de um efeito externo decide o próximo estado (cobrança) | Duas unidades: gravar a tentativa e o estado "em andamento"; chamar fora da transação, com chave de idempotência; gravar o resultado | Se o resultado não é necessário agora, registrar a intenção (linha acima) |
| Efeito externo é consulta (leitura remota) necessária à decisão | Executar antes de abrir a unidade e passar o resultado como dado | Se for inviável, reduzir a janela: abrir a unidade só depois da resposta |
| Eventos de domínio precisam ser tratados na mesma transação (mesma base, mesma consistência) | Despachar antes do commit para tratadores em processo; todos participam da unidade | Despachar após o commit e aceitar consistência eventual, com entrega confiável |
| Edição do usuário dura várias requisições | Controle otimista: carregar versão, devolver com a versão, verificar na gravação; cada requisição tem sua própria unidade curta | Se conflito for frequente e caro, travar de forma explícita com prazo (bloqueio pessimista de negócio) |
| Várias entidades devem ser protegidas como um todo em concorrência | Versão no agregado raiz, verificada em qualquer mudança no agregado | Versão por entidade com bloqueio compartilhado (trava de granularidade grossa) |
| Conflito de versão no commit | Descartar a unidade, reler, reaplicar a decisão, tentar de novo com limite; ao esgotar, devolver erro de conflito | Se a operação é interativa, devolver ao usuário o conflito para decidir |
| Operação só lê | Sem unidade de escrita; leitura direta ou unidade somente leitura | — |
| Mensagem de fila disparando o caso de uso | Uma unidade por mensagem; confirmar o processamento da mensagem depois do commit da unidade | Perda de mensagem se confirmar antes: evitar |

> Nota (posição minoritária): parte da comunidade considera a abstração própria de unidade de trabalho redundante quando a biblioteca de persistência já oferece contexto com rastreamento e transação (a unidade "já existe"). A posição dominante em arquiteturas em camadas com domínio rico é manter uma interface fina porque ela (a) estreita o que o caso de uso pode fazer com a persistência, (b) permite falsos em memória nos testes de caso de uso e (c) torna visível onde está o commit. Em sistemas simples, adote o contexto da biblioteca diretamente e demarque no caso de uso; o princípio (um commit por caso de uso, no nível da aplicação) vale nos dois casos.

> Nota (posição minoritária): em aplicações com cadência simples de CRUD, alguns times aceitam "uma transação por requisição" aberta no nível do framework web por simplicidade. É aceitável como padrão inicial para escritas quando os casos de uso correspondem 1:1 a requisições e não há chamadas externas; vira problema quando a requisição faz mais que o caso de uso (renderização, chamadas remotas). A posição dominante é demarcar no caso de uso.

## Checklist

**Ao planejar**

- [ ] Cada caso de uso de escrita tem a fronteira transacional definida na camada de aplicação, com a lista de agregados que ele altera.
- [ ] Está decidido, por caso de uso, que mudanças precisam ser atômicas e quais aceitam consistência eventual.
- [ ] Está definido onde o commit acontece (uma única chamada por caso de uso) e como a unidade é criada e descartada (por requisição, comando ou mensagem).
- [ ] As chamadas externas do caso de uso estão classificadas: consulta antes da unidade, efeito depois do commit, ou intenção registrada na transação.
- [ ] Está decidido como será a demarcação (programática ou declarativa) e, se declarativa, quais regras de rollback valem.
- [ ] Operações de várias requisições têm estratégia de concorrência (versão no agregado, o que se faz no conflito, quem decide).
- [ ] Há interface fina de unidade de trabalho (ou decisão consciente de usar a da biblioteca) e unidade falsa para testes.
- [ ] Está definido o que acontece com a mensagem ou requisição quando o commit falha (repetir, devolver erro, descartar).

**Ao revisar**

- [ ] Nenhum repositório chama commit; nenhuma entidade ou serviço de domínio toca transação.
- [ ] Existe um único commit por caso de uso, no fim (ou dois, em volta de uma chamada remota com efeito), e a saída por exceção descarta.
- [ ] Nenhuma chamada remota, envio de mensagem ou espera de usuário ocorre com a transação aberta.
- [ ] A unidade não é compartilhada entre fluxos nem guardada em objeto de vida longa.
- [ ] Qualquer método transacional chamado por outro método da mesma classe foi verificado (a demarcação declarativa realmente se aplica?).
- [ ] Exceções de negócio verificadas provocam rollback onde devem.
- [ ] Todos os escritores do caso de uso usam a mesma conexão e transação.
- [ ] Nada depende de carga preguiçosa durante a renderização; o DTO sai completo do caso de uso.
- [ ] Edição que atravessa requisições carrega e verifica a versão; conflito tem tratamento.
- [ ] Repetição por conflito recria a unidade e repete a decisão de negócio inteira, com limite.
- [ ] Teste do caso de uso confirma que, se uma etapa falha, nada do que veio antes foi gravado.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Repositório chama `confirmar()` ou `salvar()` com commit embutido | Repositório só adiciona/busca; o caso de uso confirma uma vez pela unidade |
| Vários commits no mesmo método de caso de uso ("salva o pedido, salva o log, salva o estoque") | Consolidar em um commit; se parte precisa sobreviver à falha, separar conscientemente em outra unidade com consequências conhecidas |
| Transação aberta por middleware em todas as rotas, inclusive de leitura | Demarcar no caso de uso de escrita; leitura sem transação de escrita |
| Transação (ou sessão) aberta durante a renderização/serialização da resposta | Fechar ao fim do caso de uso; carregar no caso de uso tudo que a resposta precisa |
| Chamada HTTP a serviço externo dentro do bloco transacional | Consultar antes; efeito depois do commit ou via registro de intenção transacional |
| Mensagem publicada antes do commit e commit falha (ou commit ok e publicação falha) | Registro de intenção na mesma transação e entrega posterior (ver sistemas distribuídos) |
| Unidade de trabalho como singleton ou compartilhada entre threads/tarefas | Uma unidade por fluxo; confinar ao escopo da requisição ou mensagem |
| Método transacional chamado por outro método da mesma classe e a anotação não surte efeito | Mover o trecho transacional para outro componente injetado, ou usar bloco programático |
| Exceção verificada de negócio faz a transação **confirmar** o trabalho parcial | Configurar rollback para essa exceção, ou usar sinalização explícita de falha que o mecanismo reverte |
| Anotação de somente leitura na classe é anulada por anotação simples num método | Declarar todos os atributos no método; testar o comportamento esperado |
| Escritor de baixo nível (consulta manual) abre conexão própria e confirma fora da unidade | Obter a conexão/transação da unidade corrente |
| Gravação "silenciosamente perdida": objeto alterado mas nunca registrado ou alterado fora da unidade | Rastreamento implícito, ou registro explícito + teste que reabre e compara |
| Dois agregados alterados na mesma transação "porque estava ali" | Alterar um; o outro por evento. Se não dá, o limite do agregado deve ser revisto |
| Transação de sistema aberta enquanto o usuário edita um formulário | Controle otimista de versão; cada requisição com sua unidade curta |
| Repetição do `commit()` após conflito reaproveitando a mesma unidade e os mesmos objetos | Nova unidade, releitura, reexecução da decisão inteira |
| Caso de uso aninhado cria "nova transação independente" e causa bloqueio mútuo | Participar da transação corrente; se a parte realmente deve ser independente, tratá-la como outra unidade sequencial |
| Camada de unidade de trabalho que só repassa chamadas à biblioteca, sem restringir nada | Remover a camada ou reduzi-la ao contrato mínimo |
| Verificação de versão feita em memória por leitura-modificação-escrita sem condição atômica na gravação | A gravação deve ser condicionada à versão lida (atualização com condição e conferência de linhas afetadas) |

## Exemplo agnóstico

Contrato da unidade e caso de uso com demarcação programática, rollback por padrão e repetição por conflito:

```
interface UnidadeDeTrabalho:
    pedidos: RepositorioDePedidos         // repositórios compartilham a mesma unidade
    estoques: RepositorioDeEstoques
    registrarIntencao(evento)             // grava na caixa de saída, na mesma transação
    confirmar()                           // única operação que persiste
    descartar()                           // implícito ao sair sem confirmar

// uso: bloco que descarta ao sair sem confirmação explícita
com uow = fabrica.nova():
    ...
    uow.confirmar()
// saída normal sem confirmar() ou por exceção -> descartar() automático

caso_de_uso AprovarPedido(comando):
    tentativas = 0
    repita:
        // 1) leitura externa fora da transação
        taxa = servicoDeCambio.consultar(comando.moeda)   // chamada remota, fora da unidade

        // 2) unidade curta e escopo único
        tente:
            com uow = fabrica.nova():
                pedido  = uow.pedidos.obter(comando.pedidoId)
                estoque = uow.estoques.obter(pedido.sku)       // outro agregado

                pedido.aprovar(taxa)                           // regra no domínio
                // estoque é outro agregado: não alterar aqui; o evento cuida disso
                uow.registrarIntencao(PedidoAprovado(pedido.id))   // outbox, mesma transação
                uow.confirmar()                                // único commit
            retorne PedidoDto(pedido)                          // DTO completo, fora do bloco não há acesso ao banco
        capture ConflitoDeVersao:
            tentativas += 1
            se tentativas > LIMITE: lance ConflitoNaoResolvido
            // nova unidade, releitura e nova decisão no próximo laço

// depois do commit, um processo separado entrega PedidoAprovado ao broker e outro agregado reage.
```

Controle de concorrência otimista em operação de várias requisições (esquema neutro):

```
tabela pedido(id, estado, total, versao)

// requisição 1: leitura
-> devolve { id: 42, estado: "rascunho", total: 100, versao: 7 }

// requisição 2: o cliente devolve a versão que viu; unidade curta
com uow = fabrica.nova():
    pedido = uow.pedidos.obter(42)
    se pedido.versao != comando.versaoVista: lance ConflitoDeVersao   // detecção rápida
    pedido.alterar(comando.novoTotal)
    uow.confirmar()
    // a gravação é condicionada:
    //   UPDATE pedido SET total = ?, versao = versao + 1 WHERE id = 42 AND versao = 7
    //   linhas afetadas = 0  ->  ConflitoDeVersao
```

## Referências

**Livros**

- Harry Percival e Bob Gregory, *Architecture Patterns with Python* (online em cosmicpython.com), capítulo 6 "Unit of Work Pattern" — https://www.cosmicpython.com/book/chapter_06_uow.html — embasa: unidade como fronteira atômica do caso de uso, commit explícito e descarte por padrão, acesso a repositórios pela unidade, unidade falsa em testes, prós e contras da abstração.
- Harry Percival e Bob Gregory, *Architecture Patterns with Python*, capítulo 7 "Aggregates and Consistency Boundaries" — https://www.cosmicpython.com/book/chapter_07_aggregate.html — embasa: um agregado por transação, repositório por agregado, número de versão para concorrência otimista e nova tentativa após conflito.
- Harry Percival e Bob Gregory, *Architecture Patterns with Python*, capítulo 8 "Events and the Message Bus" — https://www.cosmicpython.com/book/chapter_08_events_and_message_bus.html — embasa: unidade coletando eventos dos agregados, efeitos colaterais (e-mail) fora do modelo, custos de comportamento oculto no commit.
- Martin Fowler, *Patterns of Enterprise Application Architecture*, cap. 11 (Unit of Work, Identity Map) e cap. 16 (Offline Concurrency Patterns) — (não aberto: citado por conhecimento consolidado; o capítulo estava bloqueado para leitura; as regras de registro pelo chamador, pelo objeto e controlador de unidade de trabalho, a lista de gravações ordenadas e a distinção transação de negócio × de sistema foram confirmadas apenas parcialmente nas páginas do catálogo listadas abaixo) — embasa: variantes de registro de mudanças, ordenação das gravações, transação de negócio dividida em transações de sistema.

**Artigos/papers**

- Não usados nesta versão (nenhum artigo ou paper aberto).

**Blogs**

- Milan Jovanović, "Where Do Transactions Belong in Clean Architecture?" — https://milanjovanovic.tech/blog/transactions-clean-architecture — embasa: transação na camada de aplicação, um commit por caso de uso, repositórios não confirmam, rejeição de transação por requisição, custos de envolver tudo em transação automática, chamadas externas dentro da transação, escritores fora da conexão da unidade, eventos antes do commit com registro de saída na mesma transação.
- Vlad Mihalcea, "Spring Transaction and Connection Management" — https://vladmihalcea.com/spring-transaction-connection-management/ — embasa: chamada remota dentro de transação mantém a conexão ocupada; manter chamadas remotas fora da fronteira transacional; transação somente leitura e níveis de isolamento afetam a aquisição de conexão; recomendação contra carga preguiçosa durante a renderização.

**Sites/guias de referência**

- Martin Fowler, catálogo PoEAA: Unit of Work — https://martinfowler.com/eaaCatalog/unitOfWork.html — embasa: definição (lista de objetos afetados por uma transação de negócio, gravação conjunta, tratamento de concorrência), problema de múltiplas idas ao banco.
- Martin Fowler, catálogo PoEAA: Identity Map — https://martinfowler.com/eaaCatalog/identityMap.html — embasa: um objeto por registro por transação de negócio, correção e desempenho.
- Martin Fowler, catálogo PoEAA: Optimistic Offline Lock — https://www.martinfowler.com/eaaCatalog/optimisticOfflineLock.html — embasa: detecção de conflito entre transações de negócio que abrangem várias transações de sistema; validação e atualização na mesma transação de sistema; uso quando o conflito é raro.
- Martin Fowler (David Rice), catálogo PoEAA: Implicit Lock — https://www.martinfowler.com/eaaCatalog/implicitLock.html — embasa: aplicar travas de forma automática na infraestrutura para que ninguém possa esquecer.
- Documentação do Spring Framework, "Using @Transactional" — https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html — embasa: armadilhas da demarcação declarativa (autochamada ignora o proxy, visibilidade, anotação do método substitui a da classe, rollback padrão só para exceções não verificadas, anotação em interface).
- Documentação do Spring Framework, "Rolling Back a Declarative Transaction" — https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html — embasa: regras de rollback por tipo, exceção verificada não reverte por padrão, padrões de nome que casam em excesso.
- Documentação do Spring Boot, "Working with SQL Databases" — https://docs.spring.io/spring-boot/reference/data/sql.html — embasa: existência do padrão "contexto aberto durante a renderização" ativo por padrão e como desativá-lo.
