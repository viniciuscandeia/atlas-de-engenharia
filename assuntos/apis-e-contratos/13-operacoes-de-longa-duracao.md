---
assunto: apis-e-contratos
topico: operacoes-de-longa-duracao
resumo: "Contrato para trabalho que não termina dentro de uma requisição: aceite imediato, recurso de operação consultável, estados, resultado e erro finais, cancelamento, retenção, intervalo de consulta e notificação de conclusão."
quando_ler: "ao projetar um endpoint cujo processamento pode passar de poucos segundos, ao decidir entre resposta síncrona, assíncrona ou híbrida, ou ao modelar o recurso que representa um trabalho em andamento"
relacionados: [apis-e-contratos/01-fundamentos-de-design-de-api-e-contrato, apis-e-contratos/03-apis-orientadas-a-recursos, apis-e-contratos/10-formato-de-erro, apis-e-contratos/11-contrato-de-escrita-e-concorrencia, apis-e-contratos/12-idempotency-keys, apis-e-contratos/18-contrato-de-rate-limiting-e-quotas, apis-e-contratos/19-webhooks-de-saida, apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente, mensageria-e-processamento-assincrono]
---
# Operações de longa duração e APIs assíncronas de requisição e resposta

## Conceitos

**Operação de longa duração** é um trabalho cuja conclusão não cabe no tempo de uma requisição. O contrato troca "a resposta é o resultado" por "a resposta é uma promessa consultável do resultado". O servidor aceita o pedido, devolve de imediato uma referência a um **recurso de operação** (também chamado monitor de status) e o cliente consulta esse recurso até o estado ser terminal.

Modelo mental em três tempos:

1. **Aceite**: o servidor valida o pedido de forma síncrona, registra a operação e responde em milissegundos com a referência. Resposta de aceite significa "recebi e vou tentar", nunca "vai dar certo". O protocolo HTTP define 202 de forma deliberadamente não comprometida: o trabalho pode nem chegar a ser executado.
2. **Acompanhamento**: o cliente lê o recurso de operação. Ele informa estado, progresso opcional, momento de criação e última atualização, e a dica de quando voltar a consultar.
3. **Resolução**: a operação chega a um estado terminal (sucesso, falha ou cancelamento). O resultado ou o erro final fica gravado na própria operação ou em um recurso para o qual ela aponta.

Pontos que o contrato precisa fixar, porque o cliente não pode adivinhá-los:

- **Separação de dois erros**. Erro que impede o início (pedido inválido, sem permissão, cota) volta na resposta do aceite, como em qualquer chamada. Erro que ocorre durante a execução fica no recurso de operação. O recurso de operação em si responde com sucesso de protocolo mesmo quando o trabalho falhou: a falha é dado, não erro de transporte.
- **Operação é um recurso de primeira classe**: tem identificador estável, é lido por GET, pode ser listado e pode expirar. Não é um detalhe de fila interna.
- **Estado terminal é irreversível**. Depois de terminal, o estado e o resultado não mudam.
- **Resposta síncrona, assíncrona e híbrida**. Síncrona devolve o resultado direto. Assíncrona sempre devolve a operação. Híbrida devolve o resultado quando o trabalho termina dentro de um limite curto e a operação quando não termina; a forma do contrato precisa ser previsível para o cliente.
- **Consulta periódica (polling)** é o mecanismo base e universal. Espera bloqueante (o servidor segura a requisição por um tempo limitado) e notificação por callback são otimizações opcionais sobre o mesmo recurso de operação; nunca substituem a consulta, porque a notificação pode se perder.
- **Correlação**. O identificador da operação é o identificador de correlação entre o pedido original e a resposta tardia, o mesmo papel do identificador de correlação em mensageria de requisição e resposta. Sem ele o cliente não consegue casar resposta com pedido.

Fora de escopo, com link: a execução interna (filas, workers, jobs em background) está em [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/); workflows duráveis e orquestração de longa duração também estão lá; o envio de notificações para endpoints do cliente está em [webhooks de saída](./19-webhooks-de-saida.md); canais persistentes (streaming de eventos, conexões bidirecionais) estão em [comunicação em tempo real com o cliente](./20-comunicacao-em-tempo-real-com-o-cliente.md).

## Regras

### Quando deixar de ser síncrono

