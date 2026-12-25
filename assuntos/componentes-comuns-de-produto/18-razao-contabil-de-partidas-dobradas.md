---
assunto: componentes-comuns-de-produto
topico: razao-contabil-de-partidas-dobradas
resumo: "Razão contábil de partidas dobradas como fonte da verdade de dinheiro: contas, lançamentos que somam zero, razão só de inserção, estorno, saldos derivados, concorrência e invariantes."
quando_ler: "ao modelar qualquer saldo, carteira, crédito, cobrança, repasse ou assinatura em que dinheiro muda de dono dentro do produto"
relacionados: [componentes-comuns-de-produto/01-fundamentos-de-componentes-de-produto, componentes-comuns-de-produto/19-catalogo-precos-e-entitlements, componentes-comuns-de-produto/20-ciclo-de-vida-de-assinaturas, componentes-comuns-de-produto/21-faturamento-e-documentos-de-cobranca, componentes-comuns-de-produto/22-coleta-de-pagamentos-e-inadimplencia, componentes-comuns-de-produto/23-cobranca-por-uso-e-medicao, componentes-comuns-de-produto/24-conciliacao-financeira-e-reconhecimento-de-receita, componentes-comuns-de-produto/27-correcao-manual-de-dados, tempo-dinheiro-e-identificadores, banco-de-dados, sistemas-distribuidos-e-consistencia]
---
# Razão contábil de partidas dobradas

## Conceitos

**Razão (ledger).** Registro cronológico e permanente de eventos com efeito monetário. Em software, é o conjunto de tabelas que guarda contas, lançamentos e partidas. É a fonte da verdade de dinheiro do produto: qualquer número exibido (saldo, fatura, repasse, receita) deve ser reproduzível a partir dele.

**Partidas dobradas.** Todo movimento de valor registra de onde o valor saiu e para onde foi. Cada evento gera duas ou mais partidas e a soma algébrica delas é zero. Consequência: dinheiro não é criado nem destruído dentro do sistema, só movido entre contas. Quando a soma de todas as contas deixa de ser zero, há defeito, e o defeito é detectável por uma consulta. Esse é o ganho central sobre uma coluna de saldo, onde um erro some sem rastro.

**Vocabulário mínimo.**

- **Conta**: pool discreto de valor (saldo de um cliente, caixa no banco, receita de assinaturas, taxas a pagar). Pertence a exatamente uma moeda (ou ativo) e a um tipo.
- **Partida (entry, posting)**: uma linha que afeta uma conta, com valor positivo e direção (débito ou crédito). É imutável.
- **Lançamento (transaction, journal entry)**: agrupamento atômico de partidas de um mesmo evento. Só existe inteiro: ou todas as partidas são gravadas ou nenhuma. A soma dos débitos é igual à soma dos créditos, por moeda.
- **Plano de contas**: catálogo hierárquico e controlado das contas estruturais (as que não pertencem a um cliente) e dos tipos de conta por cliente.
- **Razão auxiliar × razão geral**: contas por cliente (milhões) são o auxiliar; a conta estrutural que as agrega (por exemplo, "obrigações com clientes") é o controle. A soma do auxiliar deve igualar o controle.

**Tipos de conta e saldo normal.** Cinco tipos: ativo, passivo, patrimônio líquido, receita, despesa. Cada tipo tem um lado "normal" em que o saldo cresce.

| Tipo | Representa | Saldo normal | Débito | Crédito |
|---|---|---|---|---|
| Ativo | o que o negócio possui ou tem a receber (caixa, contas a receber) | devedor | aumenta | diminui |
| Despesa | consumo de valor (taxas pagas a terceiros, perdas) | devedor | aumenta | diminui |
| Passivo | o que o negócio deve (saldo de clientes, repasses a pagar) | credor | diminui | aumenta |
| Patrimônio líquido | capital dos sócios | credor | diminui | aumenta |
| Receita | valor ganho | credor | diminui | aumenta |

Equação de controle: ativos + despesas = passivos + patrimônio líquido + receitas (em valores com saldo normal). "Débito" e "crédito" não significam "tirar" e "pôr": são apenas o lado da partida. Um depósito de cliente debita o ativo (caixa) e credita o passivo (saldo do cliente); ambos sobem.

**Convenção de sinal alternativa.** Uma variante simplificada guarda débito como valor positivo e crédito como negativo, e exige soma zero por lançamento. É equivalente e mais fácil de somar; a convenção por saldo normal é mais legível para quem lê relatórios. Escolha uma só e converta na borda de exibição.

