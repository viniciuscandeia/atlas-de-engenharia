---
assunto: sistemas-distribuidos-e-consistencia
topico: escolha-de-garantias-e-antipadroes
resumo: Roteiro para levantar invariantes por operação, mapear cada uma ao mecanismo de consistência mais barato que a satisfaz, documentar a garantia no contrato e reconhecer antipadrões recorrentes.
quando_ler: ao desenhar ou revisar qualquer operação que altera estado em mais de um nó, serviço, réplica ou dispositivo; ao decidir entre transação, saga, quórum, consenso ou consistência eventual; ao auditar um desenho que "parece funcionar" em teste.
relacionados: [sistemas-distribuidos-e-consistencia/01-modelos-de-sistema-e-limites-teoricos, sistemas-distribuidos-e-consistencia/02-relogios-fisicos-e-incerteza-de-tempo, sistemas-distribuidos-e-consistencia/05-cap-e-pacelc, sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia, sistemas-distribuidos-e-consistencia/08-garantias-de-sessao, sistemas-distribuidos-e-consistencia/09-quoruns, sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider, sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada, sistemas-distribuidos-e-consistencia/13-commit-atomico-e-transacoes-distribuidas, sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox, sistemas-distribuidos-e-consistencia/15-saga, sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos, sistemas-distribuidos-e-consistencia/17-coordenacao-minima-e-monotonicidade, sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once, sistemas-distribuidos-e-consistencia/19-crdts]
---
# Escolha de garantias de consistência e antipadrões

## Conceitos

**Invariante** é uma condição sobre o estado que o negócio exige que seja sempre verdadeira ("saldo não negativo", "um assento tem no máximo um dono", "todo item de pedido referencia um pedido existente"). Consistência, no sentido útil para o desenho, é a preservação de invariantes sob concorrência, falhas e replicação, e não uma propriedade abstrata do armazenamento. Consequência: a pergunta de projeto nunca é "o sistema deve ser fortemente consistente?", e sim "qual invariante esta operação pode violar, e qual o menor mecanismo que impede a violação?".

**Garantia** é o que o sistema promete a quem o consome: o conjunto de valores que uma leitura pode devolver, a ordem em que escritas se tornam visíveis, o que acontece em duplicata, o que acontece em falha parcial. **Mecanismo** é o que implementa a garantia: transação local, leitura de sessão, quórum, consenso, saga, reserva, tipo convergente. A tarefa desta síntese é ligar invariante, garantia exigida e mecanismo, escolhendo o mais barato em coordenação, latência e disponibilidade.

**Coordenação** é a comunicação bloqueante entre operações concorrentes para decidir quem vence ou em que ordem. Ela custa latência (viagens de ida e volta), disponibilidade (sem maioria alcançável, a operação para) e vazão (serialização). Só se paga coordenação onde a invariante exige.

**Invariant confluence (I-confluência)**: um conjunto de operações pode executar sem coordenação e ainda preservar uma invariante se, e somente se, o merge de quaisquer dois estados localmente válidos e divergentes também for válido. É condição necessária e suficiente. Resultados práticos do mesmo trabalho:

- Unicidade de valor escolhido pelo cliente: **não** é I-confluente na inserção (dois nós aceitam o mesmo valor). Unicidade de valor **gerado** pelo sistema a partir de um espaço particionado por réplica: é I-confluente.
- Restrição de chave estrangeira na inserção: I-confluente, desde que o pai seja visível antes do filho (entrega causal). Na remoção do pai: não.
- Limite inferior com decremento (saldo ≥ 0 e saque): não I-confluente. Limite inferior com incremento (depósito): I-confluente. O oposto vale para limite superior.
- Contadores monotônicos sem limite, conjuntos que só crescem, agregados derivados mantidos por merge: I-confluentes.
- Leituras e remoções não violam unicidade.

**Integridade versus pontualidade.** Violação de pontualidade (o dado ainda não chegou) é consistência eventual: transitória, some com espera. Violação de integridade (dado corrompido, perdido, contraditório) é permanente e exige reparo ativo. Para a maioria dos sistemas integridade vale muito mais que pontualidade; por isso, em geral se relaxa pontualidade para preservar integridade, quase nunca o contrário.

**Escopo de atomicidade.** Em sistemas particionados, a unidade que admite transação serializável barata é a **entidade** (um agregado identificado por chave, residente em um nó por vez). Entre entidades só há mensagens com entrega ao-menos-uma-vez, e acordo entre entidades se faz com operações provisórias (reservas) e atividades por parceiro, não com atomicidade. Esse é o fundamento de saga, reserva e outbox ([14](./14-escrita-dupla-e-outbox.md), [15](./15-saga.md), [16](./16-reserva-reconciliacao-e-invariantes-entre-servicos.md)).

**Escada de mecanismos** (do mais barato ao mais caro; escolha o primeiro degrau que satisfaz a invariante):