1. **DEVE** tornar assíncrona a operação cujo tempo no percentil 99 passa de aproximadamente 1 segundo a poucos segundos, ou cujo tempo é ilimitado ou dependente de terceiros. Porque: intermediários, balanceadores e clientes impõem limites de tempo de requisição, e uma operação síncrona lenta vira erro de tempo esgotado com efeito colateral ambíguo.
2. **DEVE** decidir síncrono ou assíncrono por operação, de forma estável, e documentar a decisão no contrato. Porque: se a mesma operação ora devolve resultado, ora devolve operação sem sinal prévio, o cliente precisa tratar os dois casos em todo lugar.
3. **DEVERIA** mover para assíncrono cedo, no desenho inicial, quando houver dúvida razoável sobre o crescimento do tempo. Porque: converter síncrono em assíncrono depois é mudança incompatível (o tipo de resposta muda).
4. **EVITAR** assíncrono para operação que sempre termina em dezenas de milissegundos. Porque: o cliente paga um round trip extra, e o servidor mantém estado de operação sem necessidade.
5. **EVITAR** esconder trabalho lento atrás de limite de tempo maior no servidor. Porque: o limite mais curto do caminho (cliente, proxy) vence e o cliente desiste sem saber se o trabalho rodou.

### Aceite

6. **DEVE** validar o pedido (sintaxe, autorização, pré-condições baratas, cotas) antes de aceitar e rejeitar de forma síncrona o que já se sabe inválido. Porque: aceitar para depois falhar por erro previsível desperdiça operação, tempo do cliente e armazenamento.
7. **DEVE** responder o aceite com status de aceitação (202) e apontar o recurso de operação por cabeçalho de localização e por campo no corpo. Porque: o status de aceitação é o sinal padronizado para "processamento não concluído", e a referência é o único elo entre pedido e resultado.
8. **DEVE** responder 202 mesmo quando o trabalho terminou antes de a resposta ser enviada, se o contrato dessa operação é assíncrono. Porque: um contrato que ora responde 202, ora responde 200, sem pedido explícito do cliente, é imprevisível.
9. **DEVE** incluir no corpo do aceite o estado atual da operação (normalmente não iniciada ou em execução). Porque: o corpo do 202 deve descrever o status e apontar o monitor, e poupa uma consulta imediata.
10. **DEVERIA** incluir a dica de intervalo de consulta já no aceite (ver regra de consulta). Porque: o primeiro polling é o mais provável de ser feito cedo demais.
11. **DEVE** suportar chave de idempotência no pedido que cria a operação e, em repetição com a mesma chave, devolver a operação já existente em vez de criar outra. A unicidade de (dono, chave) é do armazenamento, e a mesma chave com conteúdo diferente é rejeitada. Porque: o cliente não distingue resposta de aceite perdida de pedido nunca recebido e vai reenviar. Ver [idempotency keys](./12-idempotency-keys.md).
12. **DEVE** gravar, de forma durável e na mesma transação, a operação e o pedido de execução, antes de responder o aceite: tabela de saída, ou a própria tabela de operações servindo de fila. **NÃO DEVE** gravar a operação e publicar o trabalho em passos separados. Porque: uma referência devolvida que depois responde "não encontrado" é indistinguível de identificador inválido; e uma queda entre gravar e publicar deixa a operação parada para sempre, já que a repetição do cliente encontra a operação e não publica de novo. Ver [publicação confiável](../mensageria-e-processamento-assincrono/05-publicacao-confiavel-e-durabilidade-de-mensagens.md).

### Recurso de operação

