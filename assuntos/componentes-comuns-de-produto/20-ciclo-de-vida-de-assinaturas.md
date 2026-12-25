---
assunto: componentes-comuns-de-produto
topico: ciclo-de-vida-de-assinaturas
resumo: "Máquina de estados da assinatura recorrente, âncora de cobrança, troca de plano com cálculo proporcional, cancelamento, pausa, carência e alinhamento entre estado de cobrança e acesso ao produto."
quando_ler: "ao modelar assinaturas recorrentes, trocas de plano, cancelamento, pausa ou ao decidir quem é a fonte da verdade entre o produto e um provedor de cobrança externo"
relacionados: [componentes-comuns-de-produto/01-fundamentos-de-componentes-de-produto, componentes-comuns-de-produto/18-razao-contabil-de-partidas-dobradas, componentes-comuns-de-produto/19-catalogo-precos-e-entitlements, componentes-comuns-de-produto/21-faturamento-e-documentos-de-cobranca, componentes-comuns-de-produto/22-coleta-de-pagamentos-e-inadimplencia, componentes-comuns-de-produto/23-cobranca-por-uso-e-medicao, componentes-comuns-de-produto/24-conciliacao-financeira-e-reconhecimento-de-receita]
---
# Ciclo de vida de assinaturas

## Conceitos

**Assinatura** é o contrato recorrente entre um cliente (ou conta pagadora) e o produto: um conjunto de itens (plano, quantidade, complementos) cobrados a cada período, com um estado que determina se o cliente é cobrado e se tem acesso. O catálogo e os preços vêm de [19-catalogo-precos-e-entitlements](./19-catalogo-precos-e-entitlements.md); a assinatura é a instância viva que referencia esses itens.

**Três eixos independentes.** O erro mais comum é fundir tudo em um único campo `status`. Modele separadamente:

| Eixo | Pergunta que responde | Quem escreve |
|---|---|---|
| Estado de ciclo de vida (contrato) | A assinatura existe, terminou, está em teste? | Transições explícitas (usuário, operador, relógio) |
| Estado de cobrança (inadimplência) | O último ciclo foi pago? | Resultado da coleta de pagamento ([22](./22-coleta-de-pagamentos-e-inadimplencia.md)) |
| Direito de acesso (entitlement) | O cliente pode usar o recurso X agora? | Função derivada dos dois eixos acima, mais política |

Alguns sistemas colapsam os dois primeiros em um só campo; funciona se as transições forem documentadas, mas o acesso continua sendo uma projeção separada.

**Estados canônicos.**

| Estado | Significado | Gera fatura? | Cobra? | Acesso padrão |
|---|---|---|---|---|
| `pendente` (incompleta) | Criada, primeiro pagamento ainda não confirmado | Sim (primeira) | Aguardando | Não |
| `pendente_expirada` | Primeiro pagamento não ocorreu na janela; terminal | Não | Não | Não |
| `em_teste` | Período sem cobrança antes do primeiro ciclo pago | Não (ou fatura zerada) | Não | Sim |
| `ativa` | Em dia | Sim | Sim | Sim |
| `em_atraso` | Cobrança do ciclo falhou; retentativas em curso | Sim | Retentativas | Sim, durante a carência |
| `nao_paga` (suspensa por inadimplência) | Retentativas esgotadas, contrato ainda aberto | Sim (rascunho ou sem cobrança) | Não | Não |
| `pausada` | Suspensão deliberada, com retomada | Não | Não | Depende do tipo de pausa |
| `cancelada` | Encerrada; terminal | Não | Não | Não (no cancelamento ao término, o acesso até o fim do período ocorre ainda em `ativa`, com `cancela_em`) |
| `expirada` | Terminou por prazo contratado (termo fixo) | Não | Não | Não |

