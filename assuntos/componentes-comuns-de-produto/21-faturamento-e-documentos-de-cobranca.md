---
assunto: componentes-comuns-de-produto
topico: faturamento-e-documentos-de-cobranca
resumo: "Como gerar, finalizar, numerar, corrigir e tributar faturas: documento imutável após emissão, numeração sequencial transacional, correção por nota de crédito, snapshot de dados cadastrais e ciclo de faturamento em lote idempotente."
quando_ler: "ao projetar a geração de faturas, a numeração de documentos de cobrança, o ciclo de faturamento em lote, o cálculo de impostos ou o fluxo de correção de cobranças erradas"
relacionados: [componentes-comuns-de-produto/18-razao-contabil-de-partidas-dobradas, componentes-comuns-de-produto/19-catalogo-precos-e-entitlements, componentes-comuns-de-produto/20-ciclo-de-vida-de-assinaturas, componentes-comuns-de-produto/22-coleta-de-pagamentos-e-inadimplencia, componentes-comuns-de-produto/23-cobranca-por-uso-e-medicao, componentes-comuns-de-produto/24-conciliacao-financeira-e-reconhecimento-de-receita, tempo-dinheiro-e-identificadores, ciclo-de-vida-dos-dados, mensageria-e-processamento-assincrono]
---
# Faturamento: faturas, notas de crédito e impostos

## Conceitos

**Fatura** é o documento que registra, perante o cliente e perante o fisco, o que foi cobrado, de quem, de quem para quem, por quê, quando e com quais impostos. Não é uma "visão" de assinatura ou de consumo: é um **registro de fato**, produzido uma vez, que passa a ser a fonte da verdade sobre aquela cobrança. Assinaturas ([20](./20-ciclo-de-vida-de-assinaturas.md)), preços ([19](./19-catalogo-precos-e-entitlements.md)) e uso medido ([23](./23-cobranca-por-uso-e-medicao.md)) alimentam a fatura; o razão contábil ([18](./18-razao-contabil-de-partidas-dobradas.md)) registra seu efeito financeiro; a coleta ([22](./22-coleta-de-pagamentos-e-inadimplencia.md)) a liquida.

Modelo mental: **o faturamento é um pipeline de três estágios com fronteiras duras.**

1. **Cálculo (volátil)**: o motor lê assinaturas, preços, uso e descontos e produz linhas candidatas. Pode ser refeito à vontade, é pré-visualizável e não tem efeito colateral.
2. **Rascunho (editável)**: as linhas ficam persistidas em um documento ainda sem número, sem efeito contábil e sem poder receber pagamento. É a janela para revisão, ajustes manuais e validação (por exemplo, esperar o fechamento de dados de uso).
3. **Finalizado/emitido (imutável)**: o documento recebe número, data de emissão, dados cadastrais congelados e impostos calculados; passa a ter efeito contábil e pode ser cobrado. A partir daqui nada que afete valor, partes ou impostos muda.

**Por que a imutabilidade.** Exigências fiscais costumam determinar que o documento emitido seja retido exatamente como foi emitido; a receita é reconhecida com base nele; o cliente e o auditor precisam ver a mesma coisa hoje e daqui a anos. Editar a fatura emitida destrói a trilha de auditoria e quebra o reconhecimento de receita ([24](./24-conciliacao-financeira-e-reconhecimento-de-receita.md)). Erros são corrigidos **adicionando** documentos, nunca reescrevendo o original.

**Nota de crédito** é um documento de ajuste que referencia explicitamente uma fatura emitida, reduz o valor devido (total ou por linha, com o imposto de cada linha) e pode ser resolvida de três formas: abater o saldo em aberto da fatura, virar **saldo credor** do cliente (consumido em faturas futuras) ou ser devolvida como reembolso ao meio de pagamento original. A nota de débito (ou fatura complementar) faz o inverso quando a cobrança ficou a menor. Em muitos regimes fiscais a nota de crédito é tratada como um documento fiscal com numeração própria ou na mesma série, e deve citar a fatura corrigida.

**Saldo credor** (crédito em conta) é um passivo do vendedor com o cliente: dinheiro ou direito já reconhecido que ainda não foi aplicado. Quando uma fatura calculada ficaria negativa, o excedente vira saldo credor em vez de fatura de valor negativo.