13. **DEVE** modelar a operação como recurso consultável por identificador, com no mínimo: identificador, estado, momento de criação, momento da última atualização, e (no estado terminal) resultado ou erro. Porque: sem esses campos o cliente não distingue operação parada de operação em andamento.
14. **DEVE** usar um conjunto fechado, documentado e pequeno de estados, com subconjunto terminal explícito. Conjunto recomendado: `nao_iniciada`, `em_execucao`, `sucedida`, `falhada`, `cancelada`. Porque: clientes escrevem máquina de estados sobre o contrato. Estado terminal novo é mudança incompatível; estado não terminal novo é compatível se o contrato exige a regra 54.
15. **DEVE** tratar `sucedida`, `falhada` e `cancelada` como terminais e imutáveis. Porque: o cliente pára de consultar ao ver estado terminal e nunca deve ser surpreendido por mudança posterior.
16. **DEVE** responder a leitura do recurso de operação com sucesso de protocolo para qualquer estado, inclusive `falhada` e `cancelada`. Porque: a falha do trabalho não é falha da consulta, e misturar as duas confunde retentativa de transporte com resultado de negócio.
17. **DEVE** distinguir "operação não existe ou expirou" (não encontrado) de "operação existe e está pendente". Porque: consultar diretamente o recurso-alvo e receber não encontrado até ele existir é ambíguo com identificador errado.
18. **DEVERIA** expor progresso como dado opcional (percentual ou contadores de itens) em um campo de metadados tipado, e documentar que ele é estimativa, não garantia. Porque: dá retorno útil sem prometer precisão que o servidor não tem.
19. **DEVERIA** usar um recurso de operação compartilhado (mesma forma para todas as operações da API), com tipo de resultado e de metadados declarados por operação. Porque: um cliente genérico, uma biblioteca de espera e ferramentas de linha de comando passam a servir toda a API.
20. **DEVERIA** incluir um discriminador de tipo quando o mesmo endpoint de operações serve vários tipos de trabalho. Porque: o cliente precisa saber como interpretar resultado e metadados.
21. **DEVE** autorizar a leitura da operação com a mesma identidade e escopo que criou o trabalho (ou escopo equivalente documentado). Porque: a operação carrega resultado e erro, que podem conter dados sensíveis, e o identificador não é segredo.
22. **EVITAR** identificador de operação sequencial ou previsível. Porque: facilita enumeração e acesso indevido.
23. **EVITAR** colocar dentro do recurso de operação o payload final grande. Porque: o resultado deve ser buscável por seu próprio recurso, com paginação, cache e controle de acesso próprios; a operação aponta para ele.

### Resultado e erro final

24. **DEVE** expor no máximo um entre resultado e erro no estado terminal: resultado em `sucedida`, erro em `falhada`, nenhum dos dois (ou erro de cancelamento) em `cancelada`. Porque: campos mutuamente exclusivos eliminam estados incoerentes.
25. **DEVE** usar no erro final o mesmo formato de erro da API. Ver [formato de erro](./10-formato-de-erro.md). Porque: o cliente reutiliza o tratamento de erro que já tem, e o código de erro continua legível por máquina.
26. **DEVE** declarar, por operação, o tipo do resultado final, que deve ser o mesmo que a versão síncrona devolveria. Porque: mudar o tipo de resultado ou de metadados depois é mudança incompatível.
27. **DEVERIA** devolver o resultado de criação de recurso como referência ao recurso criado (por redirecionamento de "ver outro" no estado terminal, ou por campo com o identificador). Porque: o redirecionamento 303 força GET no destino e evita reenviar o método original.
28. **DEVE** distinguir falha parcial de falha total quando a operação processa itens. Reporte contagens de sucesso e falha em metadados ou resultado, e use estado terminal conforme a regra de negócio documentada. Porque: operação em lote que falha em 1 de 10.000 itens não pode ser indistinguível de falha total. Ver [contrato de escrita e concorrência](./11-contrato-de-escrita-e-concorrencia.md).

### Intervalo de consulta e descoberta da conclusão

29. **DEVE** permitir que o servidor sugira o intervalo de consulta por cabeçalho `Retry-After` (inteiro em segundos) em respostas de operação não terminal, e DEVE documentar que o cliente o respeita. Porque: o servidor sabe a carga e o tempo estimado, e o cliente que consulta em laço fechado derruba o serviço.
30. **DEVE** documentar o intervalo mínimo aceitável e o comportamento ao ser violado (limitação de taxa). Ver [rate limiting](./18-contrato-de-rate-limiting-e-quotas.md). Porque: consulta de operação é o tráfego mais fácil de amplificar por engano.
31. **DEVERIA** orientar o cliente a aplicar recuo exponencial com jitter quando o servidor não informa intervalo, com teto de intervalo e teto de tempo total. Porque: evita sincronização de consultas de muitos clientes.
32. **DEVERIA** oferecer espera bloqueante opcional (o servidor segura a leitura por um tempo limitado e responde cedo se o estado mudar), com tempo máximo menor que o menor limite de requisição do caminho, e deixar claro que a resposta pode voltar antes sem a operação ter terminado. Porque: reduz latência e volume de consultas sem criar conexões longas sem teto.
33. **DEVERIA** aceitar a preferência do cliente por processamento assíncrono (cabeçalho de preferência, valor de resposta assíncrona) e por tempo máximo de espera, e informar quando ela foi aplicada. Porque: o padrão de preferências permite o contrato híbrido sem endpoint duplicado; o servidor pode ignorar a preferência sem erro.
34. **DEVERIA** oferecer notificação de conclusão por callback como opção, nunca como único mecanismo. Porque: entrega de callback falha, e o cliente atrás de firewall ou em navegador pode nem receber. A consulta é a fonte de verdade.
35. **DEVE** fazer o callback carregar apenas o identificador da operação e o estado terminal (não o resultado completo), para o cliente reler a operação autenticado. Porque: evita vazar resultado e evita confiar em payload recebido por canal menos controlado. Detalhes da entrega em [webhooks de saída](./19-webhooks-de-saida.md).
36. **EVITAR** que o cliente tenha de consultar o recurso-alvo para descobrir conclusão. Porque: depender de não encontrado até a criação do recurso é ambíguo e acopla o contrato ao tempo de criação.

