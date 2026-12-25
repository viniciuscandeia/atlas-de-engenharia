---
assunto: apis-e-contratos
topico: apis-rpc-e-linguagens-de-definicao-de-interface
resumo: "Como projetar APIs de chamada de procedimento remoto com linguagem de definição de interface: serviços, mensagens, erros, prazos, cancelamento, streaming e coexistência com estilo de recursos."
quando_ler: "ao definir um serviço RPC em IDL, ao escolher entre chamada unária e streaming, ao modelar erros e prazos de um contrato RPC ou ao expor o mesmo serviço também como API de recursos"
relacionados: [apis-e-contratos/01-fundamentos-de-design-de-api-e-contrato, apis-e-contratos/02-estilos-de-api-e-criterios-de-escolha, apis-e-contratos/03-apis-orientadas-a-recursos, apis-e-contratos/06-descricao-formal-de-contratos, apis-e-contratos/10-formato-de-erro, apis-e-contratos/12-idempotency-keys, apis-e-contratos/13-operacoes-de-longa-duracao, apis-e-contratos/14-compatibilidade-e-evolucao-de-schema, apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente, resiliencia-e-tolerancia-a-falhas, escalabilidade-e-performance, sistemas-distribuidos-e-consistencia]
---
# APIs RPC e linguagens de definição de interface

## Conceitos

**RPC (chamada de procedimento remoto)** é um estilo de API em que o cliente invoca uma operação nomeada, com parâmetros e resultado tipados, executada em outro processo. O estilo é orientado a **ação** (verbo), ao contrário do estilo de recursos, orientado a **substantivo** com um conjunto fixo de verbos de protocolo (ver [03](./03-apis-orientadas-a-recursos.md)). Critério de escolha entre estilos: [02](./02-estilos-de-api-e-criterios-de-escolha.md).

**IDL (linguagem de definição de interface)** é uma notação neutra de linguagem de programação na qual se declaram **serviços** (conjuntos de métodos), **mensagens** (estruturas de dados), enumerações e, em alguns casos, opções de mapeamento. Um compilador gera **stubs** a partir da IDL:

- **stub de cliente**: função local que serializa os argumentos, envia, espera e desserializa o resultado;
- **esqueleto de servidor**: interface que a implementação preenche, mais o código que desserializa a entrada e serializa a saída.

A IDL é a **fonte única da verdade do contrato**: o código dos dois lados é derivado dela. Isso dá tipagem estática, geração de clientes em várias linguagens e verificação mecânica de compatibilidade (ver [06](./06-descricao-formal-de-contratos.md) e [14](./14-compatibilidade-e-evolucao-de-schema.md)).

**Serialização binária versus textual.** Formatos binários com schema usam identificadores numéricos de campo (tags) em vez de nomes: são compactos e rápidos, e o nome do campo não aparece no fio. Formatos textuais carregam nomes e são legíveis, porém maiores e sem tipagem forte. Em RPC o padrão é binário com schema; a representação textual serve para depuração e para a exposição em estilo de recursos. Desempenho de serialização e rede: [escalabilidade-e-performance](../escalabilidade-e-performance/).

**O que a IDL garante.**

- Forma estática: nomes de métodos, tipos e cardinalidade dos campos.
- Código gerado consistente nos dois lados.
- Um ponto mecânico para detectar quebras de compatibilidade de **formato**.

**O que a IDL não garante.**

- **Semântica**: o que o método faz, pré e pós-condições, efeitos colaterais.
- **Idempotência e segurança de retentativa**: a IDL não diz se repetir a chamada é seguro.
- **Latência, ordem entre chamadas distintas e disponibilidade.**
- **Validade de valores**: um campo inteiro aceita valores sem sentido para o domínio.
- **Compatibilidade de comportamento**: mudar o significado de um campo sem mudar seu tipo passa em qualquer verificação de schema.
- **Entrega exatamente uma vez**: o chamador que não recebe resposta não sabe se a operação ocorreu.

