---
assunto: sistemas-distribuidos-e-consistencia
topico: reserva-reconciliacao-e-invariantes-entre-servicos
resumo: Como manter regras de negócio corretas sem transação global, com reserva, cota prévia (escrow), operações tentativas, desculpas, reconciliação, registros imutáveis e fronteiras de consistência.
quando_ler: ao desenhar uma regra de negócio que envolve recurso escasso, limite ou saldo e que atravessa mais de um serviço ou réplica, ou ao decidir quem é dono de um invariante
relacionados: [sistemas-distribuidos-e-consistencia/13-commit-atomico-e-transacoes-distribuidas, sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox, sistemas-distribuidos-e-consistencia/15-saga, sistemas-distribuidos-e-consistencia/17-coordenacao-minima-e-monotonicidade, sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once, sistemas-distribuidos-e-consistencia/23-escolha-de-garantias-e-antipadroes, sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica]
---
# Reserva, reconciliação e proteção de invariantes entre serviços

## Conceitos

**Invariante** é uma regra de negócio que precisa valer sempre ou quase sempre ("o estoque nunca fica negativo", "a soma dos débitos iguala a soma dos créditos", "um assento tem no máximo um comprador"). Sem transação atômica entre serviços (ver [13](./13-commit-atomico-e-transacoes-distribuidas.md)), o invariante só é protegido por uma de três vias: (a) viver inteiro dentro de uma única unidade transacional; (b) ser protegido por um protocolo de negócio que reparte a incerteza (reserva, cota prévia); (c) ser aceito como violável e reparado depois (desculpa e reconciliação). Este tópico cobre as vias (b) e (c) e a decisão de usar (a). Saga em detalhe fica em [15](./15-saga.md).

**Fronteira de consistência (entidade).** Conjunto de dados atualizado atomicamente por uma única unidade transacional (uma partição, um agregado, um serviço dono). Atomicidade existe dentro da fronteira e nunca através dela. Cada dado pertence a exatamente uma fronteira. Quem precisa de um invariante forte entre dois dados deve colocá-los na mesma fronteira. Modelagem tática de agregados está em [../design-de-codigo/](../design-de-codigo/); propriedade de dados entre serviços como decisão arquitetural está em [../arquitetura-e-estilos/](../arquitetura-e-estilos/).

**Operação tentativa.** Pedido a outra parte para assumir um compromisso provisório que preserva o direito de cancelar. Toda operação tentativa termina em confirmação (o direito de cancelar é liberado) ou cancelamento. A parte que aceita a operação tentativa aceita incerteza: entrega a decisão a outro. Essa incerteza passa a viver na semântica de negócio (um estado "pendente"), não em um lock de registro. É workflow de granularidade fina entre entidades.

**Reserva.** Operação tentativa sobre um recurso escasso: separa a quantidade ou o item, associa a um identificador, e define prazo de expiração. Ciclo: `disponível → reservado(id, prazo) → confirmado(id)`, com saída `reservado → disponível` por cancelamento ou expiração. Variante em três fases de mensagem é conhecida como try-confirm-cancel: *try* reserva, *confirm* efetiva, *cancel* libera.

**Cota prévia (escrow, over-provisioning).** Em vez de consultar um dono central a cada decisão, cada réplica ou serviço recebe antes uma fatia do recurso e decide localmente dentro dela. Garante que nunca se promete o que não existe, ao custo de recurso parado em fatias ociosas. O oposto é **over-booking**: cada réplica aloca de forma independente e aceita prometer além do real, pagando com desculpas.

**Escrow transacional (método clássico).** Para campos numéricos quentes com limites (`valor >= mínimo`), cada transação "escrow" uma variação. Um pedido é concedido somente se o limite continuar válido para qualquer combinação de commit e abort das transações pendentes. O sistema mantém o intervalo [pior caso inferior, valor se todos confirmarem, pior caso superior]. Pedidos nunca bloqueiam e não há deadlock. Operações precisam ser comutativas (adição e subtração) e desfeitas pela operação inversa, não por restauração do valor anterior.