| Degrau | Mecanismo | Garante | Custo principal |
|---|---|---|---|
| 0 | Dado imutável ou monotônico (só acrescenta, merge comutativo) | Convergência sem coordenação | Modelagem; nem toda invariante cabe |
| 1 | Tipo convergente (contador, conjunto, registrador com política explícita) | Convergência de réplicas ([19](./19-crdts.md)) | Semântica de merge visível ao negócio |
| 2 | Consistência eventual com leituras de sessão (ler as próprias escritas, leituras monotônicas, prefixo consistente) | Experiência coerente por cliente ([08](./08-garantias-de-sessao.md)) | Afinidade de sessão ou rastreio de versão |
| 3 | Transação local em uma entidade (um nó, um líder) | Atomicidade e isolamento no escopo da entidade | Modelar agregados de modo que a invariante caiba nele |
| 4 | Operação condicional / compare-and-set sobre uma chave | Exclusão de escrita concorrente por chave | Contenção em chaves quentes |
| 5 | Reserva provisória + confirmação/cancelamento (invariante entre entidades) | Invariante preservada sem atomicidade global ([16](./16-reserva-reconciliacao-e-invariantes-entre-servicos.md)) | Estados intermediários visíveis, expiração |
| 6 | Saga com compensação | Resultado final de negócio entre serviços ([15](./15-saga.md)) | Sem isolamento, compensações a projetar |
| 7 | Quórum de leitura e escrita | Leitura/escrita recente sob falha de minoria ([09](./09-quoruns.md)) | Latência do mais lento do quórum; **não** é linearizável por si |
| 8 | Consenso / réplica de máquina de estados | Ordem total, linearizabilidade, unicidade ([12](./12-consenso-e-maquina-de-estados-replicada.md)) | Indisponível sem maioria; latência multi-região |
| 9 | Commit atômico entre participantes (2PC) | Tudo-ou-nada entre recursos ([13](./13-commit-atomico-e-transacoes-distribuidas.md)) | Bloqueio sob falha do coordenador; acoplamento |

Observação: os degraus não formam hierarquia estrita de força. Quórum (7) não é "mais forte" que reserva (5) para uma invariante de estoque; é outra ferramenta. A escada ordena por custo típico, e a escolha parte da invariante.

**Fronteiras deste tópico.** A escolha de estilo arquitetural está em [../arquitetura-e-estilos/](../arquitetura-e-estilos/); a escolha de modelo e produto de banco em [../banco-de-dados/19-escolha-do-modelo-de-dados.md](../banco-de-dados/19-escolha-do-modelo-de-dados.md); a prática de registrar decisões em [../decisoes-e-documentacao/](../decisoes-e-documentacao/); antipadrões de escalabilidade em [../escalabilidade-e-performance/](../escalabilidade-e-performance/) e de resiliência em [../resiliencia-e-tolerancia-a-falhas/](../resiliencia-e-tolerancia-a-falhas/). Este tópico trata só de antipadrões de **consistência**.

## Regras

1. **DEVE** levantar as invariantes de negócio por operação antes de escolher qualquer mecanismo, escrevendo cada uma como predicado sobre estado (ex.: `soma(reservas(item)) <= estoque(item)`). Porque: sem predicado explícito não há como decidir se coordenação é necessária nem como testar a garantia.
2. **DEVE** classificar cada invariante em: (a) identidade/unicidade, (b) limite numérico, (c) integridade referencial, (d) agregado/derivada, (e) ordem ou exclusividade temporal, (f) regra entre serviços. Porque: a classe determina o mecanismo (ver tabela de decisão) e a classe (b) com decremento e (a) com valor escolhido pelo cliente são as que realmente exigem coordenação.
3. **DEVE** distinguir, para cada invariante, violação de integridade (irreparável sem intervenção) de violação de pontualidade (transitória), e atribuir tolerância a cada uma. Porque: a maior parte do ganho de custo vem de aceitar atraso sem aceitar corrupção.
4. **DEVE** escolher o primeiro degrau da escada que satisfaz a invariante, e registrar por que degraus anteriores não bastam. Porque: cada degrau acima acrescenta latência, indisponibilidade parcial ou complexidade operacional permanentes.
5. **DEVE** modelar agregados de modo que as invariantes mais fortes caibam dentro de uma única entidade transacional. Porque: transação local é o mecanismo mais barato e mais bem entendido; mover a fronteira de agregado é mais barato que construir coordenação entre agregados.
6. **DEVE** tratar toda invariante que atravessa entidades ou serviços como processo de negócio com estados intermediários (pendente, reservado, confirmado, cancelado, expirado), e não como transação atômica. Porque: não há atomicidade entre entidades; estados intermediários explícitos são a forma honesta de representá-lo.
7. **DEVE** gerar identificadores únicos sem coordenação (espaço particionado por réplica/nó, ou identificadores aleatórios de largura suficiente, ou ordenáveis por tempo com componente de nó) quando a unicidade exigida for "algum identificador único" e não "este identificador específico". Porque: é a forma I-confluente de unicidade; unicidade de valor escolhido pelo cliente exige consenso ou um único autor.
8. **DEVE** tornar idempotente toda operação que pode ser reenviada, usando chave de operação fornecida pelo originador e persistida atomicamente com o efeito. Porque: entrega ao-menos-uma-vez é o padrão realista; "exatamente-uma-vez" é efeito de entrega repetida mais processamento idempotente ([18](./18-ilusao-do-exactly-once.md)).
9. **DEVE** documentar em cada contrato de serviço a garantia de consistência oferecida (ver seção de contrato abaixo): modelo de leitura, ordem de visibilidade, comportamento em duplicata, janela de inconsistência, o que o consumidor pode e não pode assumir. Porque: consumidores assumem a garantia mais forte que lhes convém; o que não está escrito vira dependência implícita.
10. **DEVE** definir, para toda escrita concorrente sobre o mesmo dado, uma política de conflito explícita (rejeitar, serializar, merge semântico), e testá-la. Porque: a política padrão de muitos armazenamentos (última escrita vence) perde atualizações silenciosamente ([10](./10-conflitos-em-replicacao-multi-lider-e-sem-lider.md)).
11. **DEVE** usar controle de concorrência no armazenamento (restrição de unicidade, chave estrangeira, versão otimista, condição na escrita) para invariantes que o próprio armazenamento consegue impor, em vez de checar na aplicação antes de escrever. Porque: validação na aplicação seguida de escrita é verificar-depois-agir; sob concorrência, a verificação fica obsoleta antes da escrita.
12. **DEVE** isolar o efeito colateral externo (e-mail, pagamento, publicação) atrás de operação idempotente disparada a partir de estado durável (outbox), nunca no meio de uma transação nem logo após um commit sem registro. Porque: falha entre o commit e o efeito perde ou duplica o efeito ([14](./14-escrita-dupla-e-outbox.md)).
13. **DEVERIA** preferir isolamento por snapshot com detecção de conflito de escrita como ponto de partida para transações locais, e identificar explicitamente invariantes sujeitas a write skew (lê um conjunto, escreve outro) para elevar só essas a serializável ou a bloqueio explícito. Porque: serializável para tudo custa concorrência; snapshot isolation para tudo deixa invariantes sobre dados lidos mas não escritos desprotegidas.
14. **DEVERIA** oferecer garantias de sessão (ler as próprias escritas, monotonia) no lugar de leitura fortemente consistente quando o requisito é "o usuário não vê o sistema andar para trás". Porque: o autor da escrita é quem precisa vê-la imediatamente, e isso se obtém sem coordenação global ([08](./08-garantias-de-sessao.md)).
15. **DEVERIA** projetar compensação e reconciliação como funcionalidades de primeira classe (com dono, métrica e rotina), e prever um custo de "desculpas" (cancelamento, estorno, aviso ao cliente) quando a invariante é de negócio tolerante a pequena violação. Porque: sob coordenação mínima, violações ocasionais acontecem; sistema que não prevê o reparo transforma-as em incidente.
16. **DEVERIA** verificar continuamente os dados derivados contra a fonte de verdade e as invariantes contra o estado real (auditoria periódica, contagens cruzadas). Porque: bugs e falhas de hardware corrompem silenciosamente; confiar sem verificar deixa a detecção para o cliente.
17. **DEVERIA** reavaliar o degrau escolhido quando mudar escala, topologia (mais regiões, mais réplicas), taxa de contenção ou o próprio negócio. Porque: a garantia suficiente a 1 região e baixa contenção pode deixar de ser a mais barata, ou deixar de ser suficiente.
18. **EVITAR** usar relógio físico de parede para ordenar escritas ou decidir vencedor de conflito sem limite de incerteza explícito. Porque: relógios divergem e retrocedem; o que parece ordem é ruído ([02](./02-relogios-fisicos-e-incerteza-de-tempo.md), [03](./03-relogios-logicos-e-causalidade.md)).
19. **EVITAR** exigir consistência forte (linearizabilidade, serializável, consenso) para operação sem invariante que a justifique (contadores de exibição, preferências, feeds, métricas, caches). Porque: paga-se latência e perda de disponibilidade por nada.
20. **EVITAR** prometer, no contrato ou na documentação, garantia que o mecanismo não oferece (ex.: tratar quórum simples como linearizável, ou fila como exatamente-uma-vez). Porque: a violação aparece só sob falha, longe do autor da promessa.
21. **EVITAR** rotular o sistema inteiro ("é consistente", "é eventual", "é CP", "é AP"). Porque: a mesma base oferece garantias diferentes por operação e por configuração; o rótulo esconde o que se precisa saber ([05](./05-cap-e-pacelc.md)).