**Falácias da transparência de localização.** A ideia de que uma chamada remota possa parecer uma chamada local é a premissa original das RPCs e a crítica mais citada contra elas. Uma chamada remota difere da local em quatro pontos: **latência** muito maior e variável; **acesso à memória** (não se passa ponteiro nem referência, tudo é copiado por valor); **falha parcial** (o chamador pode não saber se a operação ocorreu); **concorrência** (o servidor atende outros chamadores ao mesmo tempo). Consequência de projeto: o contrato RPC não pode esconder esses fatos. Deve **expor** prazo, erro de rede, cancelamento e semântica de retentativa como parte da assinatura do método, e os métodos devem ser pensados como operações de rede, não como getters e setters.

> Nota (posição minoritária): parte dos autores (crítica de convenção versus correção) sustenta que RPC com IDL é falho por construção e que estilos de recursos ou mensageria assíncrona tratam a distribuição com mais honestidade, por acoplarem menos a operação. A posição dominante na prática é usar RPC com IDL **desde que** o contrato exponha falha, prazo e retentativa de forma explícita, conforme as regras abaixo.

**Tipos de chamada.**

- **Unária**: uma requisição, uma resposta.
- **Streaming do servidor**: uma requisição, sequência de respostas até o servidor encerrar.
- **Streaming do cliente**: sequência de mensagens do cliente, uma resposta ao final.
- **Streaming bidirecional**: os dois lados enviam sequências independentes; a ordem entre leituras e escritas é livre e definida pela aplicação.

A ordem das mensagens é garantida **dentro** de uma chamada, nunca entre chamadas distintas. Cliente e servidor decidem de forma independente se a chamada teve sucesso; podem divergir (o servidor conclui com sucesso e a resposta chega depois do prazo do cliente).

**Prazo (deadline) e cancelamento.** Prazo é um instante após o qual o cliente não espera mais a resposta; timeout é uma duração que, somada ao instante de início, vira prazo. Ao expirar, o cliente falha a chamada com o código de prazo excedido e o runtime cancela o lado do servidor. Cancelar interrompe o trabalho que ainda não foi feito; **não desfaz** o que já foi feito. Como técnica de resiliência, a propagação de prazos entre serviços é tratada em [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/); aqui só interessa o que o contrato precisa declarar.

## Regras

**Definição de serviços e mensagens**

1. **DEVE** tratar a IDL como fonte única do contrato e gerar os stubs dos dois lados a partir dela, sem tipos escritos à mão duplicando o schema. Porque: duplicar o contrato cria divergência silenciosa.
2. **DEVE** definir um par de mensagens de requisição e resposta **dedicado a cada método**, nomeadas pelo método (`<Metodo>Request`, `<Metodo>Response`), mesmo quando vazias. Porque: reutilizar mensagens entre métodos obriga a ignorar campos e impede evoluir um método sem afetar os outros.
3. **DEVE** usar mensagem vazia própria por método, em vez de um tipo vazio compartilhado. Porque: permite adicionar campos depois sem quebrar o contrato.
4. **DEVE** separar as mensagens da API das estruturas de armazenamento, com uma camada de tradução entre elas. Porque: o formato interno evolui em ritmo diferente do contrato público.
5. **DEVE** numerar campos de forma estável e **nunca reutilizar** um identificador de campo removido; marcá-lo como reservado, junto com o nome. Porque: dados antigos em trânsito ou armazenados seriam lidos com o significado errado.
6. **DEVE** declarar o primeiro valor de toda enumeração como "não especificado", sem significado de negócio. Porque: o valor padrão de campo ausente não pode ser confundido com uma opção real, e a enumeração poderá crescer.
7. **DEVE** tratar valores desconhecidos de enumeração como possíveis no cliente e no servidor. Porque: clientes e servidores não atualizam ao mesmo tempo.
8. **DEVE** usar tipos comuns para duração, instante, máscara de campos e dinheiro em vez de inteiros crus como `timeout_ms`. Porque: unidade e fuso ficam no tipo, não na convenção.
9. **DEVERIA** usar enumeração em vez de booleano quando o conceito puder ganhar um terceiro estado. Porque: trocar o tipo depois quebra o contrato.
10. **DEVERIA** manter cada mensagem com poucos campos e quebrar mensagens com centenas de campos em submensagens coesas. Porque: mensagens enormes aumentam custo de memória e atrapalham a geração de código.
11. **EVITAR** campos obrigatórios no schema. Porque: não podem ser removidos sem quebrar clientes antigos; declare obrigatoriedade na documentação e valide no servidor, devolvendo erro de argumento inválido.
12. **EVITAR** tipo "qualquer mensagem" (contêiner opaco) como campo regular. Porque: remove a verificação estática que é a razão de usar IDL.
13. **EVITAR** depender da estabilidade byte a byte da serialização (chaves de cache, assinaturas, comparação por hash). Porque: a serialização pode variar entre versões e linguagens.