**Imutabilidade e correção.** Partidas e lançamentos só são inseridos. Não existem UPDATE nem DELETE sobre eles. Um erro é corrigido por novo lançamento. Três formas clássicas de ajuste:

- **Estorno (reversal)**: novo lançamento com as mesmas contas e direções invertidas, ligado ao original. Depois, se necessário, lança-se o lançamento correto.
- **Substituição (replacement)**: estorno do original mais lançamento novo completo, ligados entre si.
- **Diferença (difference)**: lança apenas o delta entre o errado e o certo. Gera menos linhas, mas o histórico fica mais difícil de ler.

**Saldo derivado × materializado.** O saldo de uma conta é a soma das suas partidas (créditos menos débitos, ou o inverso, conforme o saldo normal). Isso é o saldo derivado: sempre correto, custo cresce com o histórico. O saldo materializado é uma cópia mantida junto da conta para leitura rápida. A cópia é dado derivado e descartável; o razão manda. O compromisso de projeto é qual cópia manter e como atualizá-la com segurança sob concorrência.

**Saldos pendente, lançado e disponível.** Dinheiro em trânsito exige mais de um saldo por conta:

- **Lançado (posted)**: valores liquidados e definitivos.
- **Pendente (pending)**: o que se espera liquidar: lançado mais entradas pendentes de crédito e saídas pendentes de débito.
- **Disponível (available)**: o que pode ser gasto agora. Para uma conta de saldo credor: lançado menos débitos pendentes, sem contar créditos ainda não liquidados.

Partidas pendentes são uma reserva. Ao resolver, o lançamento pendente é confirmado (vira lançado, total ou parcialmente) ou anulado (a reserva é liberada) ou expira por prazo. A resolução é um novo registro que referencia o pendente; o original nunca é editado.

**Tempo.** Cada partida carrega dois instantes distintos:

- **Data de registro** (instante em que o sistema gravou): monotônica, gerada pelo servidor, nunca editável. Dá a ordem do razão e permite reproduzir "o que o sistema sabia em T".
- **Data efetiva** (instante em que o fato ocorreu no mundo): informada pelo evento, pode ser anterior ao registro (liquidação que chega atrasada, correção retroativa). Alimenta fechamento por período e extratos.
A combinação permite perguntas bitemporais: "qual era o saldo em 31/10, pelo que sabíamos em 05/11?".

**Representação de valor.** Este tópico assume valores inteiros na menor unidade da moeda e conta atrelada a uma única moeda. Precisão, arredondamento, escala e câmbio ficam em [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/). Neste tópico, conversão entre moedas é apenas um lançamento de múltiplas partidas entre contas de moedas diferentes via contas de câmbio (ver Exemplo).

## Regras