**Numeração sequencial.** Muitos regimes exigem número único, em ordem estritamente crescente dentro de uma série, e tratam lacunas como indício de documento suprimido. Isso é uma exigência de **negócio e legal**, diferente do identificador técnico interno. Sequências nativas de banco de dados não garantem ausência de lacunas porque consomem o valor na alocação, não no commit.

**Snapshot de dados cadastrais.** Nome legal, endereço, identificadores fiscais, regime tributário, condição de isenção e dados do emissor são **copiados** para a fatura na finalização. Referenciar o cadastro vivo faria faturas antigas mudarem quando o cliente muda de endereço.

**Ciclo de faturamento (billing run)** é a execução, em lote e periódica, que seleciona o que deve ser cobrado em uma janela e gera as faturas. É um job longo, parcialmente falível, e por isso precisa ser **idempotente por construção**.

**Antecipado versus postecipado.** Faturamento antecipado (in advance) cobra o período que vai começar (assinaturas de preço fixo); postecipado (in arrears) cobra o que já foi consumido (uso medido). Uma mesma fatura costuma misturar linhas dos dois tipos: a taxa fixa do próximo período e o uso do período anterior.

Fora do escopo, com ponteiros: arredondamento e distribuição de centavos e identificadores sequenciais em geral em [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/); geração do PDF e de documentos paginados em [16-relatorios](./16-relatorios.md); retenção legal em [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/); regras fiscais de cada país não são cobertas aqui.

## Regras