**Granularidade**

14. **DEVE** modelar métodos como operações de **negócio de granularidade grossa o suficiente para uma ida e volta de rede**, não como acessos a atributo. Porque: a latência remota torna a conversa de muitas chamadas pequenas ("chatty") inviável e deixa o estado intermediário visível.
15. **DEVE** manter cada método com **uma responsabilidade** e um conjunto coerente de erros. Porque: métodos que fazem coisas diferentes conforme flags não podem ser documentados nem testados com clareza.
16. **DEVERIA** agrupar em um serviço os métodos que mudam juntos, que pertencem ao mesmo dono e que compartilham o mesmo vocabulário de domínio. Porque: o serviço é a unidade de versionamento e de propriedade do contrato.
17. **DEVERIA** oferecer métodos de leitura em lote ou com projeção de campos quando o cliente costuma precisar de muitos itens por tela. Porque: evita N chamadas em sequência. A semântica do lote está em [11](./11-contrato-de-escrita-e-concorrencia.md) e a projeção em [08](./08-filtragem-ordenacao-e-projecao.md).
18. **EVITAR** o serviço "faz tudo" com métodos genéricos de um único tipo de mensagem. Porque: perde-se a tipagem e todo método evolui amarrado ao mesmo schema.
19. **DEVE** deixar explícito, para cada método, se é **seguro** (só leitura), **idempotente** (repetir produz o mesmo efeito) ou não idempotente, na documentação do contrato e nos metadados da IDL quando houver. Porque: sem isso o chamador não sabe se pode retentar; ver [12](./12-idempotency-keys.md).
20. **DEVERIA** aceitar uma chave de idempotência nas operações que criam ou alteram estado. Porque: prazo excedido e falha de rede deixam o resultado desconhecido, e a retentativa duplicaria a operação.

**Erros**

21. **DEVE** usar o conjunto fixo de códigos de status do protocolo RPC para classificar a falha, e não inventar códigos próprios paralelos nem devolver erro de negócio como sucesso com campo `ok=false`. Porque: clientes, proxies e bibliotecas de retentativa decidem a conduta pelo código.
22. **DEVE** escolher o código pela ação que o chamador deve tomar: argumento inválido (a entrada está errada em qualquer estado do sistema); precondição falha (a entrada é válida, mas o estado do sistema não permite; não retentar até corrigir o estado); fora de faixa (posição além do limite, útil para detectar o fim de iteração); abortado (conflito de concorrência; refazer a sequência inteira em nível mais alto); indisponível (transitório; retentar só a chamada, com recuo). Porque: erros mal classificados disparam retentativa indevida ou escondem falhas permanentes.
23. **DEVE** distinguir não autenticado (chamador não identificado) de permissão negada (identificado sem direito). Porque: a correção é diferente (obter credencial ou pedir acesso).
24. **DEVE** dar a quem não tem direito a mesma resposta, exista ou não o recurso: permissão negada nos dois casos quando o direito é decidido sem consultar o recurso (sobre a coleção ou o pai); não encontrado nos dois casos quando depende do próprio recurso (dono, inquilino). O critério é um só para RPC e recursos ([03](./03-apis-orientadas-a-recursos.md), regra 32; [erros e validação](../erros-e-validacao/02-taxonomia-de-erros.md)). Porque: o que revela a existência é a diferença entre as respostas, não o código escolhido.
25. **DEVE** reservar os códigos de erro interno e desconhecido a falhas realmente inesperadas, e não usá-los como coringa. Porque: são o sinal de defeito do lado do servidor e alimentam alertas.
26. **DEVERIA** devolver, junto do código, uma mensagem curta para desenvolvedor e **detalhes estruturados legíveis por máquina**: um identificador de motivo estável em caixa alta, o domínio gerador e um mapa de metadados com os valores dinâmicos; opcionalmente mensagem localizada e link de ajuda. Porque: mensagens de texto mudam, e o cliente precisa de um identificador estável para ramificar. Formato detalhado em [10](./10-formato-de-erro.md).
27. **EVITAR** colocar valores dinâmicos só no texto da mensagem. Porque: obriga o cliente a analisar texto.
28. **EVITAR** detalhes de erro grandes. Porque: em geral viajam em metadados finais do protocolo, que têm limite de tamanho; exceder pode fazer o erro original se perder. Intermediários também podem não enxergar os detalhes.
29. **EVITAR** erros parciais em chamadas unárias. Porque: o cliente não consegue tratar sucesso e falha misturados de forma uniforme; para lote com falha parcial, use operação de longa duração ou devolva por item um status explícito no corpo da resposta ([13](./13-operacoes-de-longa-duracao.md), [11](./11-contrato-de-escrita-e-concorrencia.md)).
30. **DEVE** documentar, por método, o conjunto de códigos que ele pode devolver e a conduta do chamador (retentar, corrigir a entrada, desistir). Porque: erro faz parte da assinatura em uma chamada remota.