### Cancelamento

37. **DEVE** definir se a operação é cancelável, por tipo de operação, e documentar. Porque: nem todo trabalho pode ser interrompido com segurança, e prometer o contrário gera dado inconsistente.
38. **DEVE** expor o cancelamento como pedido, com semântica de melhor esforço: a resposta confirma que o pedido foi registrado, não que o trabalho parou. O resultado real é lido na operação. Porque: o trabalho pode já ter terminado, estar em ponto sem retorno ou depender de componente que demora a parar.
39. **DEVE** documentar as garantias do cancelamento: o que fica desfeito (reversão, compensação), o que permanece (efeitos já aplicados) e que o estado final pode ser `sucedida` se o término venceu a corrida. Porque: cancelamento sem garantia declarada é a principal fonte de perda e duplicidade de dados.
40. **DEVE** tornar o pedido de cancelamento idempotente: cancelar operação já cancelada responde sucesso; cancelar operação já terminal responde que não há o que cancelar, com o estado atual. Porque: o cliente repete o pedido em caso de dúvida.
41. **DEVE** separar cancelar de excluir o recurso de operação. Cancelar interrompe o trabalho; excluir apenas diz que o cliente não precisa mais do registro e não interrompe nada. Porque: confundir as duas ações faz o servidor continuar gastando recursos de uma operação "excluída".
42. **DEVERIA** deixar a operação cancelada visível com seu estado terminal pelo período de retenção. Porque: o cliente precisa confirmar o desfecho.
43. **DEVERIA** definir o comportamento para pedidos concorrentes sobre o mesmo recurso: enfileirar, rejeitar com conflito (e mensagem explicativa) ou preemptar a operação anterior, que passa a `cancelada` ou equivalente. Porque: o cliente precisa saber se pode disparar uma segunda operação enquanto a primeira roda.
44. **EVITAR** pausa e retomada no contrato, a menos que haja necessidade real. Porque: dobra a máquina de estados e exige que o servidor mantenha estado intermediário seguro; se necessário, trate como estados não terminais adicionais, documentados.

### Retenção e expiração

45. **DEVE** definir e publicar o período de retenção do recurso de operação após o estado terminal, e devolvê-lo ao cliente (por exemplo, momento de expiração no corpo ou cabeçalho de expiração). A chave de idempotência do aceite **NÃO DEVE** sobreviver à operação. Porque: o cliente precisa saber até quando o resultado fica consultável, e chave que dura mais devolve referência a uma operação que já responde não encontrado.
46. **DEVE** garantir retenção mínima na ordem de pelo menos 24 horas após a conclusão, e DEVERIA adotar prazo mais longo (a ordem de dias, na referência dominante cerca de 30) quando o cliente pode demorar a consultar. Porque: o cliente pode estar offline, em reinício ou em janela de manutenção quando a operação termina.
47. **DEVE** responder não encontrado, e não outro estado, depois da expiração; o recurso criado pela operação (se houver) continua existindo independentemente. Porque: a operação é um registro de acompanhamento, não a fonte do dado de negócio.
48. **DEVERIA** manter o resultado derivado (arquivo gerado, relatório) com retenção igual ou superior à da operação que o referencia. Porque: referência para resultado já apagado é erro silencioso.
49. **DEVE** limpar operações expiradas por rotina, e operações sem avanço (travadas) por política explícita que as leve a `falhada`. Porque: sem limpeza o armazenamento cresce indefinidamente, e operação que nunca termina prende o cliente em consulta infinita.
50. **DEVERIA** oferecer listagem de operações com filtro (estado, tipo, intervalo) e paginação. Porque: o cliente que perdeu o identificador (falha, troca de dispositivo) precisa recuperar o acompanhamento. Ver [paginação](./09-paginacao.md).

### Recurso em transição