1. **DEVE** tornar a fatura imutável na finalização (valores, linhas, partes, impostos, moeda, datas, número) e impor isso na camada de persistência (permissões, gatilho ou ausência de caminho de escrita), não só na interface. Porque: a imutabilidade só vale se não puder ser contornada por um script de correção.
2. **DEVE** corrigir faturas emitidas apenas por documentos adicionais (nota de crédito, nota de débito, anulação seguida de reemissão) ligados ao original. Porque: preserva a trilha de auditoria e o reconhecimento de receita.
3. **DEVE** modelar a fatura como máquina de estados explícita: `rascunho → emitida (aberta) → paga`, com saídas `anulada` e `incobrável`; transições inválidas são rejeitadas. Porque: é o que torna as regras de "o que ainda pode mudar" verificáveis.
4. **DEVE** restringir a anulação a faturas sem pagamento efetivado; se já foi paga, a correção é nota de crédito com reembolso ou saldo credor. Porque: anular fatura paga deixa dinheiro sem documento.
5. **DEVE** atribuir o número da fatura **somente na finalização**, dentro da mesma transação que muda o estado para emitida. Rascunhos não têm número fiscal. Porque: número atribuído antes e depois descartado cria lacuna.
6. **DEVE** gerar numeração sem lacunas com um contador por escopo (série, emissor, ano fiscal quando a lei exigir reinício), incrementado na mesma transação que grava a fatura, com restrição de unicidade sobre (escopo, número). Porque: se a transação desfaz, o incremento desfaz junto; a unicidade é a rede de segurança.
7. **DEVE** tratar a sequência nativa do banco como identificador técnico e nunca como número fiscal quando a lei exige ausência de lacunas. Porque: ela pula valores em rollback e em falha.
8. **DEVE** manter o menor trecho possível dentro da transação que trava o contador: calcule linhas, impostos e PDF antes; dentro da transação apenas aloque o número, grave o estado e o registro de saída. Porque: o contador serializa todos os emissores do mesmo escopo.
9. **DEVE** copiar para a fatura, na finalização, todos os dados de parte e de contexto fiscal: dados do emissor, dados legais do cliente, identificadores fiscais, endereço de cobrança e de prestação, condição de isenção, moeda, taxas de câmbio usadas, regras de imposto aplicadas e rótulos/descrições das linhas. Porque: o cadastro muda; a fatura não pode mudar.
10. **DEVE** gravar em cada linha o preço unitário, a quantidade, o período coberto, a origem (assinatura, uso, ajuste manual) e o identificador da regra de preço aplicada, mas **não** depender de lookup no catálogo para reconstruí-la. Porque: preços do catálogo mudam e auditoria precisa explicar o valor sem reexecutar o motor.
11. **DEVE** tornar o ciclo de faturamento idempotente: cada (assinatura ou conta, período faturado, tipo de linha) só pode gerar linha em no máximo uma fatura não anulada, garantido por chave natural única no banco, e não por "verificar antes de inserir". Porque: reexecução após falha parcial não pode cobrar em dobro.
12. **DEVE** particionar o ciclo em unidades independentes (uma fatura por conta e período, uma transação por unidade), com estado de execução persistido (pendente, rascunho criado, falha, concluída), e marcar a unidade como concluída **somente depois** da finalização confirmada. A reexecução pega tudo o que não está concluído e retoma o rascunho existente pela chave do ciclo, sem recalcular. Porque: uma conta com dado ruim não pode bloquear nem desfazer as demais, e unidade concluída antes da emissão deixa rascunho que ninguém emite nem cobra.
13. **DEVE** separar "gerar fatura" de "cobrar": a coleta é disparada por evento de fatura emitida e tem sua própria chave de idempotência ([22](./22-coleta-de-pagamentos-e-inadimplencia.md)). Porque: falha de cobrança não deve exigir regerar fatura e regerar fatura não deve recobrar.
14. **DEVE** calcular impostos **na finalização** (ou imediatamente antes) com a data de fato gerador, e gravar por linha: base, alíquota, valor, jurisdição, tipo de imposto, regra aplicada e motivo de isenção ou reversão do encargo. Porque: uma tabela de alíquotas atualizada depois não pode alterar documentos antigos.
15. **DEVE** isolar o cálculo de impostos atrás de uma interface própria (entrada: partes, local de prestação, produto/categoria fiscal, data, valor; saída: linhas de imposto), com implementação substituível por tabela interna ou serviço externo. Porque: regras mudam por jurisdição e por data; o motor de faturamento não deve conhecê-las.
16. **DEVE** emitir nota de crédito com referência obrigatória à fatura original, valores por linha com o imposto de cada linha, motivo codificado e número próprio na série adequada. Porque: o fisco e a contabilidade precisam reconstituir a relação entre os documentos.
17. **DEVE** validar que a soma das notas de crédito de uma fatura não excede o valor faturado, com trava de linha na fatura durante a emissão da nota. Porque: duas notas concorrentes podem juntas creditar mais do que foi cobrado.
18. **DEVE** gerar saldo credor, e não fatura negativa, quando o total calculado for negativo; o saldo é aplicado automaticamente à próxima fatura e registrado como lançamento no razão. Porque: faturas negativas confundem coleta, relatórios e fiscalização.
19. **DEVE** registrar a moeda da fatura (a do cliente), a moeda de contabilização e, se diferentes, a taxa de câmbio, sua fonte e data, congeladas na emissão. Porque: a conversão posterior sobre taxa recalculada gera divergência contábil. Arredondamento em [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/).
20. **DEVE** gerar o efeito contábil da fatura (receita, imposto a recolher, contas a receber, ou receita diferida quando antecipado) como lançamentos de partidas dobradas na mesma transação ou por evento confiável da emissão ([18](./18-razao-contabil-de-partidas-dobradas.md)). Porque: fatura e razão divergentes são o defeito mais caro de conciliação.
21. **DEVERIA** oferecer pré-visualização (dry run) que roda o mesmo código do ciclo sem persistir nada. Porque: previsões de fatura e testes de regressão de preço usam o mesmo caminho do ciclo real.
22. **DEVERIA** manter a janela de rascunho com prazo limite e finalização automática ao fim, com possibilidade de atraso configurável. Porque: permite que dados de uso e de integrações cheguem antes de congelar o documento.
23. **DEVERIA** manter o documento visual (PDF) como derivado reproduzível do registro congelado e guardar o arquivo gerado por referência, em vez de regerá-lo com modelo de layout novo. Porque: a versão que o cliente recebeu deve ser a que se recupera.
24. **DEVERIA** emitir o documento fiscal oficial (quando houver) por componente de integração separado, com seu próprio estado (pendente, autorizado, rejeitado, cancelado), tratando rejeição como pendência a corrigir e não como fatura a editar. Porque: a autoridade fiscal tem ciclo próprio, assíncrono e sujeito a falha.
25. **EVITAR** `MAX(numero)+1` para numerar. Porque: duas transações leem o mesmo máximo; mudar o nível de isolamento sozinho não resolve de forma portável.
26. **EVITAR** cancelar ou deletar fatura emitida para "refazer". Porque: deixa lacuna na numeração e apaga rastro; use anulação formal ou nota de crédito.
27. **EVITAR** reutilizar números de rascunhos descartados quando houver numeração fiscal e rascunhos numerados; separe o identificador interno do rascunho do número fiscal.
28. **EVITAR** guardar valores monetários da fatura como derivados (ex.: total calculado em leitura a partir das linhas e do catálogo). Porque: o total emitido é um fato; grave-o e verifique a consistência com as linhas na emissão.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Lei exige numeração sem lacunas e o volume por escopo cabe em serialização | Contador por escopo atualizado na transação da finalização | Se o volume é altíssimo, particione em séries (por filial, por região, por tipo de documento) e mantenha cada série sequencial |
| Numeração não é exigida por lei, só desejada | Sequência nativa por série, aceitando lacunas, com chave única | Contador transacional se o negócio quiser auditoria de ausência |
| Erro de valor, quantidade ou imposto em fatura emitida | Nota de crédito (total ou parcial) e, se necessário, nova fatura correta | Se a fatura nem foi enviada e o regime permite, anular e reemitir com ligação entre as duas |
| Erro em dado cadastral do cliente (nome, endereço, ID fiscal) em fatura emitida | Anular, duplicar para novo rascunho, corrigir e emitir; ou nota de crédito total + nova fatura | Se anulação é vedada (já paga), nota de crédito total e nova fatura |
| Fatura já paga precisa ser corrigida para menos | Nota de crédito com destino escolhido: reembolso ao meio original, ou saldo credor | Se o cliente concorda, divida entre os dois |
| Cobrança foi a menor | Nota de débito ou fatura complementar referenciando a original | Incluir linha de ajuste na próxima fatura só se a lei permitir e o motivo ficar rastreável |
| Cliente tem saldo credor | Aplicar na próxima fatura antes da coleta, registrando o consumo do saldo como linha ou como parte do cálculo do valor devido | Se o saldo for em outra moeda, converter só mediante regra explícita e documentada |
| Plano de preço fixo recorrente | Faturamento antecipado: cobrar o período que começa | Se o contrato é por consumo, postecipado |
| Plano híbrido (fixo + uso) | Uma fatura com linhas antecipadas (período seguinte) e postecipadas (período encerrado) | Faturas separadas só se o cliente exigir ou se as datas de vencimento diferirem |
| Mudança de plano no meio do período | Linha negativa (proporcional não usado) e linha positiva (novo plano) em fatura nova, imediata ou a próxima; a fatura já emitida não muda. Nota de crédito só se o regime fiscal exigir ajuste ligado à fatura original ou se o crédito for reembolsado | Sem proporcionalidade se o contrato diz "vale a partir do próximo ciclo" ([20](./20-ciclo-de-vida-de-assinaturas.md)) |
| Ciclo de faturamento falhou no meio | Reexecutar o mesmo ciclo (mesma chave de execução): o que já foi gerado é pulado, o resto é processado | Nunca criar "ciclo novo" para a mesma janela sem chave única que impeça duplicidade |
| Falha em uma conta durante o ciclo | Marcar a unidade como falha sem perder o vínculo com o rascunho já criado, seguir com as demais, alertar | Interromper o ciclo inteiro só se o erro for sistêmico (ex.: tabela de impostos indisponível) |
| Dados de uso do período ainda não consolidados | Manter fatura em rascunho até o fechamento e finalizar depois | Finalizar com uso estimado e corrigir por nota/ajuste somente se o contrato previr |
| Cliente em várias jurisdições | Interface de cálculo de imposto por linha, com local de prestação, status do cliente (empresa ou consumidor) e categoria fiscal | Se só uma jurisdição, tabela simples, mas mantenha a interface |
| Imposto vindo de serviço externo | Chamar na finalização, gravar a resposta inteira (alíquotas e identificador da transação) na fatura, tratar indisponibilidade como falha da unidade: o rascunho continua e a reexecução só o finaliza | Fallback para tabela local apenas com decisão de negócio explícita |
| Moeda da fatura difere da moeda contábil | Gravar taxa, fonte e data; lançar razão em ambas | Moeda única do sistema se o negócio é mono-moeda |
| Obrigação de emitir documento fiscal oficial | Integração assíncrona pós-finalização com estado próprio | Se o regime aceita a fatura do sistema como documento oficial, a emissão é a própria finalização |