**Memórias, palpites e desculpas.** Modelo de Helland: toda computação em sistema fracamente acoplado é memória (o que a réplica viu), palpite (ação tomada com conhecimento parcial, que pode estar errada) e desculpa (correção quando o conhecimento posterior contradiz o palpite). Desculpa é recurso de produto, não falha de engenharia: todo negócio tem desculpas, e elas só podem ser definidas no nível da aplicação.

**Reconciliação.** Processo que compara fontes que deveriam concordar, detecta divergência, classifica e corrige. É corretiva (age depois). Sincronização contínua é preventiva. Reconciliação é o seguro de qualquer desenho que aceite divergência temporária ou que dependa de mensagens com entrega ao-menos-uma-vez.

**Livro-razão (ledger) e registro imutável.** Estrutura de apenas-acréscimo em que cada fato (débito, crédito, reserva, confirmação, ajuste) é uma linha nunca alterada; o saldo é derivado da soma. Correção é novo lançamento (estorno), nunca edição. Serve de base de conferência porque preserva a história que a reconciliação precisa comparar e permite reprocessar quando a lógica muda. Domínios com contabilidade e pagamentos em profundidade estão em [../dominios-especializados/](../dominios-especializados/).

**Integridade versus pontualidade.** Violação de pontualidade (o usuário vê estado desatualizado) é eventual e tolerável. Violação de integridade (dado corrompido, saldo errado, venda dupla permanente) é inconsistência perpétua e catastrófica na maioria dos negócios. Priorize proteger integridade e aceite perder pontualidade (ver [07](./07-consistencia-eventual-na-pratica.md)).

## Regras

