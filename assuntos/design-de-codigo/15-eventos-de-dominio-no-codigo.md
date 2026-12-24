---
assunto: design-de-codigo
topico: eventos-de-dominio-no-codigo
resumo: Como modelar, criar, coletar e despachar eventos de domínio dentro de um processo, e onde termina o design de código e começa a entrega confiável.
quando_ler: ao decidir se um efeito colateral entre agregados deve virar evento de domínio, ao escolher o momento de despacho em relação à transação, ou ao expor um acontecimento do domínio para outro módulo ou serviço.
relacionados: [design-de-codigo/13-agregados, design-de-codigo/11-organizacao-da-logica-de-negocio, design-de-codigo/16-servicos-de-aplicacao-e-objetos-de-transferencia, design-de-codigo/19-unidade-de-trabalho-e-fronteira-transacional, design-de-codigo/10-padroes-de-projeto-gof, design-de-codigo/12-entidades-e-objetos-de-valor, arquitetura-e-estilos, sistemas-distribuidos-e-consistencia, mensageria-e-processamento-assincrono, apis-e-contratos, planejamento-e-requisitos]
---
# DDD tático: eventos de domínio no código

## Conceitos

**Evento de domínio** é o registro imutável de algo que aconteceu no domínio e que os especialistas de negócio consideram relevante. É um elemento do modelo, escrito na linguagem ubíqua, e não um mecanismo técnico. Um evento afirma um fato consumado: não pede nada a ninguém, não pode ser recusado e não pode ser desfeito (uma correção é um novo evento, não a edição do antigo).

**O que qualifica um acontecimento como evento de domínio**

- Os especialistas do domínio o nomeiam e se importam com ele ("pedido confirmado", "estoque esgotado").
- Já aconteceu: o nome está no passado e o estado que o causou já foi alterado e validado pelo agregado.
- Tem consequência no modelo ou no negócio: alguém, em algum lugar, precisa reagir (ou seria útil registrar para auditoria).
- Não qualifica: mudança técnica sem significado de negócio ("linha gravada", "cache invalidado", "campo X alterado" sem intenção), comando disfarçado ("enviar e-mail") ou notificação de erro de infraestrutura.

**Heurística de descoberta.** Requisitos no formato "quando X acontecer, então Y" apontam para eventos. O "X" é o evento, o "Y" é o efeito secundário tratado por quem reage. Se o requisito descreve uma sequência obrigatória e ordenada dentro do mesmo caso de uso, talvez o "Y" seja só uma etapa do caso de uso e não um efeito a desacoplar.

**Evento × comando × exceção**

| Elemento | Tempo verbal | Pode ser recusado | Destinatários |
|---|---|---|---|
| Comando | imperativo ("confirmar pedido") | sim | exatamente um |
| Evento | passado ("pedido confirmado") | não | zero a muitos |
| Exceção de regra violada | n/a | n/a | quem chamou a operação |

Usar evento no lugar de exceção para sinalizar rejeição de negócio é cheiro: misturar os dois no mesmo fluxo confunde quem lê. Se a operação não pôde ser feita e o chamador precisa saber, retorne erro ou levante exceção; reserve o evento para fatos que de fato ocorreram (inclusive um fato negativo que é conceito do domínio, como "estoque esgotado", quando o negócio pede reação).

**Estrutura mínima do evento**

- Nome no passado, na linguagem ubíqua, específico (evite "pedido atualizado").
- Identidade do agregado de origem e identidades de outros agregados envolvidos.
- Valores necessários para os consumidores não precisarem consultar de volta o agregado de origem (principalmente quando o tratamento é posterior à transação).
- Instante em que ocorreu (tempo do mundo). Se o instante em que o sistema tomou conhecimento diferir (entrada atrasada, importação), registre também esse segundo instante com nome distinto.
- Identificador único do evento, necessário assim que ele possa ser entregue mais de uma vez ou sair do processo (permite deduplicação).
- Imutável: construído com estado completo e só leitura depois.