51. **DEVERIA** fazer o recurso que está sendo criado, alterado ou removido aparecer em leitura e listagem com indicação explícita de estado não utilizável (campo de estado do recurso, separado do estado da operação). Porque: o cliente que lê o recurso precisa saber que ele ainda não está pronto, sem precisar achar a operação.
52. **DEVE** fazer a operação só tocar o recurso por meio de transições de estado documentadas. Porque: o cliente deduz o que pode ser feito (ler, alterar, excluir) em cada estado.

### Compatibilidade

53. **DEVE** tratar como mudança incompatível: trocar o tipo de resultado ou de metadados, remover estado, adicionar estado terminal novo sem aviso e mudar uma operação de síncrona para assíncrona. Porque: clientes têm máquina de estados e tratamento de resposta escritos contra o contrato. Ver [compatibilidade e evolução de schema](./14-compatibilidade-e-evolucao-de-schema.md).
54. **DEVE** documentar que o cliente trata estado desconhecido como não terminal e continua consultando até o limite de tempo dele. Porque: permite acrescentar estados intermediários sem quebrar clientes.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Tempo p99 abaixo de ~1 s e limitado | Resposta síncrona com o resultado | Passe à linha seguinte |
| Tempo p99 entre ~1 s e poucos segundos, e a maioria termina rápido | Híbrida por preferência do cliente (síncrona se terminar no limite de espera, senão aceite assíncrono) | Assíncrona sempre |
| Tempo imprevisível, depende de terceiro, ou passa de poucos segundos | Assíncrona sempre: aceite + recurso de operação | Síncrona só se o limite de tempo de todo o caminho for conhecido e controlado |
| Cliente em navegador, atrás de firewall, ou sem endpoint público | Consulta periódica com intervalo sugerido pelo servidor | Considerar callback ou canal em tempo real como complemento |
| Cliente servidor-a-servidor com endpoint estável e volume alto de operações | Consulta como base e callback de conclusão como otimização | Só consulta |
| Resultado precisa de entrega imediata e contínua (fluxo de progresso fino) | Canal em tempo real, ver [comunicação em tempo real](./20-comunicacao-em-tempo-real-com-o-cliente.md) | Progresso em metadados consultáveis |
| Operação cria recurso novo | Operação termina apontando para o recurso criado (redirecionamento "ver outro" ou identificador no resultado) | Resultado embutido se for pequeno e sem identidade própria |
| Resultado é grande ou é arquivo | Operação aponta para recurso de resultado com acesso e retenção próprios | Resultado embutido na operação se pequeno |
| Operação é cancelável com segurança | Pedido de cancelamento de melhor esforço, com garantias documentadas | Declarar como não cancelável e rejeitar o pedido com erro claro |
| Mesma execução pode ser repetida muitas vezes (relatório periódico, importação recorrente) | Recurso de "tarefa reexecutável" que gera uma execução (operação) a cada rodada | Uma operação por pedido |
| O servidor pode ignorar a preferência de assíncrono | Sempre informar na resposta o que foi aplicado | Contrato com dois endpoints distintos (um síncrono, um assíncrono) |
| Cliente legado só entende síncrono | Camada de compatibilidade que espera a operação e devolve resposta síncrona | Obrigar migração do cliente |

> Nota (posição minoritária): parte das referências prefere consultar o recurso-alvo diretamente (não encontrado até existir) sem recurso de operação dedicado. A posição dominante, adotada aqui, é recurso de operação dedicado, porque identificador inválido e trabalho pendente ficam distinguíveis.

> Nota (posição minoritária): uma das referências de guia de estilo exige 202 em toda operação assíncrona, inclusive quando o trabalho já terminou; outras permitem devolver 200 com o resultado quando o trabalho termina dentro do limite. Aqui adota-se 202 estável por operação quando o contrato é assíncrono, e a forma híbrida só quando o cliente pediu.

> Nota (posição minoritária): a convenção de operação como recurso genérico compartilhado (uma forma para toda a API) é dominante em guias de plataformas grandes, mas pequenos serviços com uma ou duas operações lentas podem usar um recurso de status específico sem abstração geral. Adote o genérico assim que houver a segunda operação lenta.

## Checklist

**Ao planejar**

