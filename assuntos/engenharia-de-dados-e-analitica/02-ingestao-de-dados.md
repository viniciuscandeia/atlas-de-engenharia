---
assunto: engenharia-de-dados-e-analitica
topico: ingestao-de-dados
resumo: "Como extrair dados de fontes operacionais sem perder, duplicar nem sobrecarregar a origem: carga completa, incremental por cursor, baseada em log, snapshot mais incremental, zona de pouso imutável e metadados de ingestão."
quando_ler: "ao desenhar a extração de uma fonte operacional para a plataforma analítica, ao escolher entre carga completa e incremental, ou ao investigar buracos, duplicatas e exclusões não propagadas"
relacionados: [engenharia-de-dados-e-analitica/01-fundamentos-de-engenharia-de-dados, engenharia-de-dados-e-analitica/03-etl-versus-elt-e-transformacao, engenharia-de-dados-e-analitica/04-camadas-de-refinamento-de-dados, engenharia-de-dados-e-analitica/05-pipelines-em-lote, engenharia-de-dados-e-analitica/07-backfill-e-reprocessamento, banco-de-dados/23-cdc-captura-de-mudancas]
---
# Ingestão de dados de fontes operacionais

## Conceitos

**Ingestão** é o movimento de dados de uma fonte operacional (banco transacional, sistema legado, log de eventos) para a primeira área da plataforma analítica. Ela termina quando o dado está gravado, íntegro e rastreável na **zona de pouso**. Transformar, limpar e modelar são etapas posteriores (ver [ETL versus ELT](./03-etl-versus-elt-e-transformacao.md) e [camadas de refinamento](./04-camadas-de-refinamento-de-dados.md)). Misturar as duas coisas é a causa mais comum de pipelines que não se reprocessam.

Vocabulário usado neste tópico:

- **Fonte**: sistema que detém o dado e atende o negócio. A plataforma analítica é hóspede nele: a fonte tem prioridade.
- **Extração completa (snapshot)**: lê o estado inteiro da fonte a cada execução. É simples e enxerga exclusões, mas custa proporcional ao volume total.
- **Extração incremental (diferencial)**: lê só o que mudou desde a última execução. Custa proporcional à mudança, mas exige uma forma confiável de saber o que mudou.
- **Cursor**: coluna monotônica usada como critério de "o que é novo" (instante de modificação, sequência, chave crescente). **Marca d'água de extração** (high watermark) é o maior valor de cursor já ingerido com sucesso, persistido entre execuções.
- **Extração baseada em log de mudanças**: lê o log de transações da fonte e obtém inserções, atualizações e exclusões na ordem em que ocorreram. O mecanismo está em [CDC no banco de dados](../banco-de-dados/23-cdc-captura-de-mudancas.md); aqui ele é apenas uma das estratégias de fonte.
- **Puxar (pull)**: o pipeline consulta a fonte. **Empurrar (push)**: a fonte envia dados ao pipeline. **Sondar (poll)**: o pipeline pergunta periodicamente se há novidade e, havendo, puxa.
- **Zona de pouso**: área de armazenamento onde o dado chega bruto, sem alteração semântica, de forma imutável (só se acrescenta). É a base para reprocessar e auditar.
- **Metadados de ingestão**: colunas ou arquivos acessórios que dizem de onde, quando e em que lote cada registro veio.
- **Carga inicial + incremental**: primeiro um snapshot consistente, depois o fluxo de mudanças a partir exatamente do ponto em que o snapshot foi tirado.

O problema central é a **fronteira**: toda estratégia incremental tem um ponto de corte entre "já ingerido" e "ainda não". Buracos (dado perdido) e duplicatas (dado lido duas vezes) nascem nessa fronteira, quando transações ainda estão abertas, relógios divergem ou uma execução falha no meio.