## Decisões

### Do requisito ao mecanismo

| Se a invariante é | E | Faça | Senão |
|---|---|---|---|
| Nenhuma (dado informativo, tolera atraso e perda de ordem) | — | Consistência eventual, leitura de réplica, cache; degrau 0 a 2 | Vá à linha seguinte |
| Convergência de valor sem limite (contador de curtidas, conjunto de etiquetas, carrinho que só acumula) | Merge é comutativo e idempotente | Tipo convergente ([19](./19-crdts.md)) | Escolha a política de conflito explícita ([10](./10-conflitos-em-replicacao-multi-lider-e-sem-lider.md)) |
| "O usuário vê o que acabou de escrever" | Só o autor precisa | Garantia de sessão (ler as próprias escritas) | Leitura no líder para esse caminho |
| Unicidade de identificador gerado pelo sistema | Há espaço particionável ou largura suficiente | Geração local sem coordenação | Faixas reservadas por nó ou serviço central de alocação |
| Unicidade de valor escolhido pelo cliente (login, nome de domínio, número de documento) | Todas as escritas passam por uma partição dona da chave | Restrição de unicidade na partição dona (degrau 3/4) | Consenso sobre a chave (degrau 8); aceitar conflito e reconciliar só se for tolerável |
| Limite numérico com decremento (saldo, estoque, cota) | Todos os decrementos do item caem em uma entidade | Transação local ou compare-and-set sobre o item | Reserva por fatia (cada réplica ou região recebe uma cota local) ou consenso |
| Integridade referencial | Pai e filho na mesma entidade | Restrição do armazenamento | Entre serviços: referência por identificador + verificação assíncrona + tratamento de órfão (reconciliação) |
| Agregado derivado (total, contagem, índice secundário) | Tolera atraso | Derivar assincronamente do log de eventos, com reconstrução possível | Atualizar na mesma transação se couber na entidade |
| Regra que atravessa serviços (pedido + pagamento + estoque) | Cada serviço tem transação local | Saga + outbox + idempotência ([15](./15-saga.md), [14](./14-escrita-dupla-e-outbox.md)) | Reserva provisória quando a invariante é de recurso escasso ([16](./16-reserva-reconciliacao-e-invariantes-entre-servicos.md)) |
| Exclusividade temporal (apenas um líder, apenas um processador de um recurso) | Falha de processo é tolerável | Concessão por tempo (lease) com token de fencing monotônico verificado pelo recurso | Consenso para eleição ([12](./12-consenso-e-maquina-de-estados-replicada.md)) |
| Ordem total entre operações (livro-razão, sequência de comandos) | Há um único escritor logico por entidade | Log por entidade/partição com ordem do líder | Log replicado por consenso |
| Atomicidade entre recursos que você controla e que suportam commit em duas fases | Número pequeno de participantes, mesma organização, falha rara, bloqueio tolerável | Commit atômico ([13](./13-commit-atomico-e-transacoes-distribuidas.md)) | Saga |
| Leitura precisa estar "no máximo X segundos atrasada" | X é mensurável | Garantia de atraso limitado, com réplica seguidora | Leitura no líder |