**Prazos e cancelamento no contrato**

31. **DEVE** exigir que todo cliente defina prazo em toda chamada e **documentar o prazo típico e o máximo** de cada método. Porque: o padrão de muitos runtimes é não ter prazo e esperar indefinidamente, o que esgota recursos do cliente.
32. **DEVE** documentar que um **prazo excedido não significa que a operação falhou**: pode ter sido concluída com a resposta chegando tarde. Porque: sem essa informação o cliente retenta operações de mudança de estado e as duplica.
33. **DEVE** fazer o servidor observar o cancelamento e o prazo restante e interromper o trabalho iniciado para a chamada. Porque: o runtime só cancela a chamada; o trabalho da aplicação continua até alguém parar.
34. **DEVE** declarar o que acontece com o trabalho já feito quando há cancelamento: normalmente nada é desfeito. Porque: mudanças anteriores ao cancelamento permanecem.
35. **DEVERIA** propagar o prazo restante nas chamadas a serviços de apoio, expresso como duração restante e não como instante absoluto. Porque: evita erro por diferença de relógio entre máquinas. Técnica em [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/).
36. **DEVERIA** aceitar prazos curtos em leituras e prazos maiores, documentados, em operações pesadas; para trabalho que excede o prazo razoável de uma chamada, **EVITAR** a chamada unária bloqueante e usar operação de longa duração ([13](./13-operacoes-de-longa-duracao.md)). Porque: prazos longos mantêm conexões e recursos presos.

**Streaming**

37. **DEVE** usar chamada unária por padrão. Porque: é mais simples de testar, de retentar, de balancear carga e de observar.
38. **DEVERIA** usar streaming do servidor quando o resultado é uma sequência grande ou ilimitada que o cliente processa de forma incremental, ou quando o servidor envia eventos ao longo do tempo. Porque: evita montar toda a resposta em memória e reduz o tempo até o primeiro item.
39. **DEVERIA** usar streaming do cliente para envio de grande volume em uma só chamada (carga, telemetria), com um resultado agregado ao final. Porque: evita uma chamada por item, mas o resultado só vem no fim.
40. **DEVERIA** reservar streaming bidirecional para conversas realmente intercaladas (sessão interativa, protocolo de assinatura com confirmações). Porque: é o tipo de chamada mais difícil de testar, retentar, limitar e observar.
41. **DEVE** definir, em stream longo, como o cliente retoma após queda: marcador de posição (token de continuação) em cada mensagem ou pedido de retomada a partir de um marcador. Porque: a falha de rede encerra o stream e as mensagens não confirmadas se perdem.
42. **DEVE** definir fluxo de controle e limites: tamanho máximo de mensagem, tempo máximo de vida do stream e política de contrapressão. Porque: um consumidor lento pode reter memória no produtor.
43. **DEVE** definir o significado da ordem e do fim do stream: o encerramento com status sinaliza término normal ou erro, e o erro pode ocorrer após mensagens já entregues. Porque: o cliente precisa saber distinguir "lista completa" de "lista truncada".
44. **EVITAR** streaming para paginação simples de conjuntos pequenos. Porque: paginação com chamadas unárias ([09](./09-paginacao.md)) é retentável e sem estado de conexão.
45. **EVITAR** streams de vida muito longa atrás de intermediários que reciclam conexões ociosas, sem mensagens de batimento. Porque: o intermediário encerra o stream sem aviso. Entrega em tempo real ao cliente final: [20](./20-comunicacao-em-tempo-real-com-o-cliente.md).