- [ ] Medi ou estimei o tempo p99 da operação e os limites de tempo de todo o caminho (cliente, borda, balanceador).
- [ ] Decidi síncrona, assíncrona ou híbrida por operação e registrei o motivo no contrato.
- [ ] Defini a forma única do recurso de operação (identificador, estado, criação, última atualização, progresso opcional, resultado, erro).
- [ ] Fechei o conjunto de estados e marquei os terminais.
- [ ] Defini o tipo de resultado e o tipo de metadados de cada operação.
- [ ] Defini onde o resultado final mora (embutido, recurso criado, recurso de resultado) e sua retenção.
- [ ] Defini o período de retenção da operação e como o cliente o descobre.
- [ ] Defini se a operação é cancelável, o que o cancelamento desfaz e o que ele não desfaz.
- [ ] Defini o intervalo sugerido, o intervalo mínimo e a política de recuo.
- [ ] Defini o tratamento de pedidos concorrentes sobre o mesmo recurso.
- [ ] Decidi se haverá espera bloqueante, preferência do cliente e callback, e confirmei que a consulta continua suficiente sozinha.
- [ ] Defini a chave de idempotência do pedido de criação da operação.
- [ ] Defini quem pode ler, cancelar e listar a operação.

**Ao revisar**

- [ ] O aceite valida o pedido antes de criar a operação e responde erro síncrono para o que já é inválido.
- [ ] O aceite devolve 202, localização da operação e estado atual, e a operação e o pedido de execução foram confirmados na mesma transação.
- [ ] Repetir o pedido com a mesma chave, inclusive em paralelo, devolve a mesma operação; com conteúdo diferente, erro.
- [ ] A leitura de operação falhada ou cancelada responde sucesso de protocolo, com o erro no corpo no formato de erro da API.
- [ ] Respostas não terminais trazem a dica de intervalo; o cliente de referência a respeita.
- [ ] Estado terminal é imutável, e estado desconhecido é tratado como não terminal.
- [ ] Cancelar é idempotente, de melhor esforço, e separado de excluir.
- [ ] Depois da expiração, a leitura devolve não encontrado e nada que dependa da operação quebra.
- [ ] Existe rotina de limpeza de expiradas e política para operações travadas.
- [ ] O callback (se existir) carrega só identificador e estado, e perdê-lo não impede a conclusão.
- [ ] Mudar o tipo de resultado, remover estado ou converter síncrona em assíncrona está tratado como mudança incompatível.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Endpoint síncrono que estoura limite de tempo do proxy e o cliente reenvia, duplicando efeito | Tornar assíncrono com aceite e chave de idempotência |
| 200 com corpo vazio ou "ok" enquanto o trabalho segue em segundo plano | 202 com referência à operação e estado |
| Cliente consulta o recurso-alvo e recebe não encontrado até ele existir | Recurso de operação dedicado, sempre existente após o aceite |
| Consulta em laço fechado, sem intervalo, derrubando o serviço | Dica de intervalo do servidor, recuo com jitter, limite de taxa na consulta |
| Falha do trabalho devolvida como 500 na consulta da operação | Leitura com sucesso de protocolo e estado `falhada` com erro no corpo |
| Operação que nunca chega a estado terminal (worker morreu) | Detecção de operação travada por prazo e transição para `falhada` |
| Operação gravada e nunca executada, porque o processo caiu antes de publicar o trabalho | Operação e pedido de execução na mesma transação |
| Estados em texto livre ("quase pronto", "processando 80%") | Conjunto fechado de estados e progresso em campo separado |
| Cancelar apaga o registro da operação e o cliente não sabe o desfecho | Cancelar vira estado terminal visível; excluir é ação separada |
| Cancelamento prometido como garantido, mas o trabalho já tinha aplicado efeitos | Documentar melhor esforço e garantias; desfecho lido na operação |
| Callback como único modo de saber a conclusão | Consulta sempre disponível; callback só acelera |
| Callback com o resultado completo no corpo | Callback só com identificador e estado; leitura autenticada |
| Operação some logo depois de terminar | Retenção publicada, mínima de 24 horas, e expiração informada ao cliente |
| Identificador de operação sequencial, lido sem checar quem criou | Identificador não previsível e autorização por dono ou escopo |
| Uma operação síncrona vira assíncrona sem aviso | Nova operação/versão para a forma assíncrona; mudança tratada como incompatível |
| Cada operação lenta com seu próprio formato de status | Recurso de operação compartilhado com resultado e metadados tipados |
| Endpoint que ora devolve resultado, ora devolve operação, sem pedido do cliente | Preferência explícita do cliente ou forma única por operação |
| Resultado final embutido na operação com megabytes | Recurso de resultado com acesso e retenção próprios, referenciado |

## Exemplo agnóstico

Pedido: gerar um relatório grande. O contrato é assíncrono. A chave de idempotência protege o reenvio.