1. **DEVE** classificar cada invariante antes de projetar: forte (nunca pode ser violado), limitado (pode ser violado até um limite ou por pouco tempo) ou reparável (violação custa menos que prevenir). Porque: cada classe tem mecanismo e custo distintos, e tratar tudo como forte leva à transação global frágil.
2. **DEVE** designar exatamente um dono (serviço ou partição) para cada invariante forte e fixar a decisão final nesse dono. Porque: dois donos para o mesmo invariante reintroduzem a necessidade de coordenação.
3. **DEVE** preferir desenhar a fronteira de consistência de modo que o invariante forte caiba em uma única unidade transacional. Porque: é a única forma de proteger invariante forte sem protocolo de incerteza. Se dois dados precisam estar sempre coerentes, ou pertencem à mesma fronteira, ou o invariante é afrouxado.
4. **DEVE** tornar toda reserva idempotente por identificador único atribuído na entrada do sistema (chave de idempotência da requisição). Porque: reentrega e retentativa são normais, e sem identificador a mesma intenção reserva duas vezes.
5. **DEVE** dar prazo de expiração a toda reserva e ter um processo duradouro que libera reservas vencidas. Porque: o consumidor pode abandonar o fluxo, e uma reserva sem prazo mantém o recurso preso indefinidamente (e permite que agentes não confiáveis esvaziem estoque sem custo).
6. **DEVE** garantir que confirmação e cancelamento sejam idempotentes e verifiquem o estado atual da reserva (confirmar uma reserva já expirada e liberada falha de forma explícita, ou re-reserva sob novo critério). Porque: a corrida entre confirmação tardia e expiração é a falha mais comum desse padrão.
7. **DEVE** modelar o estado intermediário ("reservado", "pendente") como estado de primeira classe, visível à lógica de negócio e à interface. Porque: a incerteza vive na semântica, e esconder o estado pendente produz leituras e decisões erradas.
8. **DEVE** exigir que toda operação tentativa termine: um temporizador ou varredura garante confirmação ou cancelamento eventual. Porque: tentativa sem término é vazamento de recurso.
9. **DEVE** tratar a diminuição de um recurso com limite inferior por reserva atômica no dono (verificar e decrementar em um único passo), nunca por leia-depois-escreva entre serviços. Porque: duas leituras concorrentes aprovam duas vendas do último item.
10. **DEVE** repartir cota prévia somente por quantidades conhecidas, com regra explícita de devolução e redistribuição de cota ociosa. Porque: sem redistribuição, a cota de uma réplica morta ou inativa torna o recurso inacessível.
11. **DEVE** definir, para cada violação aceita, a desculpa correspondente: quem é notificado, qual compensação (estorno, crédito, remanejamento, cancelamento), quem aprova e qual o limite de tolerância. Porque: aceitar violação sem desculpa definida é só bug.
12. **DEVE** registrar fatos em registro de apenas-acréscimo e derivar saldos a partir dele nas regiões em que reconciliação ou auditoria são exigidas. Porque: reconciliar contra estado mutável sem história impede descobrir como a divergência surgiu.
13. **DEVE** executar reconciliação periódica completa mesmo quando existir verificação incremental por evento. Porque: verificação por evento não vê interações entre múltiplas operações nem deriva acumulada.
14. **DEVE** em toda reconciliação definir a fonte da verdade por campo (quem tem a palavra final) e chaves de junção determinísticas. Porque: sem fonte da verdade a correção é arbitrária, e sem chave estável a comparação gera falso positivo e falso negativo.
15. **DEVE** encaminhar registros sem par a uma tabela de exceções com estado, data de início e dono, e escalar por idade. Porque: descartar não pareados em silêncio é perda de dado, e fila sem dono nunca zera.
16. **DEVE** tornar o processo de reconciliação idempotente e com janela de revisão (look-back) para absorver dados atrasados sem duplicar resultados. Porque: dados chegam depois do fechamento e execuções se repetem.
17. **DEVERIA** classificar cada divergência por tipo (ausente de um lado, estado diferente, valor diferente, duplicado, corrompido) e por causa provável (atraso, perda, bug de mapeamento, ação manual). Porque: a classe determina a correção automática ou manual e revela a causa raiz para corrigir na origem.
18. **DEVERIA** corrigir automaticamente só as classes de divergência sem ambiguidade (por exemplo, reaplicar um evento comprovadamente perdido) e enviar o restante a revisão humana. Porque: correção automática errada em dinheiro ou estoque é pior que divergência visível.
19. **DEVERIA** corrigir por lançamento compensatório e nunca por edição do registro original. Porque: preserva trilha de auditoria e permite refazer a reconciliação.
20. **DEVERIA** escolher entre sobre-provisionamento e sobre-reserva por recurso, conforme o custo de negar uma venda contra o custo de pedir desculpas. Porque: o ponto ótimo muda com o valor e a fungibilidade do recurso.
21. **DEVERIA** tornar o recurso fungível sempre que o negócio permitir (categoria de quarto em vez de quarto 301). Porque: fungibilidade permite repartir em fatias e devolver duplicatas de alocação, e reduz a necessidade de coordenação por item.
22. **EVITAR** reserva sem identificador do titular. Porque: não há como cancelar, expirar ou auditar por dono.
23. **EVITAR** usar lock distribuído como substituto de reserva com expiração para fluxos longos com humano no meio. Porque: o lock prende o recurso durante a espera do consumidor e vaza se o cliente some. Locks e leases estão em [../concorrencia-e-estado/](../concorrencia-e-estado/).
24. **EVITAR** reconciliação como única proteção de invariante forte. Porque: ela detecta depois do dano, e dano financeiro ou de segurança irreversível exige prevenção.
25. **EVITAR** corrigir divergência alterando as duas fontes sem decidir qual é a verdade. Porque: a correção em ambos os lados produz um terceiro estado que nenhuma das fontes jamais teve.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Invariante forte entre poucos dados que mudam juntos | Mesma fronteira transacional (um dono, uma transação local) | Afrouxar o invariante ou usar reserva |
| Recurso escasso, não pode ser vendido duas vezes, múltiplos serviços envolvidos | Dono único do recurso aplica reserva atômica; consumidores usam try-confirm-cancel com expiração | Se for fungível e tolerar erro, over-booking com desculpa |
| Fluxo longo ou com humano no meio (carrinho, checkout, aprovação) | Reserva com prazo e liberação por expiração | Compensar depois (saga) se o recurso não precisa ser segurado |
| Reserva exigiria bloqueio de recurso de alto valor por tempo longo | Reserva curta com prazo menor e confirmação rápida | Cota prévia ou fila de espera |
| Muitos decisores concorrentes sobre um contador com limite (saldo, estoque agregado) | Escrow: cota prévia por decisor, ou escrow transacional no dono, com operações comutativas | Dono único serializando |
| Decisões precisam ser locais por latência ou disponibilidade (réplicas, regiões, offline) | Cota prévia por réplica com redistribuição | Sobre-reserva com desculpa, se o negócio aceitar |
| Passo posterior falha de forma definitiva depois de passos anteriores já efetivados | Compensar (estorno, cancelamento, crédito ao cliente) ou fazer retentativa se a falha é transitória | Anular com baixo valor (write-off) se compensar custa mais que o prejuízo |
| Violar o invariante custa menos (dinheiro, reputação) que impedi-lo, e a violação é rara | Aceitar, projetar desculpa e monitorar taxa | Prevenir por reserva ou mesma fronteira |
| Violação é irreversível, ilegal ou afeta segurança | Prevenir (mesma fronteira, reserva, coordenação forte) | Nunca aceitar e reparar |
| Duas fontes devem concordar e há risco de perda ou atraso de mensagens | Reconciliação periódica completa mais verificação incremental | Somente incremental se o volume é pequeno e há ledger |
| Divergência detectada, uma fonte é inequivocamente dona | Corrigir a outra a partir do dono por lançamento compensatório | Se dono incerto, escalar para revisão humana |
| Divergência de baixo valor e custo de investigar excede o valor | Baixa automática com limite e registro | Investigar |
| Quantidade de exceções cresce sem parar | Corrigir causa raiz (mapeamento, evento perdido) e tornar a classe automática | Aumentar equipe só como medida temporária |