1. **DEVE** modelar movimento de dinheiro como lançamentos de partidas dobradas, nunca como atualização de uma coluna de saldo. Porque: a soma zero é a única verificação barata e independente de que nenhum valor foi perdido ou duplicado.
2. **DEVE** garantir que cada lançamento some zero por moeda, validado na camada de domínio antes de gravar e novamente por restrição ou verificação no armazenamento. Porque: uma única camada de defesa já foi quebrada por caminhos laterais (importações, scripts).
3. **DEVE** gravar todas as partidas de um lançamento em uma única transação atômica de banco. Porque: lançamento parcial deixa o razão desbalanceado.
4. **DEVE** tornar partidas e lançamentos somente de inserção: sem UPDATE e sem DELETE, reforçado por permissões do banco (a aplicação não recebe esses privilégios) e, onde possível, por gatilho que rejeita alteração. Porque: o razão só serve como prova se ninguém consegue reescrevê-lo.
5. **DEVE** corrigir por novo lançamento ligado ao original (campo de referência `corrige` e motivo), nunca por edição. Porque: preserva o erro e a correção na trilha e mantém relatórios já emitidos reproduzíveis.
6. **DEVE** associar cada conta a exatamente uma moeda e rejeitar partidas de moeda diferente da conta. Porque: somar moedas diferentes produz número sem significado.
7. **DEVE** guardar na partida: id do lançamento, id da conta, valor inteiro positivo, direção, moeda, data de registro (servidor) e data efetiva, código de motivo e id de origem do evento externo. Porque: sem esses campos não há auditoria, conciliação nem reconstrução.
8. **DEVE** tratar a conta de cliente como uma conta do plano com saldo normal conhecido, e nunca como atributo da entidade cliente. Porque: o saldo precisa participar da soma zero.
9. **DEVE** exigir chave de reexecução única por lançamento (identificador do evento de origem) com restrição de unicidade no armazenamento; reexecutar com a mesma chave e o mesmo conteúdo devolve o lançamento existente, e com conteúdo diferente é erro. Porque: repetições de rede e filas entregam o mesmo comando mais de uma vez. O conceito geral de idempotência está em [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/) e [apis-e-contratos](../apis-e-contratos/).
10. **DEVE** impedir saldo negativo, onde a regra de negócio o proíbe, dentro da mesma transação que grava a partida, usando verificação condicional ou bloqueio da conta (ver Decisões). Porque: ler o saldo, decidir na aplicação e gravar depois permite duas saídas simultâneas aprovadas contra o mesmo saldo.
11. **DEVE** ordenar a aquisição de bloqueios de contas de um lançamento por identificador crescente. Porque: sem ordem global, transferências cruzadas entre as mesmas duas contas geram impasse. Mecânica de isolamento e bloqueio em [banco-de-dados](../banco-de-dados/INDICE.md).
12. **DEVE** modelar reservas (autorização, retenção, congelamento) como lançamentos pendentes que reduzem o saldo disponível e são resolvidos por confirmação, anulação ou expiração em novo registro. Porque: reserva que altera o saldo lançado mistura dinheiro certo e provisório.
13. **DEVE** manter uma conta estrutural para cada contraparte externa e para cada fluxo (caixa no banco, taxas a pagar, receita, perdas, suspensos) no plano de contas. Porque: dinheiro nunca "aparece": a outra perna de todo lançamento tem de existir.
14. **DEVE** fechar períodos com mecanismo explícito (data de fechamento): lançamento com data efetiva em período fechado exige lançamento de ajuste no período aberto, com referência ao original. Porque: relatórios entregues e já conciliados não podem mudar silenciosamente.
15. **DEVE** executar verificação contínua de invariantes (ver Checklist) como tarefa agendada e alertar em qualquer violação. Porque: invariante não verificado apodrece sem que ninguém perceba.
16. **DEVERIA** adotar a convenção de sinal única em toda a base (saldo normal por tipo ou débito positivo e crédito negativo) e documentar. Porque: mistura de convenções é causa comum de inversão de sinal.
17. **DEVERIA** manter saldo materializado por conta, atualizado na mesma transação do lançamento, com número de versão monotônico por conta. Porque: leitura de saldo vira busca de uma linha e a versão serve para detectar concorrência e verificar o cache contra o razão.
18. **DEVERIA** recalcular periodicamente o saldo a partir das partidas e comparar com o materializado. Porque: cache é cópia e deve ser reprovado de tempos em tempos.
19. **DEVERIA** registrar em cada partida o valor do saldo da conta após a partida (saldo corrente) ou, alternativamente, ter instantâneos periódicos de saldo (por dia de fechamento). Porque: saldo em data passada vira busca do instantâneo mais próximo mais soma do restante, em vez de soma total.
20. **DEVERIA** criar a API de escrita aceitando lançamentos completos (conjunto de partidas) e nunca partidas isoladas. Porque: partida isolada quebra a atomicidade e o contrato de soma zero.
21. **DEVERIA** usar uma conta por cliente e por moeda, criada de forma preguiçosa na primeira necessidade. Porque: saldos por moeda ficam separados e o bloqueio fica granular por cliente.
22. **DEVERIA** dividir contas muito disputadas (conta de receita, caixa, taxas) em várias subcontas fragmentadas e somá-las na leitura. Porque: conta única recebendo toda partida vira ponto quente serializador.
23. **EVITAR** partidas com valor negativo ou zero. Porque: o sinal já é dado pela direção; valor negativo gera ambiguidade e abre brecha para inverter lado sem querer.
24. **EVITAR** apagar ou "arquivar" partida confirmada. Porque: o histórico deve ser permanente. Reservas pendentes podem ser descartadas ou substituídas, mas só enquanto pendentes e por marca explícita, nunca por remoção física.
25. **EVITAR** reaproveitar o razão como tabela de negócio (cobranças, pedidos, faturas) ou guardar nele estado mutável. Porque: o razão registra fatos financeiros; documentos têm ciclo de vida próprio e apontam para lançamentos (ver [21](./21-faturamento-e-documentos-de-cobranca.md)).
26. **EVITAR** expor ao cliente final a possibilidade de editar o razão por painel de suporte. Correção manual passa por lançamento de ajuste com autor, motivo e aprovação (ver [27](./27-correcao-manual-de-dados.md)). Porque: suporte com UPDATE é a maior fonte de divergência financeira.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Dinheiro muda de dono dentro do produto (carteira, créditos, repasses, assinatura com saldo) | Razão de partidas dobradas | Se o valor só é exibido e nunca movido, mantenha o dado no documento de origem sem razão |
| Contabilidade fiscal ou societária completa é exigida | Mantenha o razão do produto como subsistema e exporte lançamentos para o sistema contábil | Não replique a contabilidade societária no produto (fora do escopo) |
| Poucas contas, baixo volume, leitura esporádica | Saldo derivado por soma das partidas, com índice por conta e data | Materialize saldo quando a soma passar a ser lenta ou frequente |
| Leitura frequente de saldo ou histórico longo | Saldo materializado com versão, atualizado na mesma transação; reconciliação periódica contra a soma | Instantâneos periódicos mais soma incremental, se o cache por linha virar ponto quente |
| Saldo não pode ficar negativo e a concorrência por conta é moderada | Bloqueio pessimista da linha da conta ao gravar o lançamento, ordem global de bloqueios | Controle otimista com versão e nova tentativa, se conflitos são raros e a conta raramente é disputada |
| Conta muito disputada (contrapartida compartilhada) | Fragmentar em N subcontas e escolher uma por escrita; somar na leitura | Se a conta não precisa de limite exato, tratar a contrapartida como conta sem restrição de saldo e fora do caminho crítico |
| Conta pode ficar negativa por regra (crédito, cheque especial) | Declarar limite inferior por conta e verificar o limite no mesmo passo | Se o limite é só informativo, sem verificação na escrita, permitir e alertar |
| Erro em lançamento já confirmado | Estorno ligado ao original, e novo lançamento correto, com motivo | Se foi só cobrança parcialmente indevida, lançamento de diferença com referência |
| Lançamento ainda pendente e a reserva muda | Resolver o pendente (anular e criar outro) em novo registro | Se já confirmado, nunca altere: estorne |
| Evento chega atrasado ou com fato anterior ao registro | Gravar com data efetiva anterior e data de registro atual | Se o período já fechou, lançar ajuste no período aberto |
| Mesmo comando pode chegar duas vezes | Chave de reexecução com unicidade no armazenamento | Sem chave estável, derive uma do evento de origem (por exemplo, id do pagamento mais tipo de operação) |
| Múltiplas moedas | Uma conta por moeda e por cliente; conversão como lançamento entre contas de câmbio das duas moedas | Se só há uma moeda hoje, reserve a coluna de moeda e valide na escrita |
| Eventos em vários serviços | Razão como serviço único dono de escrita, com API de lançamento completo | Se o razão for distribuído, defina um dono por conta e use consistência explícita (ver [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/)) |
| Origem real do dado é uma sequência de eventos | Razão derivado pode ser projeção; ainda assim valide soma zero | Estilo de event sourcing em si é tratado em [arquitetura-e-estilos](../arquitetura-e-estilos/) |