**Criar × despachar.** São duas responsabilidades separadas:

- **Criar (registrar):** o agregado, no momento em que a mudança de estado acontece, acrescenta o evento a uma lista interna. Não chama manipulador algum. O agregado não conhece quem reage nem usa infraestrutura.
- **Despachar:** um mecanismo fora do modelo (camada de aplicação ou infraestrutura de persistência) recolhe os eventos dos agregados envolvidos na operação e os entrega, em memória, a zero ou mais manipuladores.

Separar as duas coisas mantém o agregado testável (assere-se sobre a lista de eventos, sem mocks nem estado global) e mantém os efeitos colaterais fora do ponto onde o evento foi criado.

**Despacho imediato × diferido.** No despacho imediato o agregado chama um despachador global no instante em que o fato ocorre, e os manipuladores rodam no meio do método do agregado. Isso dificulta o teste do agregado, esconde a ordem de execução e faz o código do modelo ser interrompido por lógica de outros agregados. O padrão dominante é o diferido: registrar e despachar só quando o caso de uso termina a lógica do modelo.

**Momento do despacho em relação à transação**

| Momento | Efeito | Custo |
|---|---|---|
| Imediato (no meio do método) | efeitos ocorrem antes de o agregado terminar | acopla modelo a efeitos, teste difícil |
| Diferido, **antes da confirmação** (mesma transação) | efeito dos manipuladores e mudança original confirmam ou revertem juntos | falha de um manipulador reverte tudo; manipulador não pode fazer chamada externa irreversível; transação cresce e pode tocar vários agregados |
| Diferido, **depois da confirmação** | a mudança original já é durável; manipuladores rodam em transações próprias | consistência eventual entre agregados; falha do manipulador deixa estado inconsistente; se o despacho for só em memória, o evento se perde numa queda entre a confirmação e o despacho |

**Manipuladores.** Um manipulador reage a um tipo de evento. Pode haver zero, um ou vários por evento, e a lista deve poder crescer sem alterar o código que cria o evento (aberto para extensão). Diferente de um comando, que é processado uma vez, um evento pode ser tratado por N consumidores independentes com propósitos diferentes. Manipuladores ficam na camada de aplicação (eles carregam repositórios e coordenam agregados), não dentro do modelo. Ver [serviços de aplicação](./16-servicos-de-aplicacao-e-objetos-de-transferencia.md).

**Usos legítimos**

1. **Desacoplar efeitos secundários** do caso de uso principal (notificar, atualizar projeção, registrar auditoria) para que o caso de uso não cresça a cada nova reação.
2. **Coordenar agregados**: o evento de um agregado dispara a mudança em outro, cada um na sua transação, com consistência eventual (ver [agregados](./13-agregados.md)).
3. **Tornar uma regra explícita**: "quando o cliente vira preferencial, enviar boas-vindas" passa a existir como um evento e um manipulador nomeados, em vez de estar escondida no meio de um serviço.
4. **Ponto de partida para integração**: um manipulador traduz o evento de domínio em evento de integração.

**Evento de domínio × evento de integração**

| Aspecto | Evento de domínio | Evento de integração |
|---|---|---|
| Escopo | dentro do mesmo contexto delimitado e do mesmo processo | entre contextos, módulos, serviços ou sistemas externos |
| Público | o próprio modelo e a camada de aplicação | consumidores que o autor não controla |
| Contrato | interno, evolui junto com o modelo | publicado, versionado, estável |
| Execução | em memória, síncrono ou diferido | assíncrono, via transporte de mensagens |
| Momento | antes ou depois da confirmação, conforme a necessidade | **sempre depois** da confirmação (só se publica o que de fato aconteceu) |
| Garantia | a da transação em que roda | entrega ao menos uma vez, exige idempotência no consumidor |
| Granularidade | fina, reflete passos do modelo | grossa, reflete fatos que interessam a outros contextos |

Semanticamente ambos são notificações de algo que aconteceu; o que muda é o público, o contrato e a garantia de entrega.