### Por classe de invariante

| Classe | Exige coordenação? | Mecanismo mais barato típico |
|---|---|---|
| Unicidade, valor gerado | Não | Espaço de identificadores particionado |
| Unicidade, valor escolhido | Sim (um dono ou consenso) | Partição dona da chave com restrição |
| Limite numérico, operação que aproxima o limite | Sim | Entidade única, compare-and-set ou reserva por fatia |
| Limite numérico, operação que se afasta do limite | Não | Contador convergente |
| Referencial, inserir filho | Não (com entrega causal) | Visibilidade do pai antes do filho |
| Referencial, remover pai | Sim | Remoção lógica + verificação, ou transação na mesma entidade |
| Derivada (soma, contagem) | Não | Merge ou recomputação assíncrona |
| Ordem/exclusividade | Sim | Líder com concessão e fencing, ou consenso |
| Entre serviços | Depende da regra | Saga, reserva, reconciliação |

### Quando fortalecer ou enfraquecer ao longo do crescimento

| Sinal | Mudança |
|---|---|
| Invariante de limite passa a ser violada por réplicas ou regiões em paralelo | Subir de "leitura + escrita" para compare-and-set ou reserva por fatia |
| Contenção em uma chave quente em transação local | Dividir a chave (fatias, contadores particionados) em vez de subir para consenso |
| Latência de operação multi-região domina o orçamento | Reclassificar a invariante: aceitar violação + reparo, ou mover o dono da chave para perto do uso |
| Duas equipes passam a modificar o mesmo agregado | Separar o agregado e trocar transação local por saga ou reserva |
| Serviço antes único é dividido em dois | Toda transação local que passa a atravessar a nova fronteira vira saga; revise as invariantes antes de dividir |
| Volume de compensações cresce | Revisar a ordem dos passos (operação irreversível por último), ou reintroduzir reserva |
| Dados derivados divergem do original com frequência | Adicionar verificação contínua e reconstrução a partir do log |

> Nota (posição minoritária): parte da literatura (e dos engenheiros de plataformas de banco distribuído) defende oferecer serializabilidade como padrão e deixar o custo de coordenação para o motor, argumentando que o desenvolvedor erra mais ao analisar invariantes do que o motor ao coordenar demais. A posição dominante em desenho de sistemas particionados é a contrária: a coordenação é o recurso caro e a análise por invariante é o caminho para evitá-la. As duas coincidem em um ponto: dentro de uma única entidade, transação local forte é barata e deve ser usada.

> Nota (posição minoritária): alguns autores defendem que a compensação "à prova de falhas" (desfazer perfeito) é ilusória e que é melhor desenhar o negócio em torno de "pedido de desculpas" (cancelamento com custo conhecido). A posição dominante em saga aceita ambas, mas exige que a compensação seja semântica e idempotente, não um rollback físico.

## Processo de levantamento de invariantes

Executar por operação (comando) do sistema, na fase de desenho e antes de escolher infraestrutura:

1. **Listar operações que mudam estado.** Cada comando que cria, altera ou remove.
2. **Listar o que a operação lê para decidir.** Todo valor lido que condiciona a escrita é parte do conjunto de leitura; invariantes sobre ele são sujeitas a write skew e leitura obsoleta.
3. **Escrever as invariantes como predicados.** "Para todo item, reservado + vendido <= estoque". "Nunca dois pagamentos confirmados para o mesmo pedido". "Todo pagamento referencia um pedido".
4. **Classificar** (unicidade, limite, referencial, derivada, ordem, entre serviços).
5. **Perguntar o custo da violação**: financeiro, jurídico, de reputação, de segurança; reversível (estorno, pedido de desculpas) ou irreversível (e-mail enviado, mercadoria despachada, dado apagado).
6. **Perguntar a tolerância temporal**: quanto tempo o estado pode ficar inconsistente? Segundos (cache), minutos (derivados), nunca (saldo).
7. **Perguntar quem escreve**: um único escritor por chave (simplifica tudo), vários escritores concorrentes, escritores offline ou em regiões diferentes.
8. **Aplicar a escada** (degrau mais baixo que satisfaz) e anotar a justificativa.
9. **Registrar o resultado** no contrato (seção abaixo) e como teste executável (ver Checklist).

Matriz mínima por operação (preencher e versionar junto ao contrato):

```
operacao: reservar_assento
invariantes:
  - id: INV-1
    predicado: "para todo (voo, assento): no maximo um dono confirmado"
    classe: unicidade, valor escolhido
    custo_violacao: alto, parcialmente reversivel (reacomodacao)
    tolerancia: nenhuma para dois donos; segundos para exibir como "ocupado"
escritores: varios, concorrentes, mesma chave (voo, assento)
mecanismo: escrita condicional na particao dona da chave (degrau 4)
leitura_para_decidir: nenhuma alem da propria chave
garantia_exposta: reserva aceita = reserva unica; listagem de disponibilidade pode atrasar ate 5 s
duplicata: segunda chamada com a mesma chave de operacao devolve a mesma resposta
reparo: expiracao automatica da reserva nao confirmada em 10 min
```

## Documentar e comunicar a garantia no contrato