> Nota (posição minoritária): uma corrente prefere descartar ou arquivar lançamentos pendentes em vez de estorná-los, mantendo o histórico mais limpo; a posição dominante e adotada aqui é restringir o descarte a pendentes e usar estorno para tudo que já foi confirmado. Outra corrente defende só saldo derivado (nunca materializar) por simplicidade de verificação; é adequada para volume baixo, mas deixa de escalar quando saldo é lido em todo requisito de autorização.

> Nota (posição minoritária): alguns modelos guardam apenas "transferência" de uma conta de débito para uma conta de crédito (duas pernas fixas). É a forma mais simples e bastante comum; use apenas quando todo evento do produto é de duas pernas. Eventos de múltiplas pernas (cobrança com taxa e imposto, divisão entre vários beneficiários) exigem lançamento com N partidas, e migrar depois é custoso.

## Checklist

**Ao planejar**

- [ ] Todo fluxo de dinheiro do produto foi listado com origem e destino (duas contas pelo menos).
- [ ] Plano de contas definido: tipos, saldo normal, contas estruturais (caixa, receita, taxas, suspensos, câmbio) e contas por cliente.
- [ ] Moeda por conta definida; nenhuma conta mistura moedas.
- [ ] Convenção de sinal e de saldo normal registrada em um único lugar.
- [ ] Estados do dinheiro mapeados: pendente, lançado, disponível; quem consome cada saldo (autorização, exibição, inadimplência).
- [ ] Chave de reexecução definida para cada tipo de evento.
- [ ] Política de saldo negativo e de limites por tipo de conta definida.
- [ ] Mecanismo de concorrência escolhido (bloqueio ou versão) e ordem de aquisição de contas definida.
- [ ] Contas candidatas a ponto quente identificadas e estratégia de fragmentação decidida.
- [ ] Política de correção: estorno com referência, aprovação e motivo; quem pode lançar ajuste.
- [ ] Datas: registro (servidor) e efetiva (do evento) distintas; regra de fechamento de período.
- [ ] Verificações contínuas de invariantes definidas, com frequência e dono do alerta.
- [ ] Fronteira com contabilidade societária e fiscal explicitada (exportação, não replicação).