**Por que não expor o evento de domínio diretamente.** Ele é detalhe interno: seus campos acompanham a refatoração do modelo, seus nomes podem ser granulares demais e seu conteúdo pode incluir dados que não devem sair. Publicá-lo cria dependência de consumidores externos do modelo interno e congela o design. A saída é um evento de integração próprio, produzido por um manipulador (ou por um tradutor na camada de aplicação), com campos escolhidos e contrato versionado. Esquema e versionamento: ver [apis-e-contratos](../apis-e-contratos/).

**Onde o assunto deixa de ser design de código.** Dentro de um processo, com uma transação e despacho em memória, é design de código. O problema muda de natureza quando o efeito: (a) cruza processos, serviços ou bancos que não compartilham transação; (b) não pode ser perdido se o processo cair entre confirmar e despachar; (c) exige ordem, repetição segura ou entrega a consumidores lentos. Nesses casos é preciso persistir o evento junto com a mudança de estado (mesma transação), entregá-lo depois por um processo confiável e tornar o consumidor idempotente. Isso é entrega confiável: ver [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/) e [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/).

**Fora do escopo deste tópico:** arquitetura orientada a eventos e event sourcing como estilo ([arquitetura-e-estilos](../arquitetura-e-estilos/)), descoberta de eventos por workshop ([planejamento-e-requisitos](../planejamento-e-requisitos/)) e o padrão Observer em geral ([10-padroes-de-projeto-gof](./10-padroes-de-projeto-gof/INDICE.md)). Um barramento em memória é uma aplicação específica de publicador-assinante; aqui interessa só o uso para eventos do domínio.

## Regras