O contrato de um serviço (descrição da API, esquema de eventos, ou acordo de integração) deve responder, para cada operação de escrita e leitura:

| Item | Pergunta que o contrato responde |
|---|---|
| Escopo de atomicidade | O que muda junto, ou nada muda? Em qual entidade? |
| Leitura após escrita | Quem lê o quê, e quando? Existe janela? Qual o limite máximo? |
| Sessão | O autor da escrita vê o próprio efeito imediatamente? Em múltiplos dispositivos? |
| Ordem | Eventos de uma mesma entidade chegam em ordem? Entre entidades, há alguma ordem garantida? |
| Duplicata | Como repetir com segurança? Qual o campo de chave de operação? Por quanto tempo a chave é lembrada? |
| Resultado desconhecido | O que fazer quando a chamada estoura o tempo limite? Como consultar o resultado? |
| Conflito | O que acontece com escritas concorrentes: rejeitada com erro, serializada, mesclada? |
| Estados intermediários | Que estados provisórios são visíveis e como terminam (confirmação, cancelamento, expiração)? |
| Falha parcial | Em caso de falha no meio, o que o chamador observa e como corrige? |
| Compensação | Quais efeitos são desfeitos, por quê, e com que efeito visível? |
| Invariantes que o serviço protege | Quais são garantidas pelo serviço; quais o consumidor deve proteger por conta própria? |
| Invariantes que o serviço **não** protege | Declare explicitamente (ex.: "não há unicidade global de nome"). |
| Evolução | Como e com que aviso a garantia pode mudar (mais fraca ou mais forte)? |

Regras de redação:

- Escrever a garantia como **comportamento observável**, nunca como nome de mecanismo ("garantia: lê o que acabou de escrever na mesma sessão", e não "usa réplica síncrona").
- Declarar números: janela máxima de atraso, tempo de retenção da chave de duplicata, tempo de expiração de reserva.
- Escrever o que **não** é garantido tão explicitamente quanto o que é.
- Tratar mudança de garantia como mudança de contrato com impacto em consumidores (compatível apenas se fortalecer sem alterar o formato).
- Acompanhar cada garantia de um teste de contrato ou de um teste de falha que a exerça (injetar partição, duplicata, atraso, reordenação).

## Sinais de que o desenho depende de garantia que o sistema não oferece

Procure, na revisão, as perguntas a seguir. Resposta "sim" a qualquer uma indica dependência de garantia ausente:

1. Há leitura seguida de decisão e escrita sem controle (versão, condição, bloqueio ou transação que cubra a leitura)?
2. Duas operações em recursos diferentes são tratadas como "uma só" no código (sequência de chamadas, sem estado intermediário nem reparo)?
3. A correção depende de dois eventos chegarem em certa ordem, sem número de sequência, versão ou causalidade?
4. A correção depende de "o relógio da máquina A é maior que o da B"?
5. A correção depende de um timeout ter significado de "a outra parte não fez" (ele só significa "não soube")?
6. A correção depende de a mensagem ser entregue exatamente uma vez?
7. O sistema lê da réplica e escreve com base no que leu, sem ter garantia de leitura atual?
8. Há verificação de unicidade ou de saldo na aplicação, antes da escrita, e não no armazenamento?
9. A "transação" depende de que nenhum processo caia entre o passo N e o N+1?
10. Há dois armazenamentos atualizados em sequência, sem registro durável da intenção?
11. O teste só passa porque roda em um nó, sem atraso e sem falha?
12. Não há prova ou teste de que a invariante vale sob concorrência (só sob uso sequencial)?
13. A doc diz "consistente" sem dizer em que sentido?
14. O desenho usa a palavra "atômico" para algo que atravessa serviço ou armazenamento?

## Checklist

**Ao planejar**

- [ ] Cada operação de escrita tem lista de invariantes como predicados, classificadas e com custo de violação.
- [ ] Cada invariante tem o degrau da escada escolhido e a justificativa de não usar degrau mais barato.
- [ ] Os agregados foram desenhados para que as invariantes mais fortes caibam em uma entidade.
- [ ] Invariantes entre entidades e serviços foram modeladas com estados intermediários, reserva ou saga, não com atomicidade.
- [ ] Toda operação reenviável tem chave de operação e resposta determinística para a repetição.
- [ ] Identificadores únicos são gerados sem coordenação, ou o dono da chave está identificado.
- [ ] A política de conflito para escritas concorrentes está definida por dado.
- [ ] Os efeitos externos saem de estado durável (outbox), com consumidor idempotente.
- [ ] A tolerância a atraso por leitura está quantificada.
- [ ] Contrato lista garantias oferecidas, não oferecidas, janelas e estados intermediários.
- [ ] Há plano de reparo (compensação, reconciliação, auditoria) com dono.
- [ ] Consistência forte só foi pedida onde há invariante que a exija.

**Ao revisar**