> Nota (posição minoritária): alguns sistemas permitem editar o documento emitido enquanto não pago e não enviado, ou tratam a fatura como visão sempre recalculável com base em eventos de faturamento imutáveis. Isso funciona em regimes sem exigência de retenção do documento original, mas perde a trilha para auditoria; a posição dominante, adotada aqui, é congelar na emissão. Outra divergência: parte dos sistemas aceita lacunas na numeração e as justifica por anulações documentadas; só adote se o regime tributário aplicável permitir.

> Nota (posição minoritária): algumas plataformas emitem faturas continuamente conforme eventos mudam a conta, em vez de lotes periódicos. O modelo é compatível com este tópico: o gatilho muda, mas a chave de idempotência, o rascunho e a finalização continuam valendo.

## Checklist

**Ao planejar**

- [ ] A máquina de estados da fatura está desenhada (rascunho, emitida, paga, anulada, incobrável) e diz quais campos congelam em cada transição.
- [ ] O regime fiscal aplicável (por jurisdição de emissão) foi consultado: exige numeração sem lacunas? séries? reinício anual? documento fiscal oficial? retenção?
- [ ] A numeração é um contador por escopo, atribuído só na finalização, com restrição de unicidade.
- [ ] Está definida a lista exata de dados copiados para a fatura (emissor, cliente, IDs fiscais, endereços, moeda, câmbio, regras de imposto, descrições).
- [ ] A chave natural de idempotência do ciclo está definida (conta/assinatura + período + tipo) e é imposta por restrição no banco.
- [ ] O ciclo é particionado em unidades com estado persistido e reexecutável; a unidade só conclui depois da fatura emitida.
- [ ] Está decidido o que acontece com saldo credor, notas de crédito (destinos possíveis) e fatura negativa.
- [ ] A interface de cálculo de imposto está definida e isolada, com entradas e saídas gravadas.
- [ ] Faturamento antecipado/postecipado definido por tipo de linha; regras de proporcionalidade documentadas.
- [ ] A política de rascunho (prazo, finalização automática, atraso configurável) está definida.
- [ ] O efeito no razão contábil de cada tipo de documento (fatura, nota de crédito, saldo credor, anulação) está mapeado.