1. **DEVE** nomear o evento no passado, com termos da linguagem ubíqua e específico ao que aconteceu. Porque: o nome é a regra de negócio tornada explícita; nomes como "atualizado" não dizem nada ao leitor nem ao consumidor.
2. **DEVE** criar o evento dentro do agregado, no ponto em que a mudança de estado válida acontece, e apenas registrá-lo (acrescentar a uma lista interna). Porque: o agregado conhece o fato, mas não deve conhecer manipuladores nem infraestrutura.
3. **DEVE** despachar os eventos fora do modelo, depois que a lógica do caso de uso terminou, e não no meio do método do agregado. Porque: despacho imediato esconde a ordem de execução e impede testar o agregado isoladamente.
4. **DEVE** tornar o evento imutável, com estado completo na construção. Porque: ele é um fato; consumidores e logs não podem ver o fato mudar.
5. **DEVE** decidir explicitamente, por manipulador, se roda na mesma transação (antes da confirmação) ou depois dela, e documentar a decisão. Porque: as duas escolhas têm garantias e modos de falha opostos.
6. **DEVERIA** alterar um agregado por transação, com efeitos em outros agregados via evento tratado em transação própria. Exceções aceitas, sempre registradas ([13](./13-agregados.md), regra 16): atomicidade exigida pelo negócio, módulos de um monolito de banco único sem extração planejada, criação em lote, falta de mecanismo assíncrono, transação global imposta. Porque: transações que cobrem vários agregados ampliam bloqueios e acoplam as fronteiras de consistência.
7. **DEVE** tornar idempotente todo manipulador que roda depois da confirmação (ou de forma assíncrona). Porque: o mesmo evento pode ser entregue mais de uma vez; repetir o efeito não pode corromper o estado.
8. **DEVE** manter os manipuladores independentes entre si, sem depender da ordem de execução. Porque: a ordem entre manipuladores do mesmo evento não é parte do contrato; dependência de ordem é fluxo implícito.
9. **DEVE** manter chamadas externas lentas ou irreversíveis (e-mail, serviço remoto) fora de manipuladores que rodam dentro da transação; em vez disso, gravar a mensagem na caixa de saída da mesma transação ou usar um manipulador pós-confirmação. Porque: bloquear a transação por I/O externo prende recursos e, se a transação reverter, o efeito externo já aconteceu.
10. **DEVE** publicar para fora do contexto um evento de integração próprio, traduzido do evento de domínio, e somente depois da confirmação. Porque: eventos internos acompanham o modelo; contratos externos precisam de estabilidade, e publicar antes de confirmar anuncia um fato que pode ser revertido.
11. **DEVERIA** incluir no evento identidades e os valores de que os consumidores precisam, e não uma referência ao agregado vivo. Porque: em tratamento posterior à transação (ou assíncrono) o agregado pode já ter mudado, e a referência impede serializar o evento.
12. **DEVERIA** colocar os manipuladores na camada de aplicação, um por intenção, com nome que combine evento e efeito. Porque: eles usam repositórios e coordenam agregados; o nome permite localizar a regra e entender o fluxo.
13. **DEVERIA** limitar a profundidade da cascata (evento que gera evento que gera evento) e, ao atingir o limite, falhar com erro e manter os eventos pendentes, nunca descartá-los em silêncio. Porque: laços entre manipuladores levam a recursão infinita e a efeitos impossíveis de depurar.
14. **DEVERIA** registrar em log, com um identificador de correlação, cada evento despachado e cada manipulador executado. Porque: o fluxo não aparece no código-fonte de quem criou o evento; o log é o único mapa em produção.
15. **DEVERIA** testar o agregado verificando a lista de eventos registrada, e testar cada manipulador com o evento construído à mão. Porque: a separação criar/despachar existe também para permitir esse teste sem mocks.
16. **EVITAR** evento de domínio para o que é etapa obrigatória e ordenada do próprio caso de uso, ou que precisa devolver resultado ao chamador. Porque: chamada direta é mais legível, e eventos não retornam valor.
17. **EVITAR** eventos para tudo (um por setter, "campo alterado"). Porque: vira log de mudanças sem significado de negócio, multiplica tipos e manipuladores e esconde os fatos relevantes.
18. **EVITAR** dados sensíveis no evento de domínio quando ele puder ser registrado, persistido ou enviado. Porque: o evento circula por logs e armazenamento; copie só o necessário e use identificador em vez do dado.
19. **EVITAR** estado global (despachador estático, registro de callbacks por thread) como mecanismo de despacho. Porque: vaza entre requisições, quebra sob concorrência assíncrona e esconde dependências.
20. **EVITAR** usar a mesma classe como evento de domínio e como contrato público. Porque: obriga o modelo a congelar para não quebrar consumidores externos.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O efeito precisa ser atômico com a mudança original (ou ambos falham, ou ambos acontecem) e mexe no mesmo armazenamento transacional | Despachar antes da confirmação, na mesma transação, com manipulador sem I/O externo | Despachar depois da confirmação e aceitar consistência eventual |
| O efeito toca outro agregado e o negócio tolera atraso | Evento tratado depois da confirmação, em transação própria, com manipulador idempotente | Se o negócio exige atomicidade entre os dois, revisar se são o mesmo agregado; se não couberem em um só, usar a mesma transação como exceção registrada ([13](./13-agregados.md), regra 16) |
| O efeito é chamada externa (e-mail, serviço remoto, outro contexto) | Manipulador que grava a mensagem ou o evento de integração na caixa de saída, na mesma transação; a entrega ocorre depois da confirmação | Não colocar I/O externo no manipulador in-transação |
| O efeito não pode ser perdido se o processo cair entre confirmar e despachar | Persistir o evento na mesma transação da mudança e entregá-lo por processo separado (entrega confiável) | Despacho em memória após confirmação basta quando perder o evento é tolerável ou há reconciliação |
| Existe um único efeito, no mesmo agregado ou no mesmo caso de uso, sem previsão de novos consumidores | Chamada direta explícita | Evento só quando há ou se espera mais de um consumidor, ou o desacoplamento tem valor real |
| O consumidor está em outro contexto, módulo ou serviço | Evento de integração próprio, publicado após a confirmação | Evento de domínio interno fica no contexto |
| O fluxo tem sequência obrigatória de passos com decisão no meio | Orquestração explícita no serviço de aplicação (ou processo de longa duração nomeado) | Cadeia de eventos só se cada passo for independente e o fluxo puder ser lido por tabela de eventos e manipuladores |
| O evento sai do processo ou pode ser entregue mais de uma vez | Dar identificador único e exigir manipuladores idempotentes | Sem identificador, só se a entrega for em memória, uma vez, na mesma transação |
| O agregado precisa de efeito imediato sobre um colaborador | Passar o colaborador como argumento do método (ou usar serviço de domínio) | Evento quando o efeito for secundário e puder ocorrer depois |
| Um evento acumula muitos manipuladores e o caso de uso fica incompreensível | Documentar a lista de manipuladores, reduzir ou agrupar por intenção, ou orquestrar explicitamente | Manter eventos para os efeitos de fato independentes |