- [ ] Nenhum "verifica e depois escreve" na aplicação para invariante que o armazenamento poderia impor.
- [ ] Nenhuma sequência de chamadas entre serviços tratada como transação sem estado intermediário e reparo.
- [ ] Nenhum uso de relógio físico para ordem ou desempate sem limite de incerteza.
- [ ] Nenhuma política de "última escrita vence" por omissão em dado que acumula, soma ou mescla.
- [ ] Nenhuma leitura-modificação-escrita sem versão, condição ou transação que cubra a leitura.
- [ ] Nenhuma dependência de entrega exatamente-uma-vez sem idempotência no consumidor.
- [ ] Nenhum timeout interpretado como falha definitiva da outra parte.
- [ ] Toda garantia do contrato tem teste com falha injetada (duplicata, atraso, reordenação, partição, queda no meio).
- [ ] Contagens e agregados derivados são verificados contra a fonte.
- [ ] A justificativa de cada degrau acima de transação local está registrada e ainda vale.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| **Escrita dupla.** Código atualiza o banco e depois publica a mensagem (ou atualiza dois armazenamentos em sequência) sem registro durável; falha entre os dois deixa um sem o outro; a divergência é descoberta por reclamação. | Registrar o evento na mesma transação local (outbox) e publicar a partir dele com consumidor idempotente ([14](./14-escrita-dupla-e-outbox.md)). Entre dois armazenamentos, eleger um como fonte de verdade e derivar o outro. |
| **Transação distribuída implícita por chamadas encadeadas.** Serviço A chama B, que chama C, e espera-se "tudo ou nada"; se C falha, B e A já gravaram; ou se A cai depois de B, B fica órfão. Muitas vezes chamado de "monólito distribuído". | Explicitar o processo: saga (coreografada ou orquestrada) com compensações, reserva provisória, estados intermediários visíveis e idempotência em cada passo ([15](./15-saga.md), [16](./16-reserva-reconciliacao-e-invariantes-entre-servicos.md)). Ou reunir os dados acoplados no mesmo serviço (reduzir fronteiras). |
| **Relógio físico como ordem.** Ordena eventos por timestamp de parede de máquinas diferentes; resolve conflito por "maior timestamp"; usa tempo local para validade de concessão sem margem. | Usar versão por entidade, relógio lógico ou híbrido, ou número de sequência do líder; quando tempo físico for necessário, usar limite de incerteza explícito e token de fencing ([02](./02-relogios-fisicos-e-incerteza-de-tempo.md), [03](./03-relogios-logicos-e-causalidade.md)). |
| **Última-escrita-vence por omissão.** Duas atualizações concorrentes: uma desaparece sem erro; contadores, saldos e coleções "perdem" incrementos; tentativas de reconciliar por timestamp mascaram o defeito. | Escolher política deliberada por campo: rejeitar com conflito, serializar, merge semântico, tipo convergente, versões irmãs expostas ao cliente ([10](./10-conflitos-em-replicacao-multi-lider-e-sem-lider.md), [19](./19-crdts.md)). |
| **Leitura-modificação-escrita sem controle.** `ler saldo; calcular; gravar saldo` em requisições concorrentes; invariantes verificadas por consulta prévia (`existe?`) e depois inserção. | Escrita condicional por versão, atualização atômica no armazenamento (`saldo = saldo - x onde saldo >= x`), restrição de unicidade e chave estrangeira no armazenamento, bloqueio explícito, ou serializável para esse caminho. |
| **Validação só na aplicação para invariante de integridade.** Unicidade, existência de pai ou limite verificados em código antes de gravar; sob concorrência surgem duplicatas e órfãos em taxa pequena porém constante. | Declarar a restrição no armazenamento além da validação (a validação dá mensagem amigável; a restrição dá a garantia). Se o armazenamento não suporta, rotear todas as escritas da chave por um único dono. |
| **Exatamente-uma-vez presumido.** Fila, gancho de chamada ou RPC "garante entrega única"; consumidor não deduplica; reenvio por timeout cobra duas vezes ou duplica pedido. | Assumir ao-menos-uma-vez; chave de operação persistida junto ao efeito; resposta idempotente; tabela de operações processadas com retenção definida ([18](./18-ilusao-do-exactly-once.md)). |
| **Consistência forte exigida onde não há invariante.** Leitura de feed, contador de exibição, preferência ou cache passa por consenso ou líder; latência alta e indisponibilidade em partição sem ganho de negócio. | Reclassificar: leitura de réplica, cache com expiração, garantias de sessão para o autor ([08](./08-garantias-de-sessao.md), [07](./07-consistencia-eventual-na-pratica.md)). |
| **Quórum tratado como linearizável.** "R + W > N" é usado como argumento de que leitura sempre vê a última escrita; sob falhas e reparos, leitura devolve valor antigo ou escrita parcial. | Declarar a garantia real do quórum ([09](./09-quoruns.md)); usar compare-and-set por consenso ou leitura no líder onde se precisa de linearizabilidade. |
| **Timeout lido como "não ocorreu".** Cliente repete após timeout sem chave de operação; ou serviço marca pagamento como falho porque a resposta não chegou. | Tratar timeout como resultado desconhecido: consultar o estado por chave de operação, repetir idempotentemente, reconciliar. |
| **Leitura em réplica atrasada para decidir escrita.** Decisão (ex.: "há estoque?") baseada em réplica de leitura, sem versão; produz oversell. | Decidir na fonte (líder, entidade dona) com escrita condicional; réplica serve só exibição. |
| **Garantia assumida do consumidor, nunca declarada.** O consumidor depende de ordem, de leitura imediata ou de unicidade que ninguém prometeu; qualquer otimização do produtor quebra o consumidor. | Documentar no contrato e testar o contrato (ver seção de contrato); consumidor defensivo (idempotente, tolerante a reordenação) como padrão. |
| **Saga sem tratamento de falta de isolamento.** Leituras de estados intermediários da saga (pedido pendente, crédito reservado) produzem decisões erradas por outros fluxos. | Semântica de bloqueio (estado "em andamento" que impede outras operações), ordem de passos com retriable no fim, versão no dado, leitura que reexamina antes de decidir ([15](./15-saga.md)). |
| **Compensação que não compensa.** Desfazer um passo falha ou é impossível (e-mail enviado, mercadoria despachada); a saga fica no meio. | Ordenar passos: reversíveis primeiro, o irreversível por último e só depois de os demais confirmados; compensações idempotentes e repetidas até o sucesso; alarme para saga travada. |
| **Rótulo de sistema em lugar de garantia por operação.** "Nosso banco é eventualmente consistente, então tudo bem" ou "somos fortemente consistentes" sem especificar o escopo. | Classificar por operação (tabela do levantamento) e escrever a garantia no contrato. |
| **Cache invalidado em passo separado.** Escrita no armazenamento e invalidação do cache em duas etapas; falha entre elas deixa dado obsoleto por tempo ilimitado. | Expiração com tempo máximo como rede de segurança; invalidação disparada por evento durável (outbox/captura de mudanças); versão no valor em cache. |
| **Derivado sem reconstrução.** Índice secundário, agregado ou busca atualizados por eventos sem possibilidade de recalcular; divergência acumulada irrecuperável. | Manter fonte de verdade em log ou tabela primária; rotina de reconstrução e verificação periódica. |
| **Teste só de caminho feliz.** Garantias nunca exercitadas com duplicata, reordenação, partição, queda entre passos, atraso. | Testes com injeção de falhas; verificação de invariantes sob carga concorrente; revisão de histórico de operações quando possível ([22](./22-metodos-formais-para-protocolos-distribuidos.md)). |