`cancelada` e `expirada` são terminais: reativar cria uma assinatura nova (ou uma nova "geração" ligada à anterior), nunca ressuscita a linha antiga. Cancelamento agendado **não é um estado**: é um atributo (`cancela_em`) de uma assinatura que continua `ativa` até a data.

**Quem dispara cada transição.**

| Transição | Disparador |
|---|---|
| criada → `pendente` / `em_teste` / `ativa` | Ação do cliente ou operador, conforme haja teste e pagamento imediato |
| `pendente` → `ativa` | Confirmação do primeiro pagamento |
| `pendente` → `pendente_expirada` | Relógio (fim da janela) |
| `em_teste` → `ativa` | Relógio (fim do teste) com pagamento aprovado; sem meio de pagamento: `pausada` ou `cancelada`, conforme política |
| `ativa` → `em_atraso` | Falha de cobrança de renovação |
| `em_atraso` → `ativa` | Pagamento da fatura pendente |
| `em_atraso` → `nao_paga` / `cancelada` | Relógio: retentativas esgotadas; a política escolhe o destino |
| `ativa` → `pausada` → `ativa` | Ação do cliente/operador; retomada manual ou por data |
| `ativa` → `cancelada` | Cliente/operador (imediato) ou relógio (cancelamento ao término) |
| `ativa` → `expirada` | Relógio (fim do termo) |

**Âncora de cobrança e períodos.** A **âncora** (billing cycle anchor) é o ponto de referência a partir do qual todos os períodos futuros são calculados: define o dia da semana (intervalo semanal), o dia do mês (mensal) e o mês e dia (anual). Um **período** é o intervalo `[inicio, fim)` coberto por uma fatura, determinado por intervalo recorrente (unidade + contagem) e âncora. O primeiro período pode ser **parcial** (da criação até a primeira data alinhada) e é cobrado proporcionalmente, gratuito ou absorvido por um teste, por decisão de política.

**Cálculo proporcional (proration).** Ajusta a cobrança quando algo que muda o valor do período corrente acontece no meio dele: troca de plano, mudança de quantidade, item adicionado ou removido, reset de âncora, cancelamento no meio do período. Cada mudança produz duas linhas: um **crédito** pelo tempo não usado ao preço antigo e um **débito** pelo tempo restante ao preço novo. Só se aplica a cobrança **antecipada** de valor fixo; cobrança por uso é medida e faturada por segmento ([23-cobranca-por-uso-e-medicao](./23-cobranca-por-uso-e-medicao.md)).

**Fonte da verdade.** Quando existe um provedor de cobrança externo, há dois modelos legítimos: (a) o provedor é dono do estado da assinatura e o produto mantém uma cópia derivada; (b) o produto é dono do estado e usa o provedor só para cobrar. As regras abaixo tratam os dois.

## Regras