**Ao revisar**

- [ ] Nenhum caminho de código atualiza valor, linha, parte, imposto ou data de fatura emitida (verificar também scripts administrativos e ferramentas de suporte; correção manual em [27](./27-correcao-manual-de-dados.md)).
- [ ] O número é alocado dentro da transação da finalização e há teste de concorrência com falha simulada no meio.
- [ ] Reexecutar o ciclo duas vezes na mesma janela não gera linha nem fatura duplicada; teste com falha injetada entre cada par de passos, inclusive entre criar o rascunho e finalizar.
- [ ] Nenhuma unidade concluída aponta para fatura em rascunho, e nenhum rascunho passou do prazo (consulta de verificação ao fim do ciclo).
- [ ] Nota de crédito exige fatura original, trava contra excesso de crédito e grava imposto por linha.
- [ ] Faturas antigas permanecem iguais após mudança de cadastro, de preço e de tabela de impostos (teste de regressão por snapshot).
- [ ] Fatura com total negativo vira saldo credor.
- [ ] Moeda e câmbio estão gravados e o razão fecha com a fatura.
- [ ] Reprocessamento de eventos de emissão (coleta, e-mail, documento fiscal) é idempotente.
- [ ] Rejeição do documento fiscal oficial não leva a edição da fatura.
- [ ] Logs e auditoria registram quem e o que disparou finalização, anulação e nota de crédito.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tela ou API de "editar fatura" que funciona em fatura emitida | Bloquear na persistência; oferecer "criar nota de crédito" e "anular e duplicar" |
| Total da fatura recalculado na leitura a partir do catálogo | Gravar total e linhas na emissão; recalcular só para validar |
| Fatura antiga muda de endereço ou nome ao editar o cliente | Copiar dados cadastrais para a fatura na finalização |
| Número da fatura vem de sequência nativa e há buracos | Contador transacional por escopo, atribuído na finalização |
| Número obtido com `MAX+1` | Contador com trava de linha ou restrição de unicidade com retentativa |
| Número atribuído na criação do rascunho | Atribuir só ao finalizar; usar identificador interno no rascunho |
| Ciclo que primeiro consulta "já existe fatura?" e depois insere | Restrição única na chave natural; inserção que ignora conflito e conta como "já feito" |
| Ciclo em uma única transação gigante | Uma transação por unidade (fatura), com estado de execução persistido |
| Ciclo termina sem erro e restam faturas em rascunho | Concluir a unidade só após a finalização; a reexecução finaliza o rascunho existente |
| Reexecução do ciclo gera nova execução "do zero" | Chave de execução estável e reaproveitamento das unidades concluídas |
| Cobrança disparada dentro da geração da fatura | Evento de fatura emitida dispara a coleta, com idempotência própria |
| Fatura com valor negativo | Saldo credor aplicado nas faturas seguintes |
| Fatura "apagada" para refazer | Anulação formal com número preservado, ou nota de crédito |
| Nota de crédito sem referência à fatura ou sem imposto por linha | Campos obrigatórios e validação; rejeitar a emissão |
| Duas notas de crédito simultâneas creditam mais que a fatura | Trava na fatura e verificação do saldo creditável na transação |
| Alíquota lida de tabela atual ao reimprimir fatura antiga | Gravar regra e valores na finalização; reimpressão lê o registro |
| Imposto calculado por `if` por país dentro do motor de faturamento | Interface de cálculo de imposto com regras por jurisdição e data |
| Moeda da fatura só em texto, câmbio recalculado depois | Gravar moeda, taxa, fonte e data congeladas |
| Reemissão do PDF muda o layout do documento já enviado | Armazenar o PDF gerado e referenciá-lo |
| Corrigir erro cadastral editando a fatura "só desta vez" | Fluxo de anular + duplicar + emitir, ou nota de crédito total + nova fatura |
| Ajuste manual escondido em linha sem origem | Linha de ajuste com motivo, autor e referência |