Escolha de política por tipo de operação dentro da mesma aplicação é normal: operações de baixo valor decidem localmente, operações acima de um limiar fazem verificação síncrona. A decisão é de negócio, tomada por valor, e deve ser registrada como regra explícita.

> Nota (posição minoritária): parte da literatura de sagas trata reserva como uma das contramedidas à falta de isolamento (bloqueio semântico, atualizações comutativas, visão pessimista, releitura de valor) e não como padrão à parte. A posição dominante em Helland e nas fontes de arquitetura de serviços é compatível: reserva é bloqueio semântico com expiração. Este tópico a trata separada porque o prazo de expiração e o dono do recurso são o ponto de decisão.

> Nota (posição minoritária): defensores de consistência forte por padrão (transação distribuída ou consenso por recurso) argumentam que desculpas empurram complexidade para o produto e para o suporte. A posição dominante em escala é a oposta, porque transação global reduz disponibilidade. Quando a quantidade de itens é pequena e o valor é alto (um único item raro), coordenação forte é a escolha certa.

## Checklist

**Ao planejar**

- [ ] Listei os invariantes do domínio e classifiquei cada um (forte, limitado, reparável).
- [ ] Cada invariante forte tem um único dono e cabe em uma única fronteira transacional; caso contrário, justifiquei o protocolo de incerteza.
- [ ] Recursos escassos têm máquina de estados explícita (disponível, reservado, confirmado) com transições, prazo e processo de expiração.
- [ ] Toda requisição que muda estado carrega identificador único atribuído na entrada, e o receptor é idempotente.
- [ ] Defini o comportamento da corrida entre confirmação tardia e expiração.
- [ ] Para cada violação aceita defini desculpa, responsável, compensação e limite de taxa tolerada.
- [ ] Decidi entre cota prévia e sobre-reserva por recurso, com o custo de cada erro quantificado.
- [ ] Defini fonte da verdade por campo e chaves de junção determinísticas para cada par de fontes.
- [ ] Defini cadência da reconciliação (incremental e completa), janela de revisão e SLA da fila de exceções.
- [ ] Decidi quais fatos viram lançamentos imutáveis e como o estorno é registrado.

**Ao revisar**