1. **DEVE** modelar contrato, cobrança e acesso como eixos separados e derivar o acesso por uma função pura `acesso(estado, atributos, política, agora)`. Porque: um único campo de status força toda regra de negócio de acesso a virar exceção dentro da máquina de estados.
2. **DEVE** implementar as transições como tabela explícita `(estado, evento) → (estado novo, efeitos)` e rejeitar transição não listada. Porque: transições implícitas espalhadas por handlers geram estados impossíveis (cancelada que volta a cobrar). A técnica de código está em [../design-de-codigo/](../design-de-codigo/).
3. **DEVE** tratar `cancelada` e `expirada` como terminais; reativar cria nova assinatura referenciando a anterior. Porque: reabrir linha terminal corrompe histórico de faturas, métricas e reconhecimento de receita.
4. **DEVE** persistir a **âncora** como dado (dia, hora, fuso, regra de fim de mês) e calcular cada período a partir dela, nunca a partir do fim do período anterior. Porque: encadear datas faz o dia derivar (31 jan → 28 fev → 28 mar) e jamais volta a 31.
5. **DEVE** definir regra explícita para dia da âncora inexistente no mês de destino (29, 30, 31): usar o **último dia do mês** naquele ciclo e **manter a âncora original** para os seguintes. Porque: é a convenção dominante e a única que preserva previsibilidade de data para o cliente. Anos bissextos e intervalos anuais com 29 de fevereiro seguem a mesma regra.
6. **DEVE** persistir períodos em UTC com o fuso de referência da assinatura registrado, e decidir se cada período é calendário (mês real de 28 a 31 dias) ou fixo (30 dias). Porque: a escolha altera todo cálculo proporcional; aritmética de calendário em si está em [../tempo-dinheiro-e-identificadores/](../tempo-dinheiro-e-identificadores/).
7. **DEVE** calcular o proporcional sobre o **preço efetivamente cobrado** no período (já com desconto), não sobre o preço de tabela, e registrar crédito e débito como linhas separadas e rastreáveis (o crédito aponta para a linha que o originou). Porque: credito sobre preço de tabela gera dinheiro devolvido que nunca foi pago.
8. **DEVE** usar aritmética inteira em menor unidade monetária, com política de arredondamento única e documentada (por linha, não no total) e garantir que `crédito + débito` de uma troca fecha com o total da fatura. Porque: diferenças de centavos viram divergência de conciliação em escala ([24](./24-conciliacao-financeira-e-reconhecimento-de-receita.md)).
9. **DEVE** exibir ao cliente uma **prévia** do valor da mudança e fixar o instante de cálculo (`data_proporcional`) para reaplicar exatamente o mesmo valor na confirmação. Porque: com granularidade de segundos o valor muda entre a prévia e a aplicação.
10. **DEVE** tratar upgrade como imediato e downgrade como efetivo no fim do período, salvo decisão de produto em contrário; comparar planos por valor normalizado para base anual quando os intervalos diferem. Porque: no downgrade o cliente já pagou pelo nível superior e o fim do período dispensa crédito; no upgrade, adiar é perder receita e frustrar quem quer o recurso agora.
11. **DEVE** representar mudanças futuras (downgrade, fim de teste, troca de preço agendada, cancelamento no fim do período) como **agendamento persistido** (fases com data de início e fim) e não como cron ad hoc. Porque: o agendamento precisa ser consultável, cancelável e visível na prévia da próxima fatura. O motor que dispara o relógio está em [../mensageria-e-processamento-assincrono/](../mensageria-e-processamento-assincrono/).
12. **DEVE** tornar toda transição disparada pelo relógio **idempotente** e reentrante, identificada por `(assinatura, tipo, período)`. Porque: o job que renova duas vezes cobra duas vezes.
13. **DEVE** registrar cada mudança de estado com causa, ator, instante efetivo e instante de registro (`efetivo_em`, `registrado_em`). Porque: auditoria, suporte e correção retroativa dependem de saber quando a mudança valeu e quando foi conhecida.
14. **DEVE** manter acesso até o fim do período pago quando o cancelamento é ao término, e permitir **desfazer** o cancelamento agendado até a data. Porque: é a promessa feita ao cliente e a principal alavanca de retenção.
15. **DEVE** definir a **política de carência** (quantos dias ou retentativas em `em_atraso` mantêm acesso) como configuração por plano/segmento, não constante no código, e revogar o acesso no estado `nao_paga`. Porque: carência é decisão comercial e muda com frequência.
16. **DEVE** distinguir dois tipos de pausa e nomeá-los: **pausar cobrança** (mantém acesso, gera fatura em rascunho, anulada ou incobrável, usada como carência comercial) e **suspender assinatura** (suspende acesso e faturamento). Porque: o mesmo verbo "pausar" com dois comportamentos é fonte recorrente de cobrança indevida e acesso indevido.
17. **DEVE**, ao reativar uma assinatura `nao_paga` ou `em_atraso`, definir se faturas vencidas continuam bloqueando o retorno a `ativa` (regra "todas as faturas pendentes") ou se basta a mais recente estar liquidada. Porque: a escolha determina se um cliente pode voltar a ter acesso sem quitar dívida antiga.
18. **DEVE**, com provedor externo, escolher um único dono do estado e documentá-lo; o outro lado só mantém cópia derivada, versionada e reconciliável. Porque: dois escritores para o mesmo campo garantem divergência. Consumo de eventos do provedor está em [../integracao-e-legado/](../integracao-e-legado/).
19. **DEVE**, ao manter cópia do estado do provedor, tratar o evento como gatilho e buscar o estado atual da assinatura antes de aplicar, gravando "evento visto" e mudança de estado na mesma transação e impedindo que leitura mais antiga sobrescreva a mais nova. Comparar versões só se o provedor fornece versão que cresce a cada mudança; instante do evento não serve, porque dois eventos do mesmo segundo empatam. **DEVE** também reconciliar periodicamente por varredura que compara o estado. Porque: eventos chegam duplicados, atrasados e fora de ordem, e eventos perdidos nunca se corrigem sozinhos.
20. **DEVERIA** conceder acesso a partir do **direito de acesso derivado e persistido localmente** (atualizado ao processar os eventos), não por consulta síncrona ao provedor a cada requisição. Porque: acoplar disponibilidade do produto à do provedor e pagar latência em todo acesso.
21. **DEVERIA** gerar assinatura de forma a que a primeira cobrança só libere acesso após confirmação, exceto quando o meio de pagamento tem confirmação adiada; nesse caso, conceder acesso provisório com revogação automática se o pagamento falhar. Porque: boleto, débito em conta e similares confirmam horas ou dias depois.
22. **DEVERIA** lançar toda movimentação financeira da assinatura (fatura, crédito proporcional, pagamento, estorno) no razão de partidas dobradas e nunca recalcular saldo a partir do estado da assinatura. Porque: a assinatura diz o que **deve** ser cobrado; o razão registra o que **foi** lançado ([18-razao-contabil-de-partidas-dobradas](./18-razao-contabil-de-partidas-dobradas.md)).
23. **DEVERIA** limitar a frequência de mudanças de plano por período ou exigir `proporcional = nenhum` em reversões imediatas. Porque: sem isso, alternar upgrade e downgrade explora arredondamentos e gera ruído de faturas.
24. **EVITAR** usar a data do fim do período anterior como início do próximo para calcular âncora, e EVITAR somar `30 dias` para "um mês". Porque: ambos desalinham o dia de cobrança e geram faturas em dias aleatórios.
25. **EVITAR** apagar ou editar assinaturas e períodos passados para "corrigir" cobrança; emitir ajuste (crédito ou débito) e nova versão. Porque: histórico imutável é pré-requisito de auditoria e conciliação ([../ciclo-de-vida-dos-dados/](../ciclo-de-vida-dos-dados/)).
26. **EVITAR** acoplar o ciclo de vida da assinatura ao do tenant ou conta; a conta pode ter várias assinaturas e sobrevive a elas. Porque: encerramento de tenant é processo próprio ([../multi-tenancy/](../multi-tenancy/), [../identidade-e-acesso/](../identidade-e-acesso/)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Troca de plano com valor anual igual ou maior | Aplicar imediatamente; crédito do tempo não usado + débito do restante no novo plano | Agendar para o fim do período; sem proporcional |
| Produto quer reduzir fricção no upgrade | Cobrar a diferença já (fatura imediata) | Acumular proporcional na próxima fatura |
| Cliente pediu downgrade e quer acesso menor já | Aplicar imediato com crédito (decisão explícita de produto) | Manter plano até o fim do período |
| Cobrança antecipada, troca mid-período | Crédito por tempo não usado sobre o último valor pago + débito do restante, como linhas de fatura nova (critério de linha ou nota de crédito em [21](./21-faturamento-e-documentos-de-cobranca.md)) | Cobrança em atraso: faturar segmento antigo na troca e segmento novo no fim |
| Há fatura aberta do período corrente na troca | Desligar proporcional e cobrar a diferença por fatura avulsa, ou resetar âncora com cobrança imediata | Calcular normalmente (aceitar crédito sobre período ainda não pago) |
| Dia de âncora 29 a 31 | Último dia do mês no ciclo curto; âncora original mantida | Regra fixa de dia 28 (exige comunicar ao cliente) |
| Cobrança alinhada a um dia do calendário (todos no dia 1) | Primeiro período parcial proporcional ou gratuito | Âncora = data de assinatura (aniversário) |
| Teste gratuito sem meio de pagamento | No fim do teste: `pausada` (retomável) ou `cancelada` por política | Cobrar automaticamente se há meio de pagamento |
| Cliente quer parar de pagar mas voltar depois | Pausa (suspender assinatura) com data de retomada opcional | Cancelar e criar nova assinatura |
| Operador quer dar prazo a inadimplente | Pausar cobrança mantendo acesso, faturas em rascunho/anuladas | Estender carência configurada |
| Retentativas esgotadas | Ir para `nao_paga` (reversível pagando) se quer recuperar receita | `cancelada` se quer limpar a base |
| Cancelamento no meio do período | Ao término (padrão): sem crédito, acesso até o fim | Imediato com crédito proporcional ou reembolso, como política; no prazo legal de arrependimento, reembolso integral ([22](./22-coleta-de-pagamentos-e-inadimplencia.md)) |
| Provedor externo cobra e fatura | Provedor dono do estado de cobrança; produto dono do direito de acesso derivado | Produto dono de tudo e provedor só captura pagamento |
| Cliente consegue mudar plano no produto e no portal do provedor | Um só caminho de escrita, o outro redireciona | Aceitar eventos do provedor como autoritativos para o estado de cobrança |
| Intervalos diferentes (mensal para anual) | Resetar âncora para o agora, creditar o tempo não usado pelo valor pago | Manter âncora e prorratear só dentro do intervalo comum |

> Nota (posição minoritária): alguns sistemas usam proporcional por dia inteiro, ou por mês de 30 dias fixos, para valores previsíveis ao cliente e simples de explicar; a posição dominante em plataformas de cobrança é calcular ao segundo sobre o período real. Escolha uma granularidade, documente-a e aplique a mesma ao crédito e ao débito.

> Nota (posição minoritária): parte da literatura de produto aconselha não prorratear downgrades nem emitir reembolso e tratar a diferença como crédito de conta. Funciona bem para B2B com faturamento mensal; não vale onde a lei de consumo obriga a devolver o valor: no Brasil, quem contrata a distância pode desistir em 7 dias e recebe de volta tudo o que pagou.

## Checklist

**Ao planejar**

- [ ] Estados de contrato, cobrança e acesso definidos como eixos separados, com tabela de transições e disparadores
- [ ] Estados terminais definidos e reativação modelada como nova assinatura
- [ ] Âncora, intervalo, fuso e regra de fim de mês persistidos; primeiro período parcial decidido (cobrar, gratuito, ou absorvido por teste)
- [ ] Política de upgrade, downgrade, mudança de quantidade e item adicionado definida (imediato ou fim do período; com ou sem proporcional)
- [ ] Granularidade e base de cálculo do proporcional (segundo, dia; calendário ou 30 dias) escolhidas e documentadas
- [ ] Regra de arredondamento e de fechamento do total da fatura
- [ ] Política de carência, retentativas e destino final (`nao_paga` ou `cancelada`) como configuração
- [ ] Tipos de pausa distintos e nomeados
- [ ] Dono do estado (produto ou provedor) decidido; fluxo de reconciliação definido
- [ ] Agendamento de mudanças futuras como entidade persistida
- [ ] Mapeamento estado → acesso por recurso (não por assinatura inteira, quando houver add-ons)

**Ao revisar**

- [ ] Nenhuma transição fora da tabela é possível pela API ou por job
- [ ] Todo job de renovação, fim de teste e fim de carência é idempotente
- [ ] Dia 31, 30, 29 de fevereiro e ano bissexto testados com datas reais
- [ ] Troca de plano testada com: desconto ativo, fatura aberta, trial, duas mudanças no mesmo período, moeda com zero casas decimais
- [ ] Prévia e aplicação usam o mesmo instante de cálculo
- [ ] Crédito proporcional referencia a linha de origem
- [ ] Acesso lido de projeção local; revogado em `nao_paga`, `pendente_expirada`, terminais
- [ ] Eventos do provedor: duplicados, fora de ordem e atrasados não regridem o estado
- [ ] Cancelamento agendado pode ser desfeito e é mostrado ao cliente
- [ ] Linhas de ajuste chegam ao razão e fecham na conciliação

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Um campo `status` com 15 valores misturando contrato, pagamento e acesso | Separar os eixos; derivar acesso por função |
| Cliente com assinatura mensal de 31 passa a ser cobrado no dia 28 para sempre | Calcular período a partir da âncora persistida |
| Próxima data = `agora + 30 dias` | Usar aritmética de calendário com âncora |
| Cobrança duplicada após reexecução do job | Chave de idempotência por `(assinatura, tipo, período)` |
| Cliente em downgrade recebe crédito sobre valor nunca pago | Crédito sobre o último preço efetivamente cobrado, ou desligar proporcional com fatura aberta |
| Valor da prévia diferente do valor cobrado | Fixar `data_proporcional` na prévia e reaplicar |
| Total da fatura difere por centavos da soma das linhas | Arredondar por linha e fazer o total ser a soma das linhas |
| Assinatura `cancelada` volta a `ativa` | Criar nova assinatura vinculada |
| "Pausa" que ora mantém acesso, ora não | Dois nomes e dois comportamentos documentados |
| Acesso revogado no primeiro erro de cartão | Carência configurada em `em_atraso`; revogar só em `nao_paga` |
| Acesso depende de chamada síncrona ao provedor | Projeção local de direitos atualizada por eventos e reconciliação |
| Estado local e do provedor discordam após semanas | Um dono do estado + reconciliação periódica por varredura |
| Evento antigo do provedor sobrescreve estado novo | Comparar versão/instante antes de aplicar |
| Cancelamento "ao término" já corta acesso | Acesso até `fim_do_periodo`; só encerra no relógio |
| Mudança de plano via portal do provedor e via produto geram duas assinaturas | Caminho único de escrita; alinhar com identidade externa da assinatura |
| Operador edita linha de assinatura para "consertar" | Ajuste versionado e trilha de auditoria ([../ciclo-de-vida-dos-dados/](../ciclo-de-vida-dos-dados/)) |
| Mudanças agendadas sobrescritas por alterações diretas na assinatura | Se há agendamento ativo, alterações passam por ele |

## Exemplo agnóstico

Tabela de transições (extrato):

```text
(ativa,      renovacao_falhou)      -> em_atraso   efeitos: notificar, iniciar retentativas, iniciar carencia
(em_atraso,  pagamento_confirmado)  -> ativa       efeitos: encerrar carencia, restaurar acesso
(em_atraso,  retentativas_esgotadas)-> destino_configurado(nao_paga|cancelada)
(ativa,      cancelar(ao_termo))    -> ativa       efeitos: cancela_em = fim_do_periodo
(ativa,      cancelar(imediato))    -> cancelada   efeitos: fim = agora; credito conforme politica
(cancelada,  qualquer)              -> ERRO        (terminal)
```

Âncora e períodos (mensal, âncora no dia 31):

```text
periodo_n.inicio = fixar_dia(anchor_dia, adicionar_meses(anchor_mes_base, n))
fixar_dia(d, mes) = min(d, ultimo_dia(mes))

anchor_dia = 31:   31/jan -> 28/fev (ou 29) -> 31/mar -> 30/abr -> 31/mai ...
                   (n é contado a partir da âncora; nunca do período anterior)
```

Cálculo proporcional de upgrade imediato (cobrança antecipada, mensal, calendário):

```text
periodo = [01/mar, 01/abr)  segundos_total = fim - inicio, em instantes
                            = 31 * 86400 neste fuso, sem horário de verão
troca em 16/mar 00:00 (data_proporcional)  segundos_restantes = fim - troca = 16 * 86400

preco_antigo_pago = 100.00   preco_novo = 200.00   (após descontos aplicados)

credito = -arredondar(preco_antigo_pago * segundos_restantes / segundos_total)
debito  = +arredondar(preco_novo        * segundos_restantes / segundos_total)

credito = -51.61     (100 * 16/31)
debito  = +103.23    (200 * 16/31)
total_a_cobrar_agora = 51.62      (fatura imediata, ou pendente na próxima fatura)
```

Duas mudanças no mesmo período: segmentar o período por instante de mudança e calcular cada segmento com o preço vigente nele; nunca comparar apenas "antigo" e "novo".

Direito de acesso derivado:

```text
funcao acesso(assinatura, recurso, agora):
  se assinatura.estado em {ativa, em_teste}:            devolver recurso in assinatura.itens
  se assinatura.estado == em_atraso:                    devolver agora < assinatura.fim_da_carencia e recurso in itens
  se assinatura.estado == pausada:                      devolver assinatura.tipo_pausa == so_cobranca e recurso in itens
  se assinatura.estado == pendente:                     devolver agora < assinatura.acesso_provisorio_ate e recurso in itens
                                                        # nulo = sem acesso; só para meio de confirmação adiada
  devolver falso
```

Reconciliação com provedor externo (produto dono do direito de acesso; provedor dono do estado de cobrança):

```text
ao_receber(evento):
  se evento.id em eventos_vistos: retornar            # atalho; quem garante é a unicidade abaixo
  sincronizar(evento.assinatura_externa, evento.id)
  confirmar o recebimento só depois disso             # queda antes: o provedor reentrega

sincronizar(id_externo, evento_id):
  senha = incrementar e gravar assinatura_local.ultima_senha     # antes da leitura, atômico
  remoto = consultar_provedor(id_externo)             # o evento é gatilho; o estado vem da consulta
  em transação:
    se evento_id: inserir em eventos_vistos (id único); violação: desfazer e retornar
    UPDATE assinatura_local SET estado_cobranca = mapear(remoto.estado), senha_aplicada = :senha
     WHERE id_externo = :id_externo AND senha_aplicada < :senha  # leitura mais velha não sobrescreve
    se afetou 1: recalcular_direitos(assinatura_local)

a_cada_N_horas: para cada assinatura com mudanca recente ou em estados nao terminais:
  sincronizar(id_externo, evento_id = nulo)           # compara estado, não versão; registrar divergência
```

## Referências

**Livros**

- Tien Tzuo e Gabe Weisert, *Subscribed: Why the Subscription Model Will Be Your Company's Future and What to Do About It* (Portfolio, 2018), caps. sobre o relacionamento com o assinante e o sistema de cobrança como núcleo do negócio — (não aberto: citado por conhecimento consolidado; o conteúdo não foi acessado e a obra só foi localizada em páginas de catálogo e resenhas fechadas) — embasa: a assinatura como relação contínua com o cliente (e não transação), motivando modelar contrato, cobrança e acesso como eixos separados e planos mutáveis ao longo do tempo. As regras técnicas deste tópico estão confirmadas pelas fontes abertas abaixo.

**Artigos/papers**

- Sem artigo acadêmico aberto consultado; os modelos de referência abaixo cobrem a técnica.

**Blogs**

- Lago, "Proration in SaaS billing" — https://getlago.com/blog/proration-saas-billing — embasa: fórmula de proporcional (diferença de preço × tempo restante / tempo total), cobrança antecipada versus em atraso, armadilhas (várias mudanças no período, descontos, uso, fuso, reconhecimento de receita) e a recomendação de tratar proporcional como máquina de estados dependente de estado e evento.

**Sites/guias de referência**

- Stripe, "Receive Stripe events in your webhook endpoint" — https://docs.stripe.com/webhooks — embasa: a ordem de entrega dos eventos não é garantida, o destino não deve depender dela e pode buscar o objeto atual pela API; identificadores de evento servem para achar repetições.
- Brasil, Lei 8.078/1990 (Código de Defesa do Consumidor), art. 49 — https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm — embasa: desistência em 7 dias em contratação fora do estabelecimento comercial, com devolução dos valores pagos.
- Stripe, "Como funcionam as assinaturas" — https://docs.stripe.com/billing/subscriptions/overview — embasa: estados (`trialing`, `active`, `incomplete`, `incomplete_expired`, `past_due`, `unpaid`, `canceled`, `paused`), transições e disparadores, janela de pagamento inicial, resolução do estado por fatura mais recente versus todas as faturas, revogação do acesso em `unpaid`, pagamentos de confirmação adiada.
- Stripe, "Cobranças proporcionais" — https://docs.stripe.com/billing/subscriptions/prorations — embasa: crédito e débito por troca, gatilhos e não gatilhos de proporcional, granularidade por segundo, desconto no cálculo, prévia com data fixa de proporcional, risco de crédito sobre faturas não pagas e as opções `create_prorations` / `always_invoice` / `none`.
- Stripe, "Definir a data de renovação de faturamento da assinatura" — https://docs.stripe.com/billing/subscriptions/billing-cycle — embasa: âncora do ciclo, dia 31 resolvido para o último dia de cada mês, âncora anual com mês e dia, primeiro período parcial, reset de âncora, teste combinado com âncora.
- Stripe, "Cancelar assinaturas" — https://docs.stripe.com/billing/subscriptions/cancel — embasa: cancelamento imediato, ao fim do período e em data personalizada, desfazer cancelamento agendado, estado terminal sem reativação, cancelamento automático por contestação e tratamento de itens pendentes.
- Stripe, "Suspender cobrança de pagamentos" — https://docs.stripe.com/billing/subscriptions/pause-payment — embasa: pausa de cobrança que mantém assinatura ativa e acesso, destino das faturas durante a pausa (rascunho, incobrável, anulada), retomada por data.
- Stripe, "Cronogramas de assinatura" — https://docs.stripe.com/billing/subscriptions/subscription-schedules — embasa: mudanças agendadas em fases sequenciais, comportamento de proporcional por transição de fase, conflito entre alterações diretas e cronograma vinculado.
- Kill Bill, "Subscription guide" — https://docs.killbill.io/latest/userguide_subscription.html — embasa: separação entre visão de direito de acesso e visão de cobrança, políticas de cancelamento (término de período ou imediato) e de troca de plano, alinhamento de cobrança (conta, assinatura, pacote), BCD com recuo ao fim do mês, pausa e retomada.
- Kill Bill, "Plan alignment" — https://docs.killbill.io/latest/plan_alignment — embasa: realinhamento de fases do plano ao iniciar ou trocar de plano (início da assinatura versus data da troca) e fase-alvo.
- Lago, "Upgrades and downgrades" — https://getlago.com/docs/guide/subscriptions/upgrades-downgrades.md — embasa: comparação de planos em base anual, upgrade imediato e downgrade no fim do período com plano pendente, crédito por dias não usados na cobrança antecipada e duas faturas na cobrança em atraso.