**Coexistência com o estilo de recursos**

46. **DEVERIA** expor o mesmo serviço também em estilo de recursos por **mapeamento declarativo** (anotação por método no próprio contrato, com verbo, caminho, corpo e parâmetros de consulta), e não por uma segunda implementação. Porque: um contrato só, duas portas de entrada, sem divergência.
47. **DEVE**, quando houver mapeamento, projetar o RPC já pensando em recursos: métodos padrão (obter, listar, criar, atualizar, excluir) sobre recursos nomeados, com o campo de nome do recurso e o campo de pai padronizados; métodos personalizados só quando o padrão não expressa a ação. Porque: o mapeamento fica natural e previsível ([03](./03-apis-orientadas-a-recursos.md)).
48. **DEVE**, em método personalizado, nomeá-lo com verbo seguido de substantivo, sem preposição, sem os verbos padrão e sem "Async", e usar POST quando houver efeito colateral. Porque: nomes previsíveis mapeiam para caminhos previsíveis.
49. **DEVE** definir que nenhum método de leitura mapeado receba corpo, e que criação e atualização usem corpo. Porque: é o que o protocolo de recursos permite.
50. **EVITAR** mapear streaming bidirecional para o estilo de recursos; ofereça equivalente não streaming ou canal de tempo real dedicado. Porque: o protocolo de requisição e resposta não comporta o tipo de chamada.
51. **DEVE** definir a correspondência de erros: o código de status RPC mapeia para um código do protocolo de recursos, e o corpo de erro carrega o mesmo motivo, domínio e metadados nos dois mundos. Porque: o cliente nos dois estilos deve tomar a mesma decisão.
52. **EVITAR** campos cujo nome JSON difira do nome na IDL, exceto por compatibilidade. Porque: duplica vocabulário e confunde a documentação.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Os clientes são serviços internos, controlados, com muitas chamadas e latência importa | RPC com IDL e serialização binária | Estilo de recursos ([02](./02-estilos-de-api-e-criterios-de-escolha.md)) |
| Os clientes são terceiros, navegadores ou ferramentas genéricas | Estilo de recursos, ou RPC com mapeamento para recursos | RPC puro só com stubs gerados e distribuídos |
| A operação é uma ação de negócio que não é criar, ler, atualizar ou excluir um recurso | Método personalizado com verbo e substantivo | Método padrão sobre o recurso |
| Resultado cabe em memória e tem tamanho limitado | Chamada unária (com paginação se listar) | Streaming do servidor |
| Sequência ilimitada, eventos contínuos ou itens grandes demais para uma resposta | Streaming do servidor com marcador de retomada | Paginação com chamadas unárias |
| Envio de grande volume de itens com resultado único | Streaming do cliente | Método de lote unário com limite de itens |
| Conversa intercalada entre as duas pontas | Streaming bidirecional, com limites e retomada definidos | Duas chamadas unárias ou um streaming do servidor mais chamadas unárias |
| Trabalho dura mais que um prazo razoável | Operação de longa duração ([13](./13-operacoes-de-longa-duracao.md)) | Chamada unária com prazo documentado |
| Prazo excedido em operação que muda estado | Consultar o resultado ou retentar com chave de idempotência ([12](./12-idempotency-keys.md)) | Retentar livremente (só para leituras e operações idempotentes) |
| Cliente precisa ramificar por tipo de falha | Código de status mais motivo estável nos detalhes | Só código de status, se a conduta for a mesma para todos os casos de uma classe |
| Entrada válida, mas o estado impede a operação | Precondição falha (não retentar) | Argumento inválido, se o valor está errado em qualquer estado |
| Conflito de concorrência | Abortado, com refazer a sequência | Precondição falha, se não houver o que refazer |
| Dados vão para armazenamento duradouro | Mensagens de armazenamento separadas das da API | Reutilizar a mensagem da API só em protótipo descartável |