## Exemplo agnóstico

Esquema neutro (SQL padrão simplificado) e pseudocódigo da finalização, da nota de crédito e do ciclo.

```sql
-- contador por escopo de numeração
CREATE TABLE contador_numeracao (
  escopo        VARCHAR(40) PRIMARY KEY,   -- ex.: 'emissor-12/serie-A/2026'
  ultimo_numero BIGINT NOT NULL
);

CREATE TABLE fatura (
  id               UUID PRIMARY KEY,
  conta_id         UUID NOT NULL,
  estado           VARCHAR(20) NOT NULL,    -- rascunho, emitida, paga, anulada, incobravel
  escopo_numero    VARCHAR(40),             -- nulo no rascunho
  numero           BIGINT,                  -- nulo no rascunho
  emitida_em       TIMESTAMP,
  moeda            CHAR(3) NOT NULL,
  moeda_contabil   CHAR(3) NOT NULL,
  cambio           NUMERIC(18,8),           -- taxa congelada, quando as moedas diferem
  cambio_fonte     VARCHAR(40),
  cambio_data      DATE,
  total_liquido    BIGINT NOT NULL,         -- menor unidade da moeda
  total_imposto    BIGINT NOT NULL,
  total            BIGINT NOT NULL,
  -- snapshot das partes (copiado, nao referenciado)
  emissor_snapshot JSON,
  cliente_snapshot JSON,                    -- nome legal, enderecos, IDs fiscais, isencao
  versao           INT NOT NULL DEFAULT 0,  -- sobe a cada edição do rascunho
  chave_ciclo      VARCHAR(80) UNIQUE,      -- execução|conta; nulo em fatura avulsa ou reemitida
  UNIQUE (escopo_numero, numero)
);

CREATE TABLE fatura_linha (
  id             UUID PRIMARY KEY,
  fatura_id      UUID NOT NULL REFERENCES fatura(id),
  tipo           VARCHAR(20) NOT NULL,      -- recorrente_antecipada, uso_postecipado, ajuste
  origem_id      UUID NOT NULL,             -- assinatura, medidor ou ajuste
  periodo_ini    DATE, periodo_fim DATE,
  descricao      VARCHAR(300) NOT NULL,     -- texto congelado
  quantidade     NUMERIC(18,6) NOT NULL,
  preco_unitario BIGINT NOT NULL,
  valor_liquido  BIGINT NOT NULL,
  regra_preco_id VARCHAR(60),
  -- idempotencia: uma linha por origem e periodo, em fatura nao anulada
  chave_natural  VARCHAR(120) NOT NULL
);
-- unicidade da chave natural entre linhas de faturas nao anuladas
-- (indice unico parcial, ou tabela auxiliar de "periodos faturados")
CREATE TABLE periodo_faturado (
  chave_natural VARCHAR(120) PRIMARY KEY,   -- conta|origem|tipo|periodo
  fatura_id     UUID NOT NULL
);

CREATE TABLE unidade_ciclo (
  chave_ciclo VARCHAR(80) PRIMARY KEY,      -- execução|conta
  estado      VARCHAR(20) NOT NULL,         -- pendente, rascunho_criado, falha, concluida
  erro        VARCHAR(300)
);

CREATE TABLE fatura_imposto (
  fatura_linha_id UUID NOT NULL,
  jurisdicao      VARCHAR(40) NOT NULL,
  tipo_imposto    VARCHAR(30) NOT NULL,
  base            BIGINT NOT NULL,
  aliquota        NUMERIC(9,6) NOT NULL,
  valor           BIGINT NOT NULL,
  regra_id        VARCHAR(60),
  motivo_isencao  VARCHAR(80)
);

CREATE TABLE nota_credito (
  id               UUID PRIMARY KEY,
  fatura_id        UUID NOT NULL REFERENCES fatura(id),
  escopo_numero    VARCHAR(40) NOT NULL,
  numero           BIGINT NOT NULL,
  motivo           VARCHAR(40) NOT NULL,
  destino          VARCHAR(20) NOT NULL,    -- abater_saldo, saldo_credor, reembolso
  total            BIGINT NOT NULL,
  UNIQUE (escopo_numero, numero)
);
-- nota_credito_linha: fatura_linha_id, valor_liquido, imposto por linha
```