**Ao revisar**

- [ ] Nenhum UPDATE/DELETE sobre partidas ou lançamentos no código nem nas permissões do banco.
- [ ] Nenhum código que altera "saldo" diretamente sem lançamento.
- [ ] Toda gravação de lançamento ocorre em uma transação atômica com todas as suas partidas.
- [ ] Validação de soma zero por moeda antes e depois de gravar.
- [ ] Restrição de unicidade da chave de reexecução; reexecução com payload diferente é rejeitada.
- [ ] Verificação de saldo mínimo e gravação da partida no mesmo passo atômico; teste com concorrência real.
- [ ] Ordem de bloqueio de contas determinística.
- [ ] Reservas resolvidas por registros novos, com tratamento de expiração.
- [ ] Estornos ligados ao original e impedem estorno duplo do mesmo lançamento.
- [ ] Consultas de saldo usam o mesmo critério para pendente, lançado e disponível em todo o sistema.
- [ ] Invariantes rodam em produção e há alerta.
- [ ] Testes cobrem: soma zero, estorno, reexecução, concorrência, expiração de reserva, evento retroativo.

**Invariantes a verificar continuamente**

- [ ] Soma de todas as partidas, por moeda, é zero (global).
- [ ] Soma das partidas de cada lançamento, por moeda, é zero.
- [ ] Todo lançamento tem pelo menos duas partidas e ao menos uma de cada direção.
- [ ] Toda partida referencia conta e lançamento existentes; moeda da partida igual à moeda da conta.
- [ ] Saldo materializado de cada conta igual à soma das suas partidas (e a versão é igual ao número de partidas aplicadas, se a versão contar partidas).
- [ ] Nenhuma conta com restrição de saldo está abaixo do limite.
- [ ] Soma das contas de clientes igual ao saldo da conta de controle correspondente.
- [ ] Soma das obrigações com clientes mais capital igual aos ativos reais, e o caixa do razão igual ao extrato externo (conciliação, ver [24](./24-conciliacao-financeira-e-reconhecimento-de-receita.md)).
- [ ] Nenhum lançamento pendente vencido sem resolução.
- [ ] Nenhuma partida alterada: hash encadeado ou contagem e soma de controle por período estáveis entre execuções.
- [ ] Todo estorno referencia um lançamento existente e o soma com ele em zero por conta.
- [ ] Toda chave de reexecução aparece em no máximo um lançamento.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Coluna `saldo` na tabela de cliente atualizada com `UPDATE saldo = saldo + x` | Lançamento com partidas; saldo vira derivado ou materializado dentro da transação do lançamento |
| Tabela de transações com uma linha e um sinal (valor positivo ou negativo) por conta, sem contrapartida | Exigir duas partidas ao menos e soma zero; criar contas estruturais |
| Suporte corrige saldo com script de UPDATE | Lançamento de ajuste com autor, motivo e aprovação; remover permissão de alteração |
| "Cancelamento" apaga a linha da cobrança | Estorno ligado ao original; histórico permanece |
| Leitura de saldo, decisão na aplicação, gravação posterior | Verificação e gravação no mesmo passo atômico, com bloqueio ou versão |
| Dois saques simultâneos aprovam mais do que o saldo | Bloqueio da conta ou controle otimista; teste de concorrência obrigatório |
| Impasses (deadlocks) frequentes em transferências cruzadas | Ordenar aquisição de contas por id |
| Uma conta (receita ou caixa) recebe toda escrita e vira gargalo | Fragmentar em subcontas; somar na leitura |
| Reenvio de evento cria dois lançamentos | Restrição de unicidade na chave de reexecução e resposta idempotente |
| Soma das contas de clientes difere da conta de controle | Alarme; investigar partida faltante ou gravada fora do caminho padrão |
| Mesmo "saldo" usado para exibir, autorizar e cobrar, sem distinguir pendente e disponível | Definir três saldos e quem usa cada um |
| Data única por partida, mudando quando há correção | Data de registro imutável e data efetiva separadas |
| Valores em ponto flutuante ou mistura de moedas na mesma conta | Inteiros na menor unidade e moeda por conta (ver [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/)) |
| Razão mistura estado de negócio mutável (status de pedido) | Guardar só fatos financeiros; documentos referenciam lançamentos |
| Estorno sem vínculo ao lançamento original | Campo obrigatório `corrige`; verificação de que o estorno soma zero com o original |
| Cache de saldo nunca reconciliado | Recalcular por amostragem ou por varredura e comparar |
| Consulta de saldo soma milhões de partidas em tempo de requisição | Saldo materializado com versão, instantâneos periódicos |
| Fechamento de período que permite lançar no passado sem rastro | Lançamento de ajuste no período aberto, referenciando o original |