> Nota (posição minoritária): alguns guias aceitam reutilizar a mesma mensagem de requisição em vários métodos quando o conjunto de campos é idêntico. A posição dominante dos guias de estilo de IDL é uma mensagem por método, porque o custo é baixo e a liberdade de evolução é grande.

> Nota (posição minoritária): o protocolo recomenda detalhes de erro estruturados apenas quando o formato de dados é compatível; o modelo padrão de erro (código mais mensagem) é o único independente de formato de serialização. Adote detalhes estruturados quando todos os clientes puderem decodificá-los, e mantenha o código de status como informação principal.

## Checklist

**Ao planejar**

- [ ] A escolha de RPC está justificada contra estilo de recursos e mensageria (clientes, latência, tipagem, ferramentas).
- [ ] Os métodos são operações de negócio de granularidade de uma ida e volta, e cada um tem uma responsabilidade.
- [ ] Cada método tem requisição e resposta próprias, nomeadas pelo método.
- [ ] Cada método declara se é seguro, idempotente ou não idempotente.
- [ ] Prazo típico e máximo definidos por método; operação mais longa que isso virou operação de longa duração.
- [ ] Conjunto de códigos de erro por método e conduta do chamador definidos.
- [ ] Para cada chamada com streaming, há motivo documentado para não usar chamada unária; retomada, limites e contrapressão definidos.
- [ ] Decidido se o serviço também será exposto em estilo de recursos e, se sim, o mapeamento declarativo está no contrato.
- [ ] Estratégia de verificação automática de compatibilidade do schema definida ([14](./14-compatibilidade-e-evolucao-de-schema.md)).

**Ao revisar**

- [ ] Nenhum identificador de campo foi reutilizado; os removidos estão reservados (número e nome).
- [ ] Toda enumeração tem valor zero "não especificado" sem significado de negócio.
- [ ] Não há campo obrigatório no schema nem tipo opaco "qualquer mensagem" sem justificativa.
- [ ] Nenhuma mensagem é compartilhada entre métodos nem com o armazenamento.
- [ ] Todo erro devolve código de status adequado, motivo estável, domínio e metadados; nenhum erro de negócio volta como sucesso.
- [ ] Não há uso de "desconhecido" ou "interno" como coringa.
- [ ] O servidor verifica cancelamento e prazo restante em trabalho longo.
- [ ] O contrato diz que prazo excedido não implica falha e que cancelamento não desfaz o trabalho feito.
- [ ] Todo stream tem tamanho máximo de mensagem, vida máxima e sinal de fim definidos.
- [ ] O mapeamento para estilo de recursos não tem corpo em leitura e não inclui streaming bidirecional.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Cliente chama `getX`, `getY`, `getZ` em sequência para montar uma tela | Criar método de granularidade de negócio ou leitura em lote com projeção |
| Mesma mensagem usada como requisição de vários métodos, com campos "ignorados em alguns casos" | Mensagem dedicada por método |
| Método com parâmetro `modo` que muda inteiramente o comportamento | Separar em métodos distintos |
| Resposta de sucesso com campo `erro` ou `sucesso=false` | Devolver código de status; o corpo só no caso de sucesso |
| Todo erro sai como "desconhecido" ou "interno" | Classificar pelo código que reflete a ação do chamador |
| Cliente retenta tudo ao ver prazo excedido ou indisponível | Documentar idempotência, usar chave de idempotência, retentar só o seguro |
| Cliente sem prazo definido, chamadas penduradas | Prazo obrigatório por chamada e documentado por método |
| Servidor continua processando depois que o cliente cancelou ou o prazo expirou | Verificar cancelamento no laço de trabalho e liberar recursos |
| Código de campo reaproveitado após remoção | Reservar número e nome; criar campo novo com número novo |
| Booleano que virou "terceiro estado" com valor mágico | Substituir por enumeração desde o início |
| Streaming bidirecional usado para uma única pergunta e resposta | Chamada unária |
| Stream de horas sem retomada nem batimento, cortado por intermediário | Marcador de retomada, batimento e vida máxima definida |
| Mapeamento para recursos usando verbos fora do padrão ou corpo em leitura | Seguir o padrão do protocolo de recursos; método personalizado só quando necessário |
| Mensagem de erro com valores dinâmicos e sem identificador estável | Motivo estável mais metadados; texto só para leitura humana |
| Tipos da IDL escritos à mão no cliente em paralelo ao gerado | Usar só o código gerado |
| Chamada remota escondida atrás de interface idêntica à local, sem expor erro nem prazo | Expor erro, prazo e cancelamento na assinatura do cliente |