Por que a escolha da estratégia importa: a ingestão é o único passo cujo erro não se corrige adiante. Se um registro nunca chegou à zona de pouso, nenhuma transformação o recupera sem reler a fonte, e a fonte pode já ter apagado o histórico.

## Regras

1. **DEVE** gravar o dado na zona de pouso exatamente como veio da fonte, em modo somente-acréscimo, antes de qualquer transformação, salvo eliminação obrigatória ([camadas](./04-camadas-de-refinamento-de-dados.md), regra 2). Porque: permite reprocessar com lógica corrigida sem reler a fonte e é a única prova de auditoria do que a fonte entregou.
2. **DEVE** anexar a cada registro ou lote metadados de ingestão: identificador da fonte, identificador do lote/execução, instante de extração (relógio do pipeline), limites do intervalo extraído (cursor inferior e superior) e, quando existir, posição no log da fonte. Porque: sem isso não há reprocessamento seletivo, deduplicação determinística nem auditoria.
3. **DEVE** avançar a marca d'água somente depois que o lote foi gravado e confirmado no destino, e gravar a marca d'água de forma atômica com a confirmação ou de modo que a repetição seja inofensiva. Porque: avançar antes e falhar depois perde dados para sempre; avançar depois e falhar apenas repete o lote.
4. **DEVE** tornar a ingestão **idempotente**: reexecutar o mesmo intervalo produz o mesmo estado final (sobrescrever a partição do lote, ou deduplicar por chave natural mais versão). Porque: reexecução após falha é o caso normal, não a exceção.
5. **DEVE** usar intervalo semiaberto na extração por cursor: `cursor > marca_anterior AND cursor <= limite_desta_execução`, com o limite fixado no início da execução. Porque: evita ler a linha de fronteira duas vezes e evita que linhas inseridas durante a leitura entrem pela metade.
6. **DEVERIA** aplicar uma janela de sobreposição (lookback) ao limite inferior quando a fonte pode confirmar linhas com cursor antigo (transações longas, réplicas atrasadas, relógios diferentes), e absorver as duplicatas pela idempotência. Porque: comparar com o valor máximo lido já perde linhas confirmadas tarde; sobreposição troca pequeno custo de releitura por completude.
7. **DEVE** definir uma estratégia explícita para exclusões por fonte: coluna de exclusão lógica extraída como mudança comum, log de mudanças, ou reconciliação periódica de chaves. Porque: extração por cursor nunca vê exclusão física; sem estratégia o destino acumula registros fantasmas e as métricas divergem.
8. **DEVE** controlar o impacto na fonte: ler de réplica ou janela de baixa carga quando possível, limitar paralelismo, paginar por chave, limitar tempo de transação e de bloqueio, e medir a carga gerada. Porque: a fonte atende o negócio; uma extração que derruba o sistema transacional é um incidente de produção.
9. **DEVE** registrar de forma durável a posição de início do incremental (ponto no log ou instante) **antes** de ler o primeiro bloco da carga inicial, e iniciar o incremental nela, com aplicação por chave e versão. Na retomada, usar a posição gravada, nunca uma nova. Porque: posição tirada depois, ou renovada ao retomar, perde as mudanças feitas nos blocos já copiados.
10. **DEVE** tratar a carga inicial como retomável por partes (blocos por faixa de chave) e o estado de progresso como persistente, com uma transação curta por bloco. Porque: snapshots de tabelas grandes duram horas, e a visão congelada de uma transação única não sobrevive à queda. Cada bloco enxerga um instante diferente; quem reconcilia os instantes é a aplicação por versão (regra 9).
11. **DEVERIA** preferir a extração completa quando a tabela é pequena, quando não há cursor confiável e nem log disponível, ou quando a fonte é de referência que muda inteira. Porque: é a estratégia mais simples e a única que se auto-corrige; só vale abandoná-la quando o custo justificar a complexidade.
12. **DEVE** monitorar a defasagem entre a fonte e a zona de pouso, o volume por lote e o número de registros rejeitados, e alertar sobre lote vazio inesperado. Porque: lote vazio silencioso é o sintoma típico de cursor quebrado ou credencial expirada.
13. **DEVE** versionar e validar o esquema na entrada: detectar coluna nova, removida ou com tipo alterado e decidir por política (aceitar, quarentenar, falhar). Porque: mudança de esquema na fonte é a causa mais frequente de falha de pipeline; deve ser um evento tratado, não uma surpresa.
14. **DEVE** guardar a marca d'água e o estado de extração em armazenamento transacional e durável, uma entrada por (fonte, objeto extraído). Porque: arquivo local ou variável de ambiente se perdem e a perda força carga completa ou, pior, silenciosa.
15. **EVITAR** extrair com `cursor >= max_lido` sem deduplicação, ou com `cursor > max_lido` sem tratar empates. Porque: o primeiro duplica, o segundo perde linhas com o mesmo valor de cursor na fronteira. Use cursor composto (instante + chave) ou sobreposição com deduplicação.
16. **EVITAR** usar o instante de modificação da fonte como cursor sem verificar quem o preenche. Porque: se a aplicação, cargas em massa ou gatilhos nem sempre o atualizam, linhas mudam sem avançar o cursor e o incremental perde mudanças.
17. **EVITAR** transformar, filtrar ou descartar colunas na ingestão além do estritamente necessário por segurança (por exemplo, remover ou proteger dado sensível que não pode ser retido). Porque: cada decisão semântica antecipada limita o reprocessamento.
18. **EVITAR** que a fonte dependa do pipeline: um consumidor de log de mudanças parado não pode acumular log na fonte sem limite. Porque: posição retida por consumidor ausente consome o disco da fonte; defina limite, monitoramento e política de descarte com retomada por novo snapshot.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Tabela pequena (cabe em minutos de leitura sem pressionar a fonte) ou dado de referência | Extração completa a cada execução, substituindo a partição do lote | Considere incremental |
| Tabela grande, com cursor monotônico confiável, e exclusões físicas inexistentes ou tratáveis | Incremental por cursor, intervalo semiaberto, sobreposição e idempotência | Veja linha seguinte |
| Exclusões físicas relevantes, ou cursor não confiável, e há acesso ao log de transações da fonte | Extração baseada em log de mudanças, com snapshot inicial | Veja linha seguinte |
| Sem cursor confiável e sem log, tabela grande | Detecção por comparação (hash de linha por chave) ou completa em janela de baixa carga; reconcilie chaves para exclusões | Peça à equipe da fonte um cursor ou exclusão lógica |
| Exclusão lógica (coluna de estado/exclusão) existe e é confiável | Extraia como mudança comum e aplique a exclusão no destino | Reconcilie chaves periodicamente |
| Exclusão física e sem log | Reconciliação periódica de chaves (chaves no destino ausentes na fonte viram exclusão lógica no destino), com frequência menor que a do incremental | Aceite documentadamente a divergência temporal |
| Fonte envia os dados por iniciativa própria (webhook, arquivo depositado, evento) | Modelo empurrar com recibo de entrada na zona de pouso, idempotente por identificador do lote | Modelo puxar sob controle do pipeline |
| Quer controlar ritmo e carga na fonte | Puxar (o pipeline decide quando e quanto) | Empurrar com contrapressão ou fila intermediária (ver [mensageria](../mensageria-e-processamento-assincrono/)) |
| Fonte é API de terceiro ou arquivo de parceiro | Siga [integração e legado](../integracao-e-legado/); a ingestão só recebe o resultado | Não duplique a lógica de sondagem aqui |
| Carga inicial é muito grande | Snapshot em blocos por faixa de chave, com posição do log registrada antes do primeiro bloco | Snapshot único consistente, se couber |
| Carga inicial longa e a fonte não tolera transação longa | Snapshot incremental em blocos intercalado com o fluxo de mudanças, descartando leituras de bloco que colidam com mudança da mesma chave | Janela de baixa carga com leitura em réplica |
| Posição do log foi descartada pela fonte | Novo snapshot completo e novo ponto de partida; registre o evento como incidente | Retome do ponto salvo |
| Latência exigida em segundos | Fluxo de mudanças contínuo | Lote com agenda (ver [pipelines em lote](./05-pipelines-em-lote.md)) |