- [ ] Nenhum caminho decide sobre recurso escasso lendo em um serviço e escrevendo em outro sem reserva atômica no dono.
- [ ] Nenhuma reserva é criada sem prazo, titular e identificador; existe teste que expira e confirma em corrida.
- [ ] Confirmar e cancelar duas vezes produz o mesmo resultado.
- [ ] Existe varredura de reservas vencidas e métrica de reservas vencidas, abandonadas e confirmadas tarde.
- [ ] Reconciliação não descarta não pareados; todos viram exceção com dono, idade e escalonamento.
- [ ] Correções são lançamentos compensatórios, nunca edição de histórico; a execução repetida da reconciliação não duplica correções.
- [ ] Taxa de desculpas é medida e tem alerta; existe limite que dispara revisão de desenho.
- [ ] Violação irreversível (financeira definitiva, segurança, legal) não depende de reparo posterior.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Serviço de pedidos consulta estoque e depois grava o pedido, e duas vendas do último item ocorrem | Reserva atômica no dono do estoque (verificar e decrementar em um passo) antes de confirmar o pedido |
| Reservas sem prazo; estoque "fantasma" cresce com carrinhos abandonados | Prazo de expiração e varredura duradoura que libera |
| Confirmação chega após a expiração e vende o item a dois compradores | Confirmar verifica estado atual; se expirou, falhar explicitamente ou re-reservar sob critério |
| Retentativa cria segunda reserva ou segundo débito | Identificador único de requisição e deduplicação no receptor |
| Dois serviços "donos" do mesmo saldo com sincronização por evento | Um dono; o outro mantém cópia derivada, não decide |
| Exige transação global para um invariante que poderia caber em um agregado | Redesenhar a fronteira, juntando os dados no mesmo dono |
| Reconciliação ad hoc, em planilha, quando alguém suspeita | Processo agendado, idempotente, com exceções persistidas e métricas de idade |
| Reconciliação que "corrige" sobrescrevendo ambos os lados | Definir fonte da verdade; corrigir o outro lado por lançamento compensatório |
| Divergências descartadas porque "são poucas" | Fila de exceções com dono e escalonamento; medir taxa |
| Desculpa improvisada por quem atende o cliente a cada ocorrência | Desculpa projetada (compensação padrão, notificação, limite) e revisão humana só para o resto |
| Aceitar over-booking de recurso único e de alto valor | Coordenação forte para esse recurso; over-booking só para fungíveis ou de baixo valor |
| Cota prévia fixa, sem redistribuição; réplica inativa segura o estoque | Devolução e redistribuição com prazo; cota com concessão limitada |
| Saldo armazenado como valor mutável com edições manuais | Livro-razão de apenas-acréscimo; saldo derivado; ajuste como novo lançamento |
| Leituras da interface ignoram estado "pendente" e mostram o recurso como disponível ou vendido | Expor o estado intermediário à interface e às regras de decisão |
| Verificação só por evento, sem varredura completa | Acrescentar reconciliação completa periódica para deriva e interações entre operações |

## Exemplo agnóstico

Reserva com expiração, dono único do recurso, confirmação idempotente e varredura.

```
-- esquema do dono do recurso (uma fronteira transacional)
tabela item_estoque(item_id PK, total, reservado, confirmado)
        invariante: reservado + confirmado <= total
tabela reserva(reserva_id PK, item_id, titular_id, quantidade,
               estado IN ('reservada','confirmada','cancelada','expirada'),
               expira_em, criada_em)
tabela lancamento(id PK, reserva_id, tipo, quantidade, em)   -- apenas acréscimo

função reservar(reserva_id, item_id, titular_id, qtd, ttl):
  transação local:
    se existe reserva(reserva_id): retorne a existente        -- idempotência
    afetadas = UPDATE item_estoque
                 SET reservado = reservado + qtd
                 WHERE item_id = :item_id
                   AND reservado + confirmado + qtd <= total  -- verificar e decrementar em um passo
    se afetadas == 0: retorne NEGADO
    INSERT reserva(..., estado='reservada', expira_em=agora()+ttl)
    INSERT lancamento(reserva_id, 'reservar', qtd)
  retorne OK

função confirmar(reserva_id):
  transação local:
    r = SELECT reserva WHERE reserva_id FOR UPDATE
    se r.estado == 'confirmada': retorne OK                   -- idempotente
    se r.estado != 'reservada' ou r.expira_em < agora():
        retorne FALHA_RESERVA_EXPIRADA                         -- chamador decide re-reservar ou pedir desculpa
    UPDATE item_estoque SET reservado = reservado - r.qtd, confirmado = confirmado + r.qtd
    UPDATE reserva SET estado='confirmada'
    INSERT lancamento(reserva_id, 'confirmar', r.qtd)

função cancelar(reserva_id):                                   -- análoga; só libera se 'reservada'

tarefa periódica varrer_expiradas():
  para cada reserva com estado='reservada' e expira_em < agora():
    transação local: liberar reservado, estado='expirada', lançar 'expirar'
```