## Exemplo agnóstico

IDL neutra (sintaxe ilustrativa) para um serviço de pedidos, com unária, streaming do servidor e método personalizado. Cada método tem requisição e resposta próprias.

```
service Pedidos {
  // Seguro (somente leitura). Prazo típico 200 ms, máximo 2 s.
  // Erros: nao_encontrado, permissao_negada, nao_autenticado.
  metodo ObterPedido(ObterPedidoRequest) -> ObterPedidoResponse
    mapeamento: GET /v1/{nome=pedidos/*}

  // Idempotente por chave de idempotência. Prazo máximo 5 s.
  // Erros: argumento_invalido, ja_existe, precondicao_falha, recurso_esgotado.
  // Prazo excedido NÃO implica falha: repetir com a mesma chave.
  metodo CriarPedido(CriarPedidoRequest) -> CriarPedidoResponse
    mapeamento: POST /v1/{pai=clientes/*}/pedidos corpo=pedido

  // Ação que não é CRUD: verbo + substantivo, efeito colateral => POST.
  // Erros: nao_encontrado, precondicao_falha (pedido já despachado).
  metodo CancelarPedido(CancelarPedidoRequest) -> CancelarPedidoResponse
    mapeamento: POST /v1/{nome=pedidos/*}:cancelar corpo=*

  // Streaming do servidor: eventos de mudança de status.
  // Sem mapeamento para recursos (stream de longa vida); retomada por marcador.
  // Fim normal = status ok; fim anormal = status de erro após mensagens já entregues.
  metodo AcompanharPedido(AcompanharPedidoRequest) -> stream AcompanharPedidoResponse
}

mensagem CriarPedidoRequest {
  1: texto  pai                  // "clientes/{id}"
  2: texto  chave_idempotencia   // obrigatório por documentação; validado no servidor
  3: Pedido pedido
}

mensagem AcompanharPedidoRequest {
  1: texto nome                  // "pedidos/{id}"
  2: texto marcador_retomada     // vazio = a partir do início
}

mensagem AcompanharPedidoResponse {
  1: StatusPedido status
  2: texto        marcador_retomada   // enviar de volta para retomar após queda
}

enum StatusPedido {
  STATUS_PEDIDO_NAO_ESPECIFICADO = 0   // sem significado de negócio
  STATUS_PEDIDO_CRIADO           = 1
  STATUS_PEDIDO_DESPACHADO       = 2
  STATUS_PEDIDO_CANCELADO        = 3
  reservado 4, 5                       // valores removidos
}
```

Erro devolvido (conceitual):

```
status:   precondicao_falha
mensagem: "Pedido já despachado; cancelamento não é mais possível."
detalhes:
  motivo:   PEDIDO_JA_DESPACHADO
  dominio:  pedidos.exemplo
  metadados: { pedido: "pedidos/123", despachado_em: "2026-01-10T12:00:00Z" }
```

Cliente (pseudocódigo), com o prazo explícito e retentativa só onde é seguro:

```
chamada = nova_chamada(prazo = agora() + 2s)
resposta, status = cliente.ObterPedido(chamada, {nome: "pedidos/123"})
se status == indisponivel: retentar com recuo exponencial dentro do prazo restante
se status == prazo_excedido: leitura => retentar; escrita => repetir só com a mesma chave_idempotencia

servidor, no laço de trabalho:
  se chamada.cancelada() ou chamada.prazo_restante() <= 0: liberar recursos e encerrar
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 4 (Encoding and Evolution: seções "Modes of Dataflow", "Dataflow Through Services: REST and RPC") — https://stevesuave.github.io/ddia-wiki-quartz/rpc — embasa: problemas da RPC em relação à chamada local (falha, timeout, retentativa e idempotência, latência variável, codificação por valor). Resumo de terceiros aberto; o texto do livro não foi aberto (não aberto: citado por conhecimento consolidado, capítulo 4), e as regras sobre falha parcial e retentativa são confirmadas também por grpc.io e Vinoski.

**Artigos/papers**

- Steve Vinoski, "Convenience Over Correctness", *IEEE Internet Computing*, jul./ago. 2008 — https://steve.vinoski.net/blog/?p=77 — embasa: crítica à RPC por esconder latência, concorrência e falha parcial, e acoplamento de operação pela IDL (versão no blog do autor, com resumo e comentários).
- Waldo, Wyant, Wollrath e Kendall, "A Note on Distributed Computing", Sun Microsystems Laboratories, TR-94-29, 1994 (não aberto: citado por conhecimento consolidado; texto não obtido) — embasa: as quatro diferenças entre chamada local e remota (latência, acesso à memória, falha parcial, concorrência), confirmadas pelo resumo de Vinoski aberto acima.
- Birrell e Nelson, "Implementing Remote Procedure Calls", *ACM TOCS*, 1984 (não aberto: citado por conhecimento consolidado) — embasa: origem dos stubs e da IDL.

**Blogs**

- Steve Vinoski, blog pessoal, post "Convenience Over Correctness" — https://steve.vinoski.net/blog/?p=77 — embasa: posição minoritária contra RPC e as ressalvas do autor nos comentários.

**Sites/guias de referência**

- grpc.io, "Core concepts, architecture and lifecycle" — https://grpc.io/docs/what-is-grpc/core-concepts/ — embasa: os quatro tipos de chamada, garantia de ordem dentro da chamada, prazos, cancelamento sem reversão, metadados.
- grpc.io, "Deadlines" — https://grpc.io/docs/guides/deadlines/ — embasa: prazo como instante, ausência de prazo por padrão, cancelamento do servidor, aplicação precisa parar o trabalho, propagação como duração restante.
- grpc.io, "Error handling" — https://grpc.io/docs/guides/error/ — embasa: modelo padrão e modelo rico de erro, limites dos detalhes em metadados finais.
- grpc.io, "Status codes and their use in gRPC" — https://grpc.io/docs/guides/status-codes/ — embasa: escolha entre argumento inválido, precondição falha, fora de faixa, abortado e indisponível; retentativa por código.
- protobuf.dev, "Proto Best Practices" — https://protobuf.dev/best-practices/dos-donts/ — embasa: não reutilizar tags, reservar campos, enum com valor zero não especificado, não usar campos obrigatórios, tipos comuns, separar mensagens de API e de armazenamento, não depender da serialização estável.
- Google API Improvement Proposals, índice geral — https://google.aip.dev/general — embasa: localização das propostas de métodos padrão, personalizados, máscaras de campo, operações de longa duração e erros.
- AIP-193, Errors — https://google.aip.dev/193 — embasa: código de status canônico, motivo e domínio estáveis, metadados, mensagem localizada, permissão antes de existência, sem erros parciais.
- AIP-127, HTTP and gRPC Transcoding — https://google.aip.dev/127 — embasa: mapeamento declarativo do mesmo serviço para recursos, sem corpo em GET e DELETE, streaming bidirecional sem mapeamento.
- AIP-136, Custom methods — https://google.aip.dev/136 — embasa: nomeação e verbo HTTP de métodos personalizados, mensagens de requisição e resposta nomeadas pelo método.