## Exemplo agnóstico

Esquema neutro (SQL padrão, valores inteiros na menor unidade):

```sql
CREATE TABLE conta (
  id               BIGINT PRIMARY KEY,
  codigo_plano     VARCHAR(40) NOT NULL,      -- liga ao plano de contas
  tipo             VARCHAR(12) NOT NULL,      -- ATIVO, PASSIVO, PATRIMONIO, RECEITA, DESPESA
  saldo_normal     CHAR(1)     NOT NULL,      -- 'D' ou 'C'
  moeda            CHAR(3)     NOT NULL,
  id_cliente       BIGINT      NULL,          -- nulo em conta estrutural
  limite_minimo    BIGINT      NULL DEFAULT 0, -- negativo = crédito concedido; nulo = sem verificação
  -- materializado, derivado e descartável
  saldo_lancado    BIGINT      NOT NULL DEFAULT 0,
  pendente_debito  BIGINT      NOT NULL DEFAULT 0,
  pendente_credito BIGINT      NOT NULL DEFAULT 0,
  versao           BIGINT      NOT NULL DEFAULT 0
);

CREATE TABLE lancamento (
  id               BIGINT PRIMARY KEY,
  chave_reexecucao VARCHAR(100) NOT NULL UNIQUE,
  estado           VARCHAR(10)  NOT NULL,     -- PENDENTE, LANCADO; pendente resolvido: CONFIRMADO, ANULADO, EXPIRADO
  id_pendente      BIGINT NULL REFERENCES lancamento(id), -- resolução aponta para o pendente
  id_corrige       BIGINT NULL REFERENCES lancamento(id), -- estorno aponta para o original
  motivo           VARCHAR(60) NOT NULL,
  data_efetiva     TIMESTAMP NOT NULL,
  data_registro    TIMESTAMP NOT NULL,        -- do servidor
  expira_em        TIMESTAMP NULL
);

CREATE TABLE partida (
  id             BIGINT PRIMARY KEY,
  id_lancamento  BIGINT NOT NULL REFERENCES lancamento(id),
  id_conta       BIGINT NOT NULL REFERENCES conta(id),
  direcao        CHAR(1) NOT NULL CHECK (direcao IN ('D','C')),
  valor          BIGINT  NOT NULL CHECK (valor > 0),
  moeda          CHAR(3) NOT NULL,
  data_efetiva   TIMESTAMP NOT NULL
);
-- Permissões: a aplicação tem INSERT e SELECT em lancamento e partida; sem UPDATE e DELETE.
-- Exceção controlada: a tabela lancamento pode mudar apenas o campo estado de PENDENTE
-- para um estado final, por procedimento específico.
```

Pseudocódigo de gravação com reexecução segura e prevenção de saldo negativo:

```
função lancar(chave, partidas, motivo, data_efetiva):
  validar(len(partidas) >= 2)
  validar(todas as partidas têm valor > 0)
  para cada moeda m: validar(soma(valor das D em m) == soma(valor das C em m))

  iniciar transação
    existente = buscar lancamento por chave
    se existente:
      se mesmo conteúdo: retornar existente
      senão: lançar erro "chave reutilizada com conteúdo diferente"

    contas = bloquear contas das partidas, em ordem crescente de id
    para cada partida p:
      conta = contas[p.id_conta]
      validar(conta.moeda == p.moeda)
      novo_lancado = conta.saldo_lancado + efeito(p, conta.saldo_normal)  // +valor se mesmo lado do saldo normal, senão -valor
      se p reduz saldo e conta.limite_minimo não é nulo:
        disponivel = novo_lancado - pendente_que_reduz(conta)
        validar(disponivel >= conta.limite_minimo)  // senão rejeitar: fundos insuficientes
      conta.saldo_lancado = novo_lancado
      conta.versao += 1

    inserir lancamento(estado = LANCADO)
      // violação da chave única (chamada concorrente): desfazer tudo, reler por chave e
      // responder como no ramo "existente"
    inserir partidas
  confirmar transação
```

Reserva e resolução (dois momentos, três registros):

```
// 1) reservar: lancamento PENDENTE; só altera pendente_debito/pendente_credito
reservar(chave, cliente → conta_retida, valor)

// 2a) confirmar: novo lancamento LANCADO com id_pendente = reserva;
//     move o valor (total ou parte) para saldo_lancado e libera o restante da reserva;
//     na mesma transação o pendente vai de PENDENTE a CONFIRMADO (nunca LANCADO, que o somaria duas vezes)
// 2b) anular: novo registro com id_pendente = reserva; libera a reserva
// 2c) expirar: job cria o registro de expiração quando expira_em passa
```

Exemplo de plano de contas e lançamentos:

```
Contas estruturais: caixa_banco (ATIVO, D), saldo_clientes (PASSIVO, C, controle),
                    receita_taxas (RECEITA, C), despesa_adquirente (DESPESA, D)
Conta por cliente:  cliente_42_BRL (PASSIVO, C)

Depósito de 100,00 com custo de 2,00 pago pelo negócio:
  D caixa_banco          9800   (entra líquido)
  D despesa_adquirente    200
  C cliente_42_BRL      10000
  // soma D = 10000 = soma C

Transferência de 50,00 de cliente 42 para cliente 77:
  D cliente_42_BRL  5000
  C cliente_77_BRL  5000

Saque de 30,00 com tarifa de 1,00:
  D cliente_42_BRL  3000
  C caixa_banco     2900
  C receita_taxas    100

Estorno do depósito anterior (erro de origem):
  D cliente_42_BRL 10000   id_corrige = depósito
  C caixa_banco     9800
  C despesa_adquirente 200  -- invertido: aqui C reduz a despesa
  // atenção: a direção de cada partida é a inversa da original.

Conversão BRL → USD para cliente 42 (câmbio como lançamento entre moedas):
  D cliente_42_BRL      10000   BRL
  C cambio_BRL          10000   BRL
  D cambio_USD           1850   USD
  C cliente_42_USD       1850   USD
  // soma zero por moeda; taxa e arredondamento definidos fora deste tópico
```

Consultas de invariante:

```sql
-- soma zero global por moeda
SELECT moeda,
       SUM(CASE direcao WHEN 'D' THEN valor ELSE -valor END) AS total
FROM partida GROUP BY moeda HAVING SUM(CASE direcao WHEN 'D' THEN valor ELSE -valor END) <> 0;

-- soma zero por lançamento
SELECT id_lancamento, moeda
FROM partida GROUP BY id_lancamento, moeda
HAVING SUM(CASE direcao WHEN 'D' THEN valor ELSE -valor END) <> 0;

-- materializado confere com derivado (conta de saldo normal credor)
SELECT c.id
FROM conta c
LEFT JOIN (SELECT id_conta,
                  SUM(CASE direcao WHEN 'C' THEN valor ELSE -valor END) AS saldo
           FROM partida p JOIN lancamento l ON l.id = p.id_lancamento
           WHERE l.estado = 'LANCADO' GROUP BY id_conta) s ON s.id_conta = c.id
WHERE c.saldo_normal = 'C' AND c.saldo_lancado <> COALESCE(s.saldo, 0);
```

## Referências

**Livros**