Orquestração do consumidor (try-confirm-cancel) com desculpa quando a promessa não pode ser cumprida:

```
função comprar(pedido_id, itens, pagamento):              -- estado do pedido persistido entre os passos (ver 15)
  para cada item: r = dono_estoque.reservar(chave(pedido_id, item), ..., ttl=10min)
                  se NEGADO: cancelar todas as reservas; retorne SEM_ESTOQUE
  resultado = cobranca.cobrar(chave_idempotente = pedido_id, valor)
  se resultado == FALHA_DEFINITIVA: cancelar reservas; retorne PAGAMENTO_RECUSADO
  se resultado == INCERTO:
     agendar consultar_pagamento(pedido_id); renovar reservas (com limite)
     retorne PENDENTE                                     -- nada é confirmado sem saber do pagamento
  retorne concluir(pedido_id)

tarefa consultar_pagamento(pedido_id):                    -- repete com recuo até resultado definitivo
  PAGO: concluir(pedido_id)      FALHA_DEFINITIVA: cancelar reservas; pedido = PAGAMENTO_RECUSADO
  ainda INCERTO: renovar reservas até o limite; depois dele, deixar expirar e seguir consultando

função concluir(pedido_id):                               -- idempotente; só roda com pagamento confirmado
  para cada reserva r: confirmar(r)
     se FALHA_RESERVA_EXPIRADA: reservar com chave nova (pedido_id, item, tentativa 2) e confirmar
        -- a chave antiga devolveria a reserva expirada
        se negado: estornar a parte do item (lançamento compensatório, chave por item) + notificar cliente + crédito  -- desculpa projetada
  retorne CONCLUIDO
```

Reconciliação entre o dono do estoque, o serviço de pedidos e a cobrança:

```
tarefa reconciliar(janela_inicio, janela_fim):          -- idempotente por (janela, chave)
  a = pedidos_confirmados na janela      (fonte: serviço de pedidos)
  b = confirmacoes de estoque na janela  (fonte da verdade do estoque: dono do estoque)
  c = cobrancas liquidadas na janela     (fonte da verdade do dinheiro: cobrança)
  junte por pedido_id (chave determinística)
  para cada linha:
    classe = classificar(presença em a,b,c, valores, estados)
       -- ausente_no_estoque | ausente_na_cobranca | valor_diferente | duplicado | ok
    se classe != ok: upsert excecao(pedido_id, classe, aberta_em preservada, dono)
    se classe tem correção automática segura: aplicar lançamento compensatório e registrar
  escalar exceções com idade > limite
  publicar métricas: taxa por classe, idade, tempo de resolução
```

## Referências

**Livros**