```
# 1. Aceite
POST /relatorios
Idempotency-Key: 7c1e...        # chave gerada pelo cliente
Prefer: respond-async           # opcional; indica preferência do cliente
{ "periodo": "2026-10", "formato": "tabular" }

-> 202 Accepted
   Location: /operacoes/op_9f3a...
   Retry-After: 5                # dica de intervalo em segundos
   Preference-Applied: respond-async
{
  "id": "op_9f3a...",
  "tipo": "geracao_de_relatorio",
  "estado": "nao_iniciada",
  "criada_em": "2026-12-01T10:00:00Z",
  "atualizada_em": "2026-12-01T10:00:00Z"
}

# Repetição com a mesma chave -> 202 com a MESMA operação, nenhum trabalho novo.

# 2. Acompanhamento
GET /operacoes/op_9f3a...
-> 200 OK
   Retry-After: 5
{
  "id": "op_9f3a...",
  "tipo": "geracao_de_relatorio",
  "estado": "em_execucao",
  "metadados": { "itens_processados": 4200, "itens_estimados": 10000 },
  "criada_em": "2026-12-01T10:00:00Z",
  "atualizada_em": "2026-12-01T10:00:07Z",
  "expira_em": null             # só preenchido quando terminal
}

# 3a. Conclusão com sucesso
GET /operacoes/op_9f3a...
-> 200 OK
{
  "id": "op_9f3a...",
  "estado": "sucedida",
  "resultado": { "relatorio": "/relatorios/rel_55b0..." },   # referência, não o conteúdo
  "atualizada_em": "2026-12-01T10:01:30Z",
  "expira_em": "2026-12-31T10:01:30Z"                         # fim da retenção
}

# 3b. Conclusão com falha (a leitura continua 200)
-> 200 OK
{
  "id": "op_9f3a...",
  "estado": "falhada",
  "erro": {                                  # mesmo formato de erro da API
    "type": "https://api.exemplo/erros/fonte-indisponivel",
    "code": "FONTE_INDISPONIVEL",
    "status": 503,                           # o que a versão síncrona responderia
    "title": "Fonte de dados indisponível",
    "detail": "...",
    "instance": "req_5e10c7",
    "retryable": true
  },
  "expira_em": "2026-12-31T10:01:30Z"
}

# 4. Cancelamento (melhor esforço)
POST /operacoes/op_9f3a...:cancelar
-> 200 OK   { "id": "op_9f3a...", "estado": "em_execucao" }   # pedido registrado
GET  /operacoes/op_9f3a...
-> 200 OK   { "estado": "cancelada", "erro": { "type": "https://api.exemplo/erros/operacao-cancelada",
             "code": "OPERACAO_CANCELADA", "title": "Operação cancelada", "retryable": false } }
# Se o término venceu a corrida, o estado final é "sucedida". O cliente lê e decide.

# 5. Exclusão do registro (não cancela nada)
DELETE /operacoes/op_9f3a...   -> 204 No Content
# Depois da expiração ou da exclusão: GET -> 404 Not Found

# Pseudocódigo do cliente
def aguardar(op_url, prazo_total):
    espera = 1
    fim = agora() + prazo_total
    enquanto agora() < fim:
        resp = GET(op_url)                    # tempo limite próprio, menor que o restante
        se resp é erro definitivo (4xx, exceto 429): lancar resp   # 404: expirou ou não existe
        se resp é 200 e resp.estado em {"sucedida", "falhada", "cancelada"}:
            retornar resp
        # não terminal, estado desconhecido, 429, 5xx ou erro de rede: esperar e continuar
        espera = min(espera * 2, 60)
        pausa = maximo(resp.cabecalho("Retry-After") se houver, espera) + jitter()
        dormir(min(pausa, fim - agora()))
    lancar TempoEsgotadoDoCliente   # a operação continua; o cliente pode retomar pelo id
```

Servidor, aceite:

```
def aceitar(pedido, chave):
    validar(pedido)                           # erro síncrono se inválido
    impressao = hash(canonicalizar(pedido))
    transação:
        op = operacao(dono=pedido.identidade, chave, impressao, estado="nao_iniciada")
        se inserir_se_ausente(op):            # unicidade em (dono, chave)
            inserir pedido_de_trabalho(op.id, pedido) na tabela de saída
        senao:
            op = ler_operacao(dono=pedido.identidade, chave)
            se op nao existe: retornar 409 OPERACAO_EM_ANDAMENTO        # removida agora: repetir
            se op.impressao != impressao: retornar 422 CHAVE_COM_OUTRO_CONTEUDO
    retornar 202(op, localizacao=op.url, intervalo=estimar())           # só depois do commit
```