> Nota (posição minoritária 1, despacho imediato): a formulação original defendida por Udi Dahan usa um despachador estático chamado no ponto em que o evento é criado, com manipuladores rodando de imediato na mesma transação. A posição dominante hoje é registrar e despachar de forma diferida, pelos motivos de teste e rastreabilidade acima. O próprio autor, em comentários posteriores, passou a preferir modelar certos fluxos como processos de longa duração com mensagens comuns.

> Nota (posição minoritária 2, uma transação por vários agregados): Evans e Vernon defendem uma transação por agregado e consistência eventual entre agregados. Jimmy Bogard aceita despachar antes da confirmação para que efeitos sobre outros agregados, originados do mesmo comando, entrem na mesma transação lógica. Este tópico segue a primeira como padrão e aceita a segunda só nas exceções de [13](./13-agregados.md), regra 16. Se uma operação sempre exige atomicidade entre dois agregados, avalie se eles não deveriam ser um só.

> Nota (posição minoritária 3, antes × depois da confirmação): há fontes que recomendam despachar depois da confirmação por padrão (a unidade de trabalho publica após confirmar) e outras antes. Este tópico adota a decisão por manipulador, conforme a tabela acima. O ponto comum às fontes: eventos de integração só depois.

## Checklist
**Ao planejar**

- [ ] O acontecimento é um fato do domínio que os especialistas reconhecem, e não um detalhe técnico?
- [ ] O nome está no passado e é específico?
- [ ] Qual agregado cria o evento, e em que ponto exato da mudança de estado?
- [ ] Quem reage? Zero, um ou vários? Há expectativa real de novos consumidores?
- [ ] O efeito precisa ser atômico com a mudança original, ou tolera atraso?
- [ ] O manipulador vai rodar antes ou depois da confirmação? Qual a consequência se ele falhar?
- [ ] Perder o evento entre a confirmação e o despacho é aceitável? Se não, o problema já saiu do design de código.
- [ ] Algum consumidor está fora do contexto? Então precisa de evento de integração com contrato próprio.
- [ ] O evento carrega só o necessário (identidades, valores), sem dado sensível desnecessário?
- [ ] Uma chamada direta resolveria com mais clareza?

**Ao revisar**