- Chris Richardson, *Microservices Patterns*, cap. 4 (sagas e contramedidas à falta de isolamento: bloqueio semântico, atualizações comutativas, visão pessimista, releitura de valor, arquivo de versões, por valor) — https://juliachencoding.blogspot.com/2022/03/book-reading-rush-to-read-chris.html (anotações de leitura do capítulo; lista as contramedidas e as define) e https://microservices.io/patterns/data/saga.html (página oficial do padrão: saga sem isolamento, remete ao cap. 4.3) — embasa: reserva como bloqueio semântico, ausência de isolamento e contramedidas.
- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 12 (integridade versus pontualidade, transações compensatórias, sistemas que evitam coordenação) (não aberto: citado por conhecimento consolidado). A regra de priorizar integridade sobre pontualidade e de tratar desculpa como compensação aparece confirmada pelas notas de leitura abertas em https://blog.acolyer.org/?p=1124 — embasa: integridade versus pontualidade e desculpas.
- Vaughn Vernon, *Implementing Domain-Driven Design*, cap. de agregados (invariantes verdadeiros dentro da fronteira de consistência, uma transação por agregado) (não aberto: citado por conhecimento consolidado); confirmado por Helland, *Life beyond Distributed Transactions* (entidade como escopo de serializabilidade). — embasa: invariante forte dentro de uma única unidade transacional.
- Ford, Richards, Sadalage, Dehghani, *Software Architecture: The Hard Parts*, capítulos de transações distribuídas e sagas (não aberto: citado por conhecimento consolidado); apenas apoio ao trade-off entre consistência forte e eventual por fluxo de negócio, confirmado por Helland e Hohpe.

**Artigos/papers**

- Pat Helland, *Life beyond Distributed Transactions: an Apostate's Opinion* (CIDR 2007) — https://www.ics.uci.edu/~cs223/papers/cidr07p15.pdf — embasa: entidade como escopo de atomicidade, atividades por parceiro, mensagens ao-menos-uma-vez com idempotência, operações tentativas, confirmação e cancelamento, incerteza gerida pelo negócio, reserva de inventário e analogia do escrow imobiliário. (Texto lido a partir do PDF.)
- Pat Helland e David Campbell, *Building on Quicksand* (CIDR 2009) — https://arxiv.org/pdf/0909.1788 — embasa: memórias, palpites e desculpas; sobre-provisionamento versus sobre-reserva; padrão de reserva de assento com três estados e expiração; fungibilidade; unificadores de requisição; comutatividade e escrow; apetite a risco; envio de violação a humano e depois a software. (Texto lido a partir do PDF.)
- Patrick O'Neil, *The Escrow Transactional Method* (ACM TODS, 1986) — https://mwhittaker.github.io/papers/html/o1986escrow.html (resumo detalhado do artigo) e https://www.cs.umb.edu/~poneil/EscrowTM.pdf (artigo, PDF digitalizado; texto não legível por extração) — embasa: concessão de escrow contra limites, pior caso, intervalo de valores, ausência de bloqueio e de deadlock.
- Zhijun Qiu, *Data Engineering Patterns for Cross-System Reconciliation in Regulated Enterprises* — https://arxiv.org/pdf/2604.15108 — embasa: junção por chave determinística, fila de exceções com idade e escalonamento, camada bruta imutável e reprocessável, idempotência e janela de revisão para dados atrasados, não descartar não pareados.

**Blogs**

- Gregor Hohpe, *Starbucks Does Not Use Two-Phase Commit* — http://www.enterpriseintegrationpatterns.com/ramblings/18_starbucks.html — embasa: processamento assíncrono com identificador de correlação, e as três respostas a falhas (baixa/write-off, retentativa, ação compensatória), com retentativa segura quando o receptor é idempotente.
- Adrian Colyer (*the morning paper*), resumo "data crisis" — https://blog.acolyer.org/?p=1124 — embasa: violação de integridade é inevitável e deve ser projetada, desculpa depende de detecção automática, o trade-off é desempenho contra taxa de desculpas.
- AppDirect Engineering, *Microservices guide: detecting data mismatches* — https://www.appdirect.com/blog/microservices-guide-detecting-data-mismatches — embasa: detecção incremental por evento mais reconciliação completa agendada, fonte da verdade externa, classificação por tipo de divergência, publicação de discrepâncias para análise de causa raiz.

**Sites/guias de referência**

- microservices.io, padrão *Saga* — https://microservices.io/patterns/data/saga.html — embasa: saga sem isolamento, necessidade de contramedidas, atomicidade entre atualização e publicação (ver [14](./14-escrita-dupla-e-outbox.md)).

Divergência registrada: a página do padrão no site citado não detalha as contramedidas nem trata reserva como padrão; o detalhamento vem do capítulo do livro, aberto apenas por anotações de leitura. O texto integral de Kleppmann, Vernon e Ford et al. não foi aberto.