- Martin Fowler, *Analysis Patterns: Reusable Object Models*, capítulo 6 (Accounting, "Account", "Accounting Entry", "Posting Rule", "Accounting Transaction") (não aberto: citado por conhecimento consolidado). Confirmado pelas versões publicadas pelo autor no site, listadas abaixo — embasa: modelo de conta, lançamento e partida, soma zero, ajustes (estorno, substituição, diferença), regras de lançamento a partir de eventos, datas de ocorrência e de registro.
- Martin Fowler, *Analysis Patterns* — capítulo de contabilidade, versão em PDF publicada pelo autor — https://martinfowler.com/apsupp/accounting.pdf — embasa: índice do capítulo (Event, Accounting Entry, Posting Rule, Account, Accounting Transaction de duas e múltiplas pernas, Reversal, Replacement e Difference Adjustment, Effectivity Dates); o PDF veio comprimido e só o índice foi legível.

**Artigos/papers**

- Martin Fowler, *Accounting Narrative* (catálogo de padrões) — https://martinfowler.com/eaaDev/AccountingNarrative.html — embasa: Accounting Entry, Accounting Transaction e Reversal Adjustment (mantém o errado e lança o oposto), saldo como soma das entradas.
- Martin Fowler, *Accounting Transaction* — https://martinfowler.com/eaaDev/AccountingTransaction.html — embasa: transação só pode ser postada com soma zero, duas e múltiplas pernas, entradas imutáveis, começar com duas pernas.
- Martin Kleppmann, *Accounting for Computer Scientists* — https://martin.kleppmann.com/2011/03/07/accounting-for-computer-scientists.html — embasa: contas como nós e transações como arestas, soma de todos os saldos zero como verificação, classificação dos tipos de conta, saldo como soma de entradas e saídas, lucro diferente de caixa.

**Blogs**

- Modern Treasury, *Accounting for Developers, Part I* — https://www.moderntreasury.com/journal/accounting-for-developers-part-i — embasa: razão como registro com data de eventos monetários, saldo normal devedor e credor, tabela de efeito de débito e crédito por tipo de conta, recomendação de transações imutáveis com saldo calculado.
- Modern Treasury, *Accounting for Developers, Part II* — https://www.moderntreasury.com/journal/accounting-for-developers-part-ii — embasa: esquema de contas, transações e entradas, conta de carteira de cliente com saldo credor, soma de débitos igual a soma de créditos por transação.
- Modern Treasury, *How to Scale a Ledger, Part I* — https://www.moderntreasury.com/journal/how-to-scale-a-ledger-part-i — embasa: conceitos de conta, transação e entrada; razão registra toda alteração e o dinheiro não pode ser gasto duas vezes em escrita paralela.
- Modern Treasury, *How to Scale a Ledger, Part II* — https://www.moderntreasury.com/journal/how-to-scale-a-ledger-part-ii — embasa: saldos lançado, pendente e disponível, saldo nunca alterado diretamente, entradas imutáveis, cinco campos de saldo para cálculo sob demanda; fonte da posição minoritária de descartar pendentes em vez de estornar.
- Modern Treasury, *How to Scale a Ledger, Part III* — https://www.moderntreasury.com/journal/how-to-scale-a-ledger-part-iii — embasa: estados pendente, lançado e arquivado; transação postada não muda; API cria transações e não entradas isoladas.
- Square Engineering, *Books: an immutable double-entry accounting database service* — https://developer.squareup.com/blog/books-an-immutable-double-entry-accounting-database-service/ — embasa: tabelas de contas, lançamentos e partidas só de inserção, soma zero por lançamento, convenção débito positivo e crédito negativo, saldo guardado por conta com versão monotônica, correção por novo lançamento compensatório, razão como trilha de auditoria. Regras de concorrência, bloqueio ordenado, fragmentação de contas e reexecução segura usam conhecimento consolidado de engenharia de ledgers e de bancos de dados, não extraído integralmente das páginas acima.

**Sites/guias de referência**

- Documentação de modelagem de dados do TigerBeetle — https://docs.tigerbeetle.com/coding/data-modeling/ — embasa: conta e transferência com débito e crédito acumulados, saldo calculado como débitos menos créditos (ou o inverso), restrições de saldo não negativo, ledger por moeda ou por cliente, campo de data real do evento separado do timestamp do sistema, identificador único como chave de reexecução, código de motivo.
- Documentação de transferências em duas fases do TigerBeetle — https://docs.tigerbeetle.com/coding/two-phase-transfers/ — embasa: reserva pendente, confirmação total ou parcial, anulação e expiração por prazo, resolução por novo registro que referencia o pendente, verificação de saldo já na criação da reserva, impossibilidade de resolver duas vezes.