- [ ] O agregado apenas registra o evento; nenhum manipulador é chamado dentro do modelo?
- [ ] O despachador roda em um ponto único e previsível (fim do caso de uso ou confirmação da transação)?
- [ ] Os eventos são imutáveis e têm identificador e instante de ocorrência?
- [ ] Manipuladores pós-confirmação são idempotentes, e a falha de um não impede os outros nem perde o evento?
- [ ] Nenhum manipulador in-transação faz I/O externo irreversível?
- [ ] Os manipuladores não dependem da ordem entre si e a cascata tem limite?
- [ ] O fluxo evento -> manipuladores está documentado ou listável, e há log com correlação?
- [ ] Nenhum evento de domínio é publicado diretamente para fora do contexto?
- [ ] Há teste do agregado (eventos registrados) e de cada manipulador?
- [ ] Nenhum estado global é usado para despacho?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Nome como "pedido atualizado" ou "dados alterados" | Renomear para o fato de negócio ("endereço de entrega corrigido") ou não criar o evento |
| Agregado chama diretamente um despachador global ao mudar de estado | Registrar em lista interna e despachar fora do modelo |
| Manipulador altera o agregado que criou o evento, dentro da mesma transação, e dispara outro evento que volta ao primeiro | Cortar o ciclo: mover a lógica para o agregado ou orquestrar no serviço de aplicação; impor limite de profundidade |
| Manipulador envia e-mail ou chama serviço remoto dentro da transação | Gravar a mensagem na caixa de saída ou mover para manipulador pós-confirmação |
| Evento publicado para fora com a mesma classe do evento interno | Criar evento de integração separado e traduzi-lo em um manipulador |
| Evento publicado para fora antes da confirmação | Publicar só após a confirmação, com persistência junto da transação quando perder for inaceitável |
| Evento perdido quando o processo cai entre confirmar e despachar, sem reconciliação | Persistir o evento na mesma transação e entregar por processo separado (ver entrega confiável) |
| Manipulador não idempotente rodando pós-confirmação | Guardar identificador do evento tratado ou projetar o efeito como idempotente |
| Dezenas de manipuladores por evento sem índice; ninguém sabe o que acontece ao confirmar um pedido | Manter tabela evento -> manipuladores, agrupar por intenção, usar log com correlação, ou orquestrar explicitamente |
| Fluxo obrigatório de 5 passos implementado como cadeia de eventos | Substituir por orquestração explícita em um serviço de aplicação |
| Evento sem consumidor "para o futuro" | Remover; criar quando houver necessidade (YAGNI) |
| Evento que carrega o agregado inteiro ou referência viva | Reduzir a identidades e valores necessários |
| Evento com número de cartão, senha ou documento completo | Usar identificador e deixar o consumidor consultar o que precisa |
| Evento usado para sinalizar rejeição de regra de negócio, junto com exceções para outros casos | Escolher um mecanismo: erro/exceção para recusa, evento para fato consumado |
| Despachador mutável e estático com callbacks por thread, sem limpeza por requisição | Despachador injetado e escopado à unidade de trabalho |
| Teste do agregado depende de manipuladores reais | Assertar sobre a lista de eventos registrada |

## Exemplo agnóstico
Cenário: confirmar um pedido (de um só produto) deve (a) reservar estoque em outro agregado e (b) avisar outro contexto. A reserva tolera atraso, mas nem ela nem o aviso podem ser perdidos.