> Nota (posição minoritária): parte da literatura trata a ingestão em lote e em fluxo como problemas separados e defende ingestão em lote só quando o negócio tolera atraso. Outra linha, associada à ideia de log central, defende que toda fonte publique um fluxo ordenado de mudanças e que lote seja apenas uma leitura do fluxo em intervalos. A posição dominante na prática: escolha por fonte, e adote o log de mudanças onde existir e exclusões físicas importarem.

> Nota (empurrar versus puxar): na terminologia da bibliografia principal há três modos (empurrar, puxar, sondar). Muitas ferramentas tratam sondar como puxar com agenda. Este texto segue essa simplificação, exceto onde a distinção importa (ver decisões).

### Como lidar com a fronteira (resumo operacional)

- **Empates no cursor**: use cursor composto `(instante, chave)` ou sobreposição com deduplicação por chave.
- **Linhas confirmadas tarde**: o limite superior da extração deve ficar atrás do "agora" por uma margem maior que a duração máxima de transação da fonte, ou o limite inferior deve recuar por essa margem.
- **Relógios divergentes**: use o relógio da própria fonte para o cursor, nunca o do pipeline. O relógio do pipeline só alimenta metadados de ingestão.
- **Falha no meio do lote**: não grave a marca d'água; a próxima execução refaz a mesma janela. Ao ler a marca d'água, ignore execuções falhas.
- **Lote vazio**: avance a marca d'água só até o limite superior seguro, nunca além do que foi efetivamente verificado.