### Correção incremental de antipadrões em sistema vivo

Ordem sugerida, do menor risco ao maior:

1. **Medir.** Escrever a invariante como consulta de auditoria (ex.: "pagamentos confirmados duplicados por pedido", "itens com soma de reservas acima do estoque", "filhos sem pai") e executar periodicamente. Sem medição não se sabe a taxa de violação nem se a correção funcionou.
2. **Fechar com restrição do armazenamento**, se possível: restrição de unicidade, chave estrangeira, condição na escrita. Limpar dados violadores antes de aplicar a restrição, em lote controlado e com backup.
3. **Idempotência nas bordas**: chave de operação em toda escrita reenviável, tabela de deduplicação, resposta repetível.
4. **Outbox no lugar da escrita dupla**: gravar o evento na transação local, publicar por processo separado; trocar o consumidor para idempotente antes de ligar a publicação nova (pode haver duplicatas na transição).
5. **Substituir chamadas encadeadas por saga** de dentro para fora: começar pelo passo mais externo ao usuário; manter estado de saga persistido; introduzir compensação antes de remover a chamada síncrona antiga; observar a taxa de compensação.
6. **Trocar política de conflito**: de última-escrita-vence para versão + rejeição (primeiro modo "só registrar conflitos", depois modo de rejeição), ou para tipo convergente quando o dado é acumulativo.
7. **Reduzir consistência forte desnecessária**: mover leituras sem invariante para réplicas com limite de atraso declarado; manter rota forte só onde existe invariante.
8. **Reavaliar fronteiras de agregado/serviço** quando as correções acima apontarem acoplamento persistente (muitas sagas entre os mesmos dois serviços indicam fronteira errada).

Mudar em passos com chave de rollback (feature flag) e comparar auditorias antes e depois.

## Exemplo agnóstico

Cenário: venda de ingressos com estoque limitado, pagamento externo e notificação. Invariantes:

- INV-1 (limite, ao aproximar do limite): `vendidos(evento) + reservados(evento) <= capacidade(evento)`.
- INV-2 (unicidade): nunca dois pagamentos confirmados para o mesmo pedido.
- INV-3 (entre serviços): todo pedido pago produz exatamente um ingresso emitido (eventualmente).
- INV-4 (informativa): "vagas restantes" na vitrine pode atrasar até 30 s.

Escolhas:

```
// INV-1: degrau 3/4. Estoque do evento vive em uma entidade com dono unico.
// Fatias por regiao quando a contencao exigir (reserva por fatia).
funcao reservar(evento, pedido, qtd, chave_op):
    transacao_local(evento):
        se existe(operacoes, chave_op): retornar resultado_salvo(chave_op)
        atualizar estoque
            onde id = evento e (vendidos + reservados + qtd) <= capacidade
            definir reservados = reservados + qtd
        se linhas_afetadas == 0: resultado = ESGOTADO
        senao: inserir reserva(pedido, qtd, expira_em = agora_logico + 10min); resultado = RESERVADO
        inserir operacoes(chave_op, resultado)
        inserir outbox(evento = "ReservaCriada" ou "ReservaNegada", pedido)
    retornar resultado

// INV-2: unicidade imposta no armazenamento do servico de pagamento, ja na intencao.
restricao unica sobre pagamentos(chave_op)
restricao unica sobre pagamentos(pedido) onde estado em (EM_ANDAMENTO, CONFIRMADO)

funcao confirmar_pagamento(pedido, chave_op_pagamento):
    // 1. intencao duravel, em transacao curta
    transacao_local(pagamento):
        se existe pagamento com esta chave: retornar seu estado       // EM_ANDAMENTO: a rotina abaixo resolve
        se existe pagamento ativo do pedido com outra chave: retornar PAGAMENTO_EM_CURSO
        inserir pagamento(pedido, chave_op_pagamento, EM_ANDAMENTO)   // concorrente perde na restricao unica
    // 2. efeito externo, fora de transacao; o provedor tambem recebe a chave
    r = chamar_provedor_externo(pedido, chave_op_pagamento)
    se r nao e definitivo (expirou, erro de rede): retornar EM_ANDAMENTO
    retornar registrar_resultado(chave_op_pagamento, r)

funcao registrar_resultado(chave, r):
    // 3. resultado e evento juntos, em transacao curta
    transacao_local(pagamento):
        atualizar pagamento definir estado = r.estado onde chave_op = chave e estado = EM_ANDAMENTO
        se linhas_afetadas == 1: inserir outbox(evento = "PagamentoConfirmado" ou "PagamentoNegado")
    retornar estado gravado

rotina resolver_pagamentos(): para cada EM_ANDAMENTO mais antigo que o limite, consultar o provedor pela
    chave e registrar_resultado; "nao encontrado" => reenviar com a MESMA chave, que o provedor deduplica
    (provedor sem chave: ver topico 18)

// INV-3: saga orquestrada por estados, cada passo uma transacao local.
estados do pedido: PENDENTE -> RESERVADO -> PAGO -> EMITIDO
                   qualquer -> CANCELADO (compensacao: liberar reserva, estornar se pago)
passos: reservar (compensavel) -> pagar (compensavel por estorno) -> emitir ingresso (por ultimo; repetivel)
reconciliacao diaria: pedidos PAGO sem ingresso EMITIDO; reservas expiradas ainda contadas; pagamentos sem pedido ou EM_ANDAMENTO alem do limite

// INV-4: vitrine le de projecao derivada do log de eventos.
leitura "vagas_restantes": projecao (pode atrasar ate 30s); a decisao de reservar nunca usa a projecao.

// Contrato publicado
garantias: reserva aceita nunca excede capacidade; repeticao com a mesma chave devolve o mesmo resultado;
           a vitrine pode atrasar ate 30s; reserva expira em 10 min; pedido pago eventualmente ganha ingresso (alvo 99,9% em 1 min);
nao garantido: ordem de eventos entre pedidos distintos; vagas exibidas = vagas reais.
```