```
// --- modelo -------------------------------------------------
evento PedidoConfirmado { idEvento, idPedido, idCliente, sku, qtd, ocorridoEm }

agregado Pedido:
    estado, sku, qtd, eventos = []

    confirmar(agora):
        se estado == CONFIRMADO: retornar      // comando repetido: sem segundo evento
        exigir estado == RASCUNHO              // invariante
        exigir qtd > 0
        estado = CONFIRMADO
        eventos.acrescentar(PedidoConfirmado(novoId(), id, idCliente, sku, qtd, agora))
    // nenhum manipulador chamado aqui

// --- caso de uso (camada de aplicação) ----------------------
funcao confirmarPedido(idPedido):
    com un = abrirUnidadeDeTrabalho():         // sair sem confirmar() descarta
        pedido = un.pedidos.obter(idPedido)
        pedido.confirmar(relogio.agora())
        un.confirmar()

// --- registro: quem reage, e em que momento -----------------
antes da confirmação:   PedidoConfirmado -> TraduzirParaOutroContexto
depois da confirmação:  PedidoConfirmado -> ReservarEstoque

// --- unidade de trabalho ------------------------------------
UnidadeDeTrabalho.confirmar():
    // tudo até confirmarTransacao() é uma transação só: um erro em qualquer linha descarta tudo
    gravarMudancas()                                          // condicionada à versão lida
    para cada e em coletarEventosDosAgregadosVistos():
        para cada m em registro.antesDaConfirmacao(tipo(e)):
            m.executar(e, esta)                               // só escrita local
        para cada m em registro.depoisDaConfirmacao(tipo(e)):
            se profundidade > LIMITE: lançar CascataExcedida(e, m)
            pendencias.inserir(e.idEvento, m.nome, e, profundidade, estado = PENDENTE)
    confirmarTransacao()

// --- despachante: processo contínuo, separado da requisição ---
processo despachante():                                       // várias instâncias podem rodar
    para cada p em pendencias prontas (PENDENTE e com espera vencida):
        tentar:
            com un = abrirUnidadeDeTrabalho(profundidade = p.profundidade + 1):
                // trava a linha até o fim da transação; ocupada ou já concluída -> próxima
                se não un.pendencias.travarSePendente(p.idEvento, p.manipulador): continuar
                registro.obter(p.manipulador).executar(p.evento, un)
                un.pendencias.concluir(p.idEvento, p.manipulador)     // mesma transação do efeito
                un.confirmar()                                // eventos novos viram pendências novas
        capturar erro:                                        // a falha não afeta as outras pendências
            // em transação própria, e só se ainda estiver PENDENTE: tentativas + 1, espera crescente;
            // ao passar do limite de tentativas, estado = QUARENTENA e alerta
            registrarFalha(p.idEvento, p.manipulador, erro)

// --- manipuladores ------------------------------------------
manipulador TraduzirParaOutroContexto(e: PedidoConfirmado, un):
    un.registrarIntencao(PedidoConfirmadoV1 {                 // linha na caixa de saída, não envio
        id: e.idEvento, idPedido: e.idPedido, sku: e.sku, qtd: e.qtd, ocorridoEm: e.ocorridoEm })

manipulador ReservarEstoque(e: PedidoConfirmado, un):
    estoque = un.estoques.obter(e.sku)                        // outro agregado, outra transação
    estoque.reservar(e.idPedido, e.qtd)                       // sem saldo: registra EstoqueInsuficiente,
                                                              // que o pedido trata; repetir não resolveria
```

Percurso sob falha:

- Queda antes de `confirmarTransacao()`: pedido, aviso e pendência são desfeitos juntos.
- Queda logo depois: o aviso já está na caixa de saída e a reserva já está em `pendencias`; o retransmissor e o despachante continuam de onde pararam.
- Queda no meio de `ReservarEstoque`: reserva e conclusão da pendência são desfeitas juntas, e a pendência é executada de novo. Como as duas confirmam na mesma transação, a reserva não acontece duas vezes.
- Dois despachantes na mesma pendência: a trava deixa um só executar; o outro passa adiante.
- Manipulador que falha sempre, ou cascata que passa do limite: a pendência vai para quarentena com alerta. As demais seguem, e o evento continua gravado.

Leitura do exemplo: o agregado só registra; o caso de uso não conhece as reações; a falha de uma reação não aparece como falha da confirmação, que já é durável. O evento de integração é um tipo distinto, com contrato versionado. Ele é gravado antes da confirmação e enviado só depois, por um retransmissor (ver [escrita dupla e outbox](../sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md)). O despachante não garante ordem entre pendências. Um manipulador com efeito fora do banco (e-mail, serviço remoto) não ganha essa proteção contra repetição: ele repassa `idEvento` como chave para o destino descartar duplicatas.

## Referências
**Livros**