### Carga inicial mais incremental sem buraco nem duplicata

Há dois desenhos legítimos:

1. **Snapshot consistente + log**: abra uma transação com visão congelada, leia a posição do log correspondente a essa visão, leia as tabelas, grave o snapshot e a posição. O incremental começa na posição gravada. Linhas alteradas durante o snapshot reaparecem no log; a aplicação por chave com versão resolve a sobreposição. A visão se perde na queda: se a transação cair, descarte o que foi copiado e recomece com posição nova. Serve para tabela que cabe numa transação.
2. **Snapshot por blocos com janela de deduplicação**: leia a tabela em blocos por faixa de chave enquanto o fluxo de mudanças corre; para cada bloco, marque abertura e fechamento no fluxo e descarte do bloco qualquer linha cuja chave tenha mudança no fluxo dentro da janela (a mudança do fluxo vale mais). Não exige transação longa na fonte. Sem marcas no fluxo, o mesmo efeito vem de carimbar cada bloco com a posição do log lida **antes** dele e aplicar por chave e versão, como no exemplo. A mecânica das marcas está em [captura de mudanças](../banco-de-dados/23-cdc-captura-de-mudancas.md).

Em ambos, o incremental por cursor equivalente é: carga inicial com limite superior `T0` fixo, incremental começando em `cursor > T0 - sobreposição`.

## Checklist

**Ao planejar**

- [ ] Cada fonte tem estratégia declarada (completa, cursor, log) com justificativa de volume, cursor e exclusões.
- [ ] O cursor foi verificado: quem o preenche, se é monotônico, se mudanças em massa e correções manuais o atualizam.
- [ ] Há estratégia para exclusões física e lógica, e para atualizações sem cursor.
- [ ] A carga inicial grava a posição de corte antes do primeiro bloco e a reutiliza na retomada; a fonte retém o log desde ela até o fim da carga.
- [ ] O impacto na fonte foi estimado: leituras por segundo, duração de transações, uso de réplica, janela.
- [ ] A zona de pouso é imutável, particionada por lote ou instante de ingestão, com política de retenção.
- [ ] Metadados de ingestão obrigatórios definidos (fonte, lote, instante, limites, posição no log).
- [ ] Política de mudança de esquema definida (aceitar, quarentenar, falhar) e dono do alerta.
- [ ] Dados sensíveis que não podem ser retidos têm tratamento declarado na entrada.