| Situação | Resultado |
|---|---|
| Queda antes do commit | Nada foi gravado; a repetição cria a operação |
| Queda depois do commit, ou resposta perdida | O trabalho já está na tabela de saída; a repetição devolve a mesma operação |
| Duas requisições simultâneas com a mesma chave | A segunda espera a transação da primeira e devolve a mesma operação |
| Trabalho entregue duas vezes ao executor | O executor reivindica a operação com dono e prazo e só grava se ainda a detém ([idempotency keys](./12-idempotency-keys.md), regra 10) |

## Referências

**Livros**

- JJ Geewax, *API Design Patterns*, cap. 10 (Long-running operations) e cap. 11 (Rerunnable jobs) — https://livebook.manning.com/book/api-design-patterns/chapter-10 — embasa: motivação do padrão, lista de tópicos do capítulo (estrutura da operação, resolução, tratamento de erro, acompanhamento de progresso, cancelamento, pausa e retomada, exploração, persistência) e a separação entre operação e tarefa reexecutável. Aberta apenas a introdução, a motivação e os títulos de seção; detalhes de regra do capítulo foram confirmados pelas fontes abertas abaixo (AIP-151 e o guia de operações do Azure).
- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, padrão Request-Reply — https://www.enterpriseintegrationpatterns.com/patterns/messaging/RequestReply.html — embasa: requisição e resposta em canais separados, espera bloqueante versus callback assíncrono, e o papel do identificador de correlação para casar resposta com pedido.
- Subbu Allamaraju, *RESTful Web Services Cookbook* — (não aberto: citado por conhecimento consolidado), capítulo sobre operações assíncronas e de longa duração — embasa: 202 com recurso de status consultável; confirmado pelo RFC 9110 e pelo padrão de requisição e resposta assíncrona abaixo.

**Artigos/papers**

- IETF, RFC 9110, *HTTP Semantics*, seção 15.3.3 (202 Accepted) — https://www.rfc-editor.org/rfc/rfc9110.html — embasa: 202 é deliberadamente não comprometido, o corpo deve descrever o estado e apontar um monitor de status. O trecho de `Retry-After` (seção 10.2.3) não foi localizado nas partes lidas da página; seu uso como dica de intervalo em segundos é confirmado pelo guia de operações do Azure e pelo padrão de requisição e resposta assíncrona abaixo.
- IETF, RFC 7240, *Prefer Header for HTTP* — https://www.rfc-editor.org/rfc/rfc7240.html — embasa: preferência de resposta assíncrona e de tempo de espera, cabeçalho que informa a preferência aplicada, e o servidor poder ignorar preferências sem sinalizar erro.

**Blogs**

- (nenhum aberto)

**Sites/guias de referência**

- Google, AIP-151, *Long-running operations* — https://google.aip.dev/151 — embasa: limiar de cerca de 10 segundos, campos nome, done, response, error e metadata, erro de início versus erro de execução, tipos de resultado e metadados declarados e incompatibilidade ao mudá-los, operações paralelas (rejeitar ou preemptar), recurso em transição visível e não utilizável, retenção de cerca de 30 dias.
- Google, definição do serviço de operações (`operations.proto`) — https://github.com/googleapis/googleapis/blob/master/google/longrunning/operations.proto — embasa: listar, obter, excluir, cancelar e esperar; cancelamento de melhor esforço que deixa a operação com erro de cancelado; excluir não cancela; espera com limite de tempo que pode voltar cedo.
- Microsoft, *REST API Guidelines* (guia Azure), seção de long-running operations — https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md — embasa: limiar de cerca de 1 segundo no p99, monitor de status com id, tipo e status, cinco estados (não iniciado, em execução, sucedido, falhado, cancelado), 202 em toda operação assíncrona, cabeçalho de localização, intervalo de espera em segundos, resultado só em sucesso e retenção mínima de 24 horas.
- Microsoft, Azure Architecture Center, *Asynchronous Request-Reply pattern* — https://learn.microsoft.com/en-us/azure/architecture/patterns/asynchronous-request-reply — embasa: fluxo 202, endpoint de status, redirecionamento 303 na conclusão, Retry-After, campos do status (estado, criação, última atualização, progresso, erro), cancelamento por exclusão do recurso de status, chave de idempotência, política de retenção e quando preferir callback, SSE ou canais persistentes.