O que ficou de fora de propósito: consenso global e commit atômico entre os três serviços. Nenhuma invariante os exigiu; o custo seria latência e dependência de disponibilidade simultânea.

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 12 (Enforcing Constraints, Timeliness and Integrity, Trust but Verify, coordenação mínima) — https://dataintensive.net/ — embasa: visão geral oficial do livro e sua abordagem por trade-offs (página aberta; o texto do capítulo não pôde ser aberto, e o 403 do editor impediu a leitura direta). Material de apoio aberto para os conceitos de pontualidade versus integridade, ids de requisição para idempotência: https://stevesuave.github.io/ddia-wiki-quartz/timeliness-and-integrity (resumo de leitor por capítulo). Regra de integridade acima de pontualidade, idempotência por id de requisição: "(não aberto: citado por conhecimento consolidado)" no texto do livro; confirmado por Helland e pelo resumo acima.
- Chris Richardson, *Microservices Patterns*, caps. 4 (sagas) e 3 (comunicação) — "(não aberto: citado por conhecimento consolidado)", confirmado pela página aberta do padrão em https://microservices.io/patterns/data/saga.html — embasa: saga, compensação, falta de isolamento, outbox.

**Artigos/papers**

- Pat Helland, *Life beyond Distributed Transactions: an Apostate's Opinion* — https://www.cidrdb.org/cidr2007/papers/cidr07p15.pdf — embasa: entidade como escopo de serializabilidade, transação atômica não cruza entidades, mensagens ao-menos-uma-vez, idempotência por atividade, operações provisórias para acordo.
- Peter Bailis, Alan Fekete, Michael J. Franklin, Ali Ghodsi, Joseph M. Hellerstein, Ion Stoica, *Coordination Avoidance in Database Systems* — https://www.vldb.org/pvldb/vol8/p185-bailis.pdf — embasa: invariant confluence como condição necessária e suficiente; unicidade, limites, chave estrangeira e contadores; unicidade gerada por réplica; última-escrita-vence como fonte de perda de atualização.
- Peter Bailis, Alan Fekete, Michael J. Franklin, Ali Ghodsi, Joseph M. Hellerstein, Ion Stoica, *Feral Concurrency Control: An Empirical Investigation of Modern Application Integrity* — https://www.bailis.org/papers/feral-sigmod2015.pdf — embasa: validações de aplicação concorrentes violam unicidade e integridade referencial; reforço no armazenamento.
- Doug Terry, *Replicated Data Consistency Explained Through Baseball* — https://www.microsoft.com/en-us/research/wp-content/uploads/2011/10/ConsistencyAndBaseballReport.pdf — embasa: seis garantias (forte, eventual, prefixo consistente, atraso limitado, leituras monotônicas, ler as próprias escritas) e escolha por papel e operação (o escrivão único usa ler as próprias escritas; quem decide encerrar o jogo usa leitura forte).

**Blogs**

- Martin Kleppmann, *Please stop calling databases CP or AP* — https://martin.kleppmann.com/2015/05/11/please-stop-calling-databases-cp-or-ap.html — embasa: não rotular sistemas; analisar por operação e configuração; quórum não é linearizável por si.
- Marc Brooker, *Snapshot isolation vs serializability / OCC e isolamento* — https://brooker.co.za/blog/2024/12/17/occ-and-isolation.html — embasa: isolamento por snapshot como ponto de partida, write skew, invariantes sobre dados lidos e não escritos. Nota minoritária da seção Decisões (serializável como padrão do motor) reflete a posição contrastante discutida nesses autores.

**Sites/guias de referência**

- Chris Richardson, padrão Saga em microservices.io — https://microservices.io/patterns/data/saga.html — embasa: saga coreografada e orquestrada, compensação, falta de isolamento, outbox como solução para atomicidade entre estado e mensagem.
- Unmesh Joshi, catálogo *Patterns of Distributed Systems* — https://martinfowler.com/articles/patterns-of-distributed-systems/ — embasa: catálogo de mecanismos (receptor idempotente, concessão, quórum de maioria, consenso, relógio híbrido, commit em duas fases) usados como degraus da escada.
- Jepsen, mapa de modelos de consistência — https://jepsen.io/consistency — embasa: modelos de consistência como conjuntos de históricos permitidos e fenômenos proibidos, base para escrever garantias como comportamento observável.