**Ao revisar**

- [ ] A marca d'água só avança após confirmação de gravação e é lida ignorando execuções falhas.
- [ ] Reexecutar o mesmo intervalo gera o mesmo estado final (teste de idempotência feito).
- [ ] O intervalo é semiaberto, com limite superior fixado no início, e há tratamento de empates.
- [ ] Existe sobreposição ou limite recuado compatível com a duração máxima de transação da fonte.
- [ ] Exclusões aparecem no destino (teste com exclusão física na fonte).
- [ ] Contagem e soma de controle entre fonte e zona de pouso são comparadas por lote.
- [ ] Alertas de lote vazio, defasagem e rejeição existem.
- [ ] Posição retida no log da fonte tem limite e monitoramento.
- [ ] Credenciais da extração são somente leitura e com escopo mínimo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Marca d'água gravada antes do carregamento terminar; após falha faltam linhas que nunca voltam | Gravar a marca d'água só após confirmação; repetir o lote em caso de falha |
| Linhas ausentes que aparecem só na carga completa mensal | Cursor não reflete todas as mudanças ou transações confirmam tarde: adicionar sobreposição, corrigir o cursor ou migrar para log |
| Registros que existem no destino mas foram apagados na fonte | Implementar exclusão lógica, log de mudanças ou reconciliação de chaves |
| Duplicatas após reexecução | Tornar o carregamento idempotente (sobrescrever partição ou deduplicar por chave e versão) |
| Totais diferentes da fonte em dias de pico | Transações longas na fonte e limite superior colado no "agora": recuar o limite e sobrepor |
| Extração toda noite que pesa na fonte e estoura a janela | Migrar para incremental ou ler de réplica; limitar paralelismo; paginar por chave |
| Consulta de extração que bloqueia escritas na fonte | Leitura em visão congelada sem bloqueio, de réplica, em blocos curtos |
| Dado "corrigido" na ingestão e original irrecuperável | Pousar bruto e imutável; transformar em etapa posterior |
| Lote do dia vazio sem alerta | Alertar em volume zero e em desvio de volume esperado |
| Cursor igual ao instante de modificação preenchido por gatilho ou aplicação, ignorado por cargas em massa | Auditar o preenchimento; usar log de mudanças ou comparação por hash |
| Carga inicial reiniciada do zero a cada falha e transação longa aberta na fonte | Snapshot por blocos retomável com progresso persistente |
| Incremental iniciado "depois" do snapshot sem posição registrada, deixando buraco ou duplicata | Gravar a posição antes do primeiro bloco, iniciar o incremental dela e não renová-la na retomada |
| Disco da fonte crescendo porque um consumidor do log parou | Limite de retenção, alerta de defasagem, descarte controlado e novo snapshot |
| Esquema da fonte muda e o pipeline falha às 3h ou, pior, grava colunas deslocadas | Validar esquema na entrada com política explícita e alerta |
| Marca d'água em arquivo local ou variável de ambiente | Tabela transacional de estado, uma linha por fonte e objeto |
| Zona de pouso sobrescrita, impossível auditar | Somente-acréscimo, particionada por lote, com retenção definida |

## Exemplo agnóstico

Esquema neutro de estado e metadados:

```sql
-- estado de extração (uma linha por fonte e objeto)
CREATE TABLE estado_extracao (
  fonte            TEXT NOT NULL,
  objeto           TEXT NOT NULL,
  estrategia       TEXT NOT NULL,         -- completa | cursor | log
  marca_dagua      TEXT,                  -- último cursor confirmado (ou posição no log)
  ultimo_lote_ok   TEXT,
  progresso_carga  TEXT,                  -- carga inicial: fase, última chave e posição a alcançar
  atualizado_em    TIMESTAMP NOT NULL,
  PRIMARY KEY (fonte, objeto)
);

-- cada linha pousada leva metadados de ingestão
-- (colunas do dado bruto) + _fonte, _id_lote, _extraido_em,
--  _cursor_inf, _cursor_sup, _posicao_log, _operacao (I|U|D)
```

Extração incremental por cursor, idempotente, com sobreposição e intervalo semiaberto:

```
func ingerir_incremental(fonte, objeto):
    estado     = ler_estado(fonte, objeto)               // última marca confirmada
    limite_sup = agora_na_fonte() - MARGEM_TRANSACAO_MAX // fixado no início
    limite_inf = estado.marca_dagua - SOBREPOSICAO       // recua para linhas tardias
    id_lote    = novo_id()

    linhas = fonte.consultar(
        "SELECT * FROM " + objeto +
        " WHERE modificado_em > :inf" +
        "   AND modificado_em <= :sup" +
        " ORDER BY modificado_em, id",                   // ordem só para paginar
        paginar_por_chave = true, tamanho_pagina = N)

    para cada pagina em linhas:
        anexar_metadados(pagina, fonte, id_lote, agora(),
                         limite_inf, limite_sup)
        pousar_acrescentando(zona_pouso/fonte/objeto/lote=id_lote, pagina)

    confirmar_gravacao(id_lote)                          // só aqui o lote existe: leitores do bruto
                                                         // ignoram lote sem confirmação
    gravar_estado_atomicamente(fonte, objeto,
        marca_dagua = limite_sup, ultimo_lote_ok = id_lote)
    // falha antes desta linha: estado inalterado; próxima execução refaz a janela com outro id_lote.
    // lote confirmado duas vezes (queda entre as duas gravações) repete linhas com a mesma
    // (id, modificado_em): a etapa seguinte fica com uma por chave e versão
    // lote sem confirmação é resto de tentativa: a próxima execução o remove
```

Carga inicial e incremental sem buraco:

```
func carga_inicial_com_log(fonte, objeto):
    p = ler_progresso(fonte, objeto)
    se p nao existe:
        // durável antes do primeiro bloco; a retomada reutiliza, nunca renova
        p = gravar_progresso(fase = "carregando", ultima_chave = nulo,
                             inicio = fonte.posicao_atual_do_log())
    se fonte.log_nao_retem(p.inicio):                    // descartada: não há como fechar o buraco
        descartar_carga(); recomeçar

    enquanto p.fase == "carregando":
        posicao = fonte.posicao_atual_do_log()           // ANTES de ler: é a versão das linhas do bloco
        bloco = fonte.consultar("SELECT * FROM objeto WHERE id > :ultima ORDER BY id LIMIT N",
                                ultima = p.ultima_chave) // transação curta
        se bloco vazio:
            gravar_progresso(fase = "alcancando", alvo = fonte.posicao_atual_do_log())
        senao:
            pousar(bloco, operacao = "I", versao = posicao)
            gravar_progresso(ultima_chave = maior_id(bloco))   // queda antes daqui só repete o bloco

    // o incremental lê o log a partir de p.inicio; a tabela só é liberada para leitura
    // depois que ele passa de p.alvo

func aplicar(chave, versao, operacao, linha):            // vale para bloco e para log
    gravar apenas se nao existe versao gravada da chave ou versao > versao gravada
    exclusao vira lápide com a sua versao                // linha de bloco mais antiga não a desfaz
    // lápide retida ao menos até o fim da carga e da maior janela de reenvio
```

Se a versão do bloco fosse lida depois do bloco, uma alteração feita entre as duas leituras seria descartada como antiga.