- Harry Percival, Bob Gregory, *Architecture Patterns with Python*, cap. 8 (Events and the Message Bus) — https://www.cosmicpython.com/book/chapter_08_events_and_message_bus.html — embasa: eventos como dataclasses nomeados na linguagem do domínio, modelo registra e infraestrutura despacha, três formas de coletar eventos (serviço, serviço com eventos próprios, unidade de trabalho), barramento em memória síncrono, custos (fluxo difícil de seguir, ciclos, magia no commit), eventos para coordenar agregados com consistência eventual.
- Harry Percival, Bob Gregory, *Architecture Patterns with Python*, cap. 11 (Event-Driven Architecture: Using Events to Integrate Microservices) — https://www.cosmicpython.com/book/chapter_11_external_events.html — embasa: distinção entre eventos internos e externos, confiabilidade de entrega e idempotência como preocupações que saem do design de código.
- Vaughn Vernon, *Implementing Domain-Driven Design*, cap. 8 (Domain Events) (não aberto: citado por conhecimento consolidado) — embasa: nomeação no passado, imutabilidade, identificador para deduplicação, publicação a partir de agregados, repasse a contextos remotos; confirmado pela síntese em https://rob-richardson.gitbook.io/software-engineering/implementing-domain-driven-design/8-domain-events/modeling-events e pelo trecho de Vernon e Evans reproduzido na página da Microsoft Learn listada abaixo.
- Scott Millett, Nick Tune, *Patterns, Principles, and Practices of Domain-Driven Design*, cap. 18 (Domain Events) (não aberto: acesso negado à página de prévia; citado por conhecimento consolidado) — embasa: evento de domínio como elemento tático do modelo; regra confirmada pelas demais fontes abertas.

**Artigos/papers**

- Martin Fowler, *Domain Event* (Development of Further Patterns of Enterprise Application Architecture) — https://martinfowler.com/eaaDev/DomainEvent.html — embasa: definição de evento como registro do que aconteceu, dados de origem imutáveis, dois tempos (ocorrência e conhecimento), eventos de correção, e as ressalvas sobre custo do modelo mental.

**Blogs**

- Udi Dahan, *Domain Events – Salvation* — https://udidahan.com/2009/06/14/domain-events-salvation/ — embasa: motivação (modelo encapsulado sem dependências), descoberta pelo "quando" dos requisitos, manipuladores na mesma transação, evitar bloqueio por I/O no manipulador, riscos do estado estático.
- Jimmy Bogard, *A better domain events pattern* — https://lostechies.com/jimmybogard/2014/05/13/a-better-domain-events-pattern/ — embasa: agregado registra e infraestrutura despacha, despacho imediato × diferido, despacho síncrono antes da confirmação ou assíncrono persistido, passar colaborador como argumento quando o efeito é imediato.
- Cesar de la Torre, *Domain Events vs. Integration Events in Domain-Driven Design and microservices architectures* — https://devblogs.microsoft.com/cesardelatorre/domain-events-vs-integration-events-in-domain-driven-design-and-microservices-architectures/ — embasa: tabela evento de domínio × evento de integração, publicar integração só depois da persistência, marcar eventos como prontos na mesma transação, idempotência por duplicatas.

**Sites/guias de referência**

- Microsoft Learn, *Domain events: Design and implementation* — https://learn.microsoft.com/en-us/dotnet/architecture/microservices/microservice-ddd-cqrs-patterns/domain-events-design-implementation — embasa: manipuladores na camada de aplicação, evento como classe imutável no passado, despacho antes ou depois da confirmação e suas consequências, uma transação por agregado × transação única (Evans, Vernon, Bogard), compensação de inconsistências, evento de integração gerado por manipulador.
- Kamil Grzybek, *Modular Monolith with DDD* (README) — https://github.com/kgrzybek/modular-monolith-with-ddd — embasa: agregado registra eventos, despacho pela unidade de trabalho ao confirmar, comunicação entre módulos só por eventos de integração assíncronos, caixa de saída e de entrada para entrega ao menos uma vez.
- Rob Richardson, notas de estudo de *Implementing Domain-Driven Design*, "Modeling Events" — https://rob-richardson.gitbook.io/software-engineering/implementing-domain-driven-design/8-domain-events/modeling-events — embasa: propriedades do evento (instante, identidades, identificador para deduplicação), imutabilidade, nome no passado (resumo de terceiro sobre o livro de Vernon).