```text
função finalizar(fatura_id):
  # 1) fora da transação curta: tudo que pode ser caro ou falhar
  rascunho   = ler(fatura_id)                     # se já emitida: retornar; guarda rascunho.versao
  linhas_imp = calcular_impostos(rascunho)        # interface isolada; grava regra e alíquota
  snapshot   = montar_snapshot(emissor, cliente)  # cópia, não referência
  câmbio     = obter_câmbio_se_necessário(rascunho)

  # 2) transação curta e serializada por escopo
  transação:
    f = ler_com_trava(fatura_id)
    se f.estado != 'rascunho': retornar f         # idempotente
    se f.versao != rascunho.versao: desfazer e voltar ao passo 1   # editado durante o cálculo
    instante = agora()
    escopo = escopo_de_numeração(f.emissor, f.série, instante no fuso fiscal do emissor)
    INSERT INTO contador_numeracao (escopo, ultimo_numero) VALUES (:escopo, 0), ignorando conflito
    UPDATE contador_numeracao SET ultimo_numero = ultimo_numero + 1
           WHERE escopo = :escopo                  # trava a linha até o commit
    n = SELECT ultimo_numero FROM contador_numeracao WHERE escopo = :escopo
    gravar(f, estado='emitida', numero=n, emitida_em=instante, snapshot, impostos, câmbio)
    gravar_lançamentos_razão(f)                    # débito a receber; crédito receita e imposto
    gravar_evento_saída('fatura_emitida', f.id)    # coleta, e-mail, documento fiscal
  # falha em qualquer ponto desfaz inclusive o incremento: sem lacuna
```

```text
função emitir_nota_de_crédito(fatura_id, itens, motivo, destino):
  transação:
    f = ler_com_trava(fatura_id)                  # serializa notas concorrentes
    exigir f.estado in ('emitida', 'paga')
    creditável = f.total - somar(notas_existentes(f))
    nota = montar_nota(f, itens)                  # valor e imposto por linha, proporcionais
    exigir nota.total <= creditável
    numerar(nota)                                 # mesmo contador transacional
    aplicar_destino(nota, destino):
       abater_saldo  -> reduz valor devido da fatura aberta
       saldo_credor  -> credita saldo do cliente (e razão)
       reembolso     -> evento para coleta/reembolso (idempotente, ver tópico 22)
    gravar_lançamentos_razão(nota)                # espelho reverso da fatura
```