Reconciliação de exclusões físicas (sem log, com cursor):

```
// o destino é lido PRIMEIRO: linha criada na fonte depois disso não entra na comparação
no_destino = destino.consultar("SELECT id, versao FROM objeto WHERE excluido_em IS NULL")
na_fonte   = fonte.consultar("SELECT id FROM objeto", paginar_por_chave = true)
para cada (id, versao) em no_destino cujo id nao esta em na_fonte:
    destino.marcar_excluida(id, excluido_em = agora(),   // exclusão lógica
                            somente_se = versao atual == versao lida)
// abortar e alertar se na_fonte vier vazia ou se as exclusões passarem do limite esperado
// chave que reaparece na extração com versao maior volta a ativa: excluido_em = nulo
```

Na ordem inversa (fonte primeiro), toda linha criada e ingerida entre as duas leituras seria marcada como excluída.

## Referências

**Livros**

- Joe Reis e Matt Housley, *Fundamentals of Data Engineering*, cap. 7 (Ingestion) — (não aberto: citado por conhecimento consolidado; a página da editora, em https://www.oreilly.com/library/view/fundamentals-of-data/9781098108298/ch07.html, retornou 403) — embasa: classificação puxar/empurrar/sondar, extração por snapshot versus diferencial, considerações de ingestão em lote e fluxo. Confirmado por fonte aberta: a regra sobre cursor, exclusões e marca d'água coincide com https://oneuptime.com/blog/post/2026-01-30-data-pipeline-incremental-extraction/view.
- James Densmore, *Data Pipelines Pocket Reference*, e Ralph Kimball e Joe Caserta, *The Data Warehouse ETL Toolkit* — (não abertos; não usados como fonte de regra, apenas consultados como indicados pelo curador).

**Artigos/papers**

- (nenhum aberto)

**Blogs**

- OneUptime, *How to Create Incremental Extraction* — https://oneuptime.com/blog/post/2026-01-30-data-pipeline-incremental-extraction/view — embasa: marca d'água alta, avançar só após carga bem-sucedida, sobreposição com recuo, exclusão lógica versus reconciliação de chaves, comparação por hash, armazenamento do estado em tabela transacional.
- Jay Kreps, *The Log: What every software engineer should know about real-time data's unifying abstraction* (cópia reproduzida em https://www.cnblogs.com/fxjwind/p/3479853.html; o endereço original na LinkedIn Engineering retornou 404) — embasa: integração de dados por log central, desacoplamento entre produtores e consumidores, amortecimento e reprocessamento por consumidor, relação entre ETL e warehouse.

**Sites/guias de referência**

- Documentação do Debezium, conector para banco relacional (PostgreSQL) — https://debezium.io/documentation/reference/stable/connectors/postgresql.html — embasa: snapshot inicial seguido de fluxo a partir da posição lida na mesma transação, modos de isolamento e bloqueio no snapshot, snapshot incremental em blocos com janela de deduplicação, eventos de exclusão e marca de remoção, retenção de log por consumidor parado e monitoramento da posição retida.
- Documentação do Airbyte, modos de sincronização — https://docs.airbyte.com/platform/using-airbyte/core-concepts/sync-modes — embasa: extração completa versus incremental, primeira incremental equivalente a completa, anexar versus anexar com deduplicação por chave.
- Documentação do Airbyte, captura de mudanças — https://docs.airbyte.com/platform/understanding-airbyte/cdc — embasa: snapshot inicial seguido de leitura do log a partir da posição salva, exclusões capturadas, exigência de chave primária, limitações de tabelas sem chave.
- Apache Hop, guia de seleção filtrada por captura — https://hop.apache.org/manual/next/how-to-guides/cdc-filtered-selection.html — embasa: intervalo semiaberto, sobreposição para linhas tardias, avanço da marca d'água apenas após sucesso, ignorar execuções falhas ao ler a marca.