```text
função executar_ciclo(chave_execução, janela):     # ex.: 'faturamento|2026-12'
  unidades = selecionar_contas_elegíveis(janela)
  registrar_unidades_pendentes(chave_execução, unidades)   # idempotente: ON CONFLICT DO NOTHING

  para cada unidade em unidades_da_execução(chave_execução) com estado != 'concluida':
    tentar:
      transação:                                    # A) uma por conta; trava a linha da unidade
        f = fatura com chave_ciclo = unidade.chave_ciclo
        se f não existe:
          linhas = calcular_linhas(unidade, janela)   # antecipadas + postecipadas
          linhas = remover_já_faturadas(linhas)       # consulta a periodo_faturado
          se vazio: marcar(unidade, 'concluida'); continuar    # nada a faturar
          f = criar_rascunho(unidade, linhas)
          # INSERT em periodo_faturado: violação de unicidade = outra fatura levou a linha;
          # desfaz a transação e marca 'falha': a reexecução recalcula sem ela
          marcar(unidade, 'rascunho_criado')
      finalizar(f.id)                               # B) idempotente: já emitida, só retorna
      marcar(unidade, 'concluida')                  # C) só depois de B confirmar
    capturar erro:
      marcar(unidade, 'falha', erro); alertar       # o rascunho, se existe, continua ligado à unidade
  # queda ou erro antes de A: nada gravado; entre A e B: a reexecução acha o rascunho e o finaliza;
  # entre B e C: acha a fatura emitida e só conclui
```

A cobrança não aparece no ciclo: nasce do evento gravado na transação que emite a fatura. Como o evento pode ser entregue mais de uma vez, a coleta cria uma única obrigação por fatura (unicidade em `fatura_id`), e a repetição encontra a existente ([22](./22-coleta-de-pagamentos-e-inadimplencia.md)).

Anulação de fatura (correção de dado cadastral): permitida só se `estado = emitida` e sem pagamento; marca `anulada`, libera as linhas em `periodo_faturado`, cria nota de anulação ou mantém o número registrado como anulado (nunca apagado), duplica para novo rascunho com os dados corrigidos e finaliza com novo número.

## Referências

**Livros**

- Martin Fowler, *Analysis Patterns: Reusable Object Models*, capítulos de contabilidade (Accounting, Posting Rules, Accounting Transactions) e Quantity/Money — (não aberto: citado por conhecimento consolidado) — embasa: separação entre fato econômico e lançamento, correção por transação adicional em vez de edição; confirmado de forma independente pela documentação de estados e imutabilidade de faturas e pelo material sobre notas de crédito abaixo.
- Len Silverston, *The Data Model Resource Book, Volume 1*, capítulo de faturamento (Invoice, Invoice Item, Billing Account) — (não aberto: citado por conhecimento consolidado) — embasa: modelo de fatura, itens de fatura e ajustes como registros separados; confirmado pelo modelo de itens e ajustes da documentação do Kill Bill abaixo.

**Artigos/papers**

- Oren Eini (Ayende), "Generating sequential numbers in a distributed manner" — https://ravendb.net/articles/generating-sequential-numbers-in-a-distributed-manner — embasa: sequências nativas e identidades não são livres de lacunas porque consomem o valor na geração; contador em linha na mesma transação como solução; contenção e serialização do contador; variante distribuída com conflito e retentativa.

**Blogs**

- Lago, "Refunds, Coupons & Credit Notes: why they are different" — https://getlago.com/blog/refunds-coupons-credit-notes-why-they-are-different — embasa: fatura emitida não se edita; nota de crédito ligada a fatura específica, parcial ou total, com imposto por linha; destinos (meio original, saldo credor, misto); cupom não substitui reembolso.

**Sites/guias de referência**

- Documentação do Stripe, "Invoice status transitions and finalization" — https://docs.stripe.com/invoicing/integration/workflow-transitions — embasa: rascunho editável e finalização que cria número e congela campos; cópia dos dados do cliente na finalização; fatura anulada e duplicada para corrigir dado do cliente; nota de crédito para alterar valor após finalização; estados `open`, `paid`, `void`, `uncollectible`; finalização automática com janela de espera.
- Documentação do Kill Bill, guia de assinaturas — https://docs.killbill.io/latest/userguide_subscription.html — embasa: geração de fatura por mudança na conta, itens de ajuste ligados ao item original, crédito em conta quando a fatura ficaria negativa, faturamento antecipado versus postecipado e itens de reparo em mudança de plano.
- Referência da API de faturas do Kill Bill — https://killbill.github.io/slate/invoice.html — embasa: estados rascunho/confirmada/anulada (confirmada imutável e única que aceita pagamento), anulação vedada com pagamento, pré-visualização (dry run) sem persistência e itens de ajuste como registros separados.
