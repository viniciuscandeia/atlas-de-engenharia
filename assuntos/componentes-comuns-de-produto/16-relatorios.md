---
assunto: componentes-comuns-de-produto
topico: relatorios
resumo: "Como construir relatórios operacionais e gerenciais dentro do produto: onde consultar, resumos pré-agregados, métricas com definição única, fechamento de período, geração assíncrona e construtor de relatórios com limites."
quando_ler: "ao projetar telas de relatório, exportações agendadas, painéis de números ou um construtor de relatórios para o usuário final"
relacionados: [componentes-comuns-de-produto/01-fundamentos-de-componentes-de-produto, componentes-comuns-de-produto/15-exportacao-em-lote, componentes-comuns-de-produto/10-arquitetura-de-notificacoes, componentes-comuns-de-produto/17-eventos-de-analytics-de-produto, componentes-comuns-de-produto/24-conciliacao-financeira-e-reconhecimento-de-receita, componentes-comuns-de-produto/28-antipadroes-e-criterios-de-escolha, banco-de-dados/10-otimizacao-de-consultas, banco-de-dados/17-replicacao-e-replicas-de-leitura, banco-de-dados/21-oltp-olap-e-armazenamento-colunar, banco-de-dados/22-modelagem-dimensional]
---
# Relatórios no produto

## Conceitos

**Relatório no produto** é uma leitura agregada e nomeada dos dados do próprio sistema, entregue ao usuário dentro do produto (tela, arquivo, e-mail recorrente). Difere de analytics interno da empresa: o leitor é o cliente ou o operador, a leitura tem de respeitar permissões, o número aparece em contrato, cobrança ou auditoria, e o custo da consulta cai na infraestrutura que atende as transações.

Tipos, porque mudam as decisões:

| Tipo | Característica | Exemplo |
|---|---|---|
| Operacional | Poucos registros recentes, filtros estreitos, frescor alto | "Pedidos abertos hoje" |
| Gerencial | Agregação sobre períodos longos, tolerância a atraso de minutos ou horas | "Receita por mês e por região" |
| Emitido (formal) | Fotografia de um período fechado, imutável, com identidade e carimbo | Fechamento mensal, extrato, relatório de conformidade |
| Construído pelo usuário | Consulta composta por ele sobre um modelo exposto | Filtros, agrupamentos e colunas escolhidos |

**Modelo mental: consulta de leitura sobre dados derivados.** Um relatório é uma função `(definição de métrica, período, filtros, permissões, instante de leitura) -> tabela`. Três forças puxam em direções opostas: frescor (quanto mais recente, mais caro), custo (agregar milhões de linhas por requisição não escala) e consistência (o mesmo número em duas telas tem de ser igual). Toda decisão de arquitetura de relatório é uma troca explícita entre essas três.

**Degraus de escalada** (subir só quando o degrau anterior falha em medição):

1. Consulta direta no banco transacional, com índices e limites.
2. Consulta em réplica de leitura.
3. Tabelas de resumo (pré-agregadas) mantidas pela aplicação ou por rotina de atualização.
4. Armazenamento analítico separado, alimentado por captura de mudanças ou carga periódica. A construção desse armazenamento pertence a [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/); aqui só se decide quando migrar e como o produto consome.

**Frescor e carimbo "dados até".** Todo dado derivado tem defasagem. O produto deve declarar o instante até o qual os dados refletem a realidade, em vez de fingir tempo real. O carimbo é um dado do resultado, não da tela.

**Camada de métricas.** Definição única, versionada e dona identificada de cada métrica (nome, fórmula, filtros de inclusão, granularidade de tempo, dimensões permitidas). Relatórios, painéis, exportações e API pedem a métrica pelo nome; ninguém reescreve a fórmula em SQL solto. É a resposta à divergência clássica: duas telas calculam "clientes ativos" com filtros diferentes e os números não batem.

**Aditividade.** Medidas totalmente aditivas (quantidade vendida) somam em qualquer dimensão. Semiaditivas (saldo, estoque) somam entre entidades, mas não ao longo do tempo. Não aditivas (razões, médias, contagens distintas) não podem ser somadas a partir de resumos: precisam guardar componentes (numerador e denominador) ou estruturas de contagem aproximada. Errar isso é a causa mais comum de resumo "correto por linha e errado no total".

**Período fechado e imutabilidade.** Relatório emitido é um documento: depois de emitido, o conteúdo não muda, mesmo que os dados de origem mudem (estorno tardio, correção, evento atrasado). Correções entram como ajuste datado no período seguinte ou como nova revisão com vínculo à anterior, nunca como sobrescrita silenciosa. Detalhes de fusos e limites de calendário estão em [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/).

## Regras

1. **DEVE** classificar cada relatório (operacional, gerencial, emitido, construído) antes de escolher onde ele roda. Porque: a classe define frescor aceitável, volume e imutabilidade, e portanto o degrau de arquitetura.
2. **DEVE** medir antes de subir de degrau (consulta direta, réplica, resumo, armazenamento analítico), com volume real projetado e orçamento de latência por relatório. Porque: estrutura própria de relatório é custo permanente de operação e de consistência.
3. **DEVE** isolar a carga de relatório da carga transacional quando a consulta for longa ou ampla: réplica, pool de conexões separado, limites de tempo e de memória próprios. Porque: uma agregação pesada que disputa recursos com escritas degrada o produto inteiro.
4. **DEVE** aplicar limite de tempo de execução por consulta, limite de linhas devolvidas e limite de consultas simultâneas por usuário e por cliente (tenant) em toda consulta de relatório. Porque: sem teto, um filtro aberto derruba o serviço.
5. **DEVE** executar relatórios em transação ou sessão somente leitura, com credencial de papel de leitura sem acesso a escrita nem a objetos fora do modelo exposto. Porque: reduz o dano de erro de código e de consulta composta pelo usuário.
6. **DEVE** exibir e registrar o carimbo "dados até" em todo resultado derivado (tela, arquivo, e-mail). Porque: o usuário decide com base no que acha que vê; sem carimbo, defasagem vira discussão de suporte.
7. **DEVE** definir cada métrica em um único lugar versionado, com dono, fórmula, filtros de inclusão e unidade, e fazer toda saída (tela, exportação, API, agendamento) consumir essa definição. Porque: duas fórmulas para o mesmo nome garantem números diferentes.
8. **DEVE** versionar a definição de métrica; mudança de fórmula gera nova versão com data de vigência, e relatórios emitidos guardam a versão usada. Porque: o relatório de março reemitido em junho não pode mudar de valor por reforma de regra.
9. **DEVE** tratar tabela de resumo como dado derivado reconstruível: a fonte da verdade são os registros detalhados, e existe rotina de reconstrução completa de qualquer janela. Porque: resumos divergem por erro, evento atrasado e correção; sem reconstrução, a divergência é permanente.
10. **DEVE** manter resumos com atualização idempotente e por chave de agregação (por exemplo, recomputar a célula `(período, dimensões)` inteira a partir do detalhe, em vez de somar deltas cegamente). Porque: reprocessar o mesmo evento não pode contar duas vezes.
11. **DEVE** guardar em resumos componentes aditivos (soma e contagem, numerador e denominador) para métricas de razão e média, e calcular a razão na leitura. Porque: média de médias é número errado.
12. **DEVE** verificar resumos contra a fonte com reconciliação periódica automática (total do resumo = total do detalhe para janelas amostradas) e alertar em divergência. Porque: resumo errado raramente falha de forma visível.
13. **DEVE** fixar o relatório emitido como artefato imutável: guardar parâmetros, versão da métrica, versão do esquema, carimbo de emissão e o conteúdo (ou o identificador e a verificação de integridade do conteúdo) e nunca recalculá-lo ao reabrir. Porque: reabrir tem de mostrar o que foi entregue, não o que seria entregue hoje.
14. **DEVE** definir fechamento de período como estado explícito com regra de quem fecha, quando e como se reabre; após o fechamento, mudanças de origem viram ajuste no período corrente ou revisão numerada. Porque: sem fechamento, o número de um mês muda para sempre.
15. **DEVE** executar relatório pesado ou volumoso de forma assíncrona: aceitar o pedido, devolver identificador e estado, processar em trabalhador, publicar o resultado como arquivo com expiração e notificar o usuário. Porque: requisição síncrona longa estoura tempo de proxy, trava conexões e não se retenta.
16. **DEVE** tornar a geração assíncrona idempotente e deduplicada por `(relatório, parâmetros normalizados, versão da métrica, janela de dados)`, com estados `pendente`, `executando`, `pronto`, `falhou`, `expirado` e `cancelado`. Porque: reenvio por impaciência do usuário não pode gerar dez execuções iguais.
17. **DEVE** resolver todos os limites de período no fuso do cliente (ou do relatório), com início inclusivo e fim exclusivo, e registrar o fuso usado no resultado. Porque: relatório diário em UTC não bate com o dia do usuário. Mecânica em [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/).
18. **DEVE** aplicar controle de acesso aos dados agregados com o mesmo rigor do detalhe: escopo de cliente (tenant), papéis, restrição por unidade ou carteira, e supressão de células pequenas quando a agregação puder revelar indivíduos. Porque: agregado vaza dado por filtro de baixa cardinalidade ou por diferença entre dois relatórios.
19. **DEVE** aplicar o filtro de escopo no nível de acesso aos dados (política de linha, visão por cliente ou parâmetro obrigatório injetado pela camada de consulta), nunca confiar que cada relatório lembre de filtrar. Porque: um relatório sem filtro de cliente é vazamento entre clientes. Ver [multi-tenancy](../multi-tenancy/).
20. **DEVE** registrar em auditoria quem gerou, exportou ou agendou relatório com dados sensíveis, com parâmetros e destino. Porque: exportação é o caminho comum de vazamento.
21. **DEVE** paginar relatórios tabulares longos por chave de continuação (ordenação determinística com desempate único), não por deslocamento numérico. Porque: deslocamento fica lento nas páginas profundas e duplica ou perde linhas se o dado muda durante a leitura.
22. **DEVE** isolar o construtor de relatórios do usuário em um modelo semântico exposto (entidades, campos, junções permitidas e métricas nomeadas), nunca em SQL livre sobre o esquema real. Porque: a superfície de ataque e de custo é o esquema inteiro.
23. **DEVE** limitar o construtor: número máximo de junções, de dimensões de agrupamento, de linhas, de colunas, janela de período máxima, ordenação apenas por campos indexados ou resumidos, e estimativa de custo antes da execução com recusa acima do teto. Porque: sem limites, o usuário compõe produtos cartesianos e varreduras totais.
24. **DEVERIA** servir relatórios gerenciais de períodos passados a partir de resumos, e só o período corrente a partir do detalhe ou de resumo incremental com carimbo. Porque: o passado fechado é estático e barato de pré-agregar; o corrente é o que muda.
25. **DEVERIA** compartilhar o mesmo motor de consulta entre tela, exportação e agendamento, mudando apenas o formato de saída. Porque: tela e arquivo com motores diferentes divergem.
26. **DEVERIA** expor a origem do número (clique que abre os registros que compõem a célula) usando o mesmo filtro da agregação. Porque: "de onde vem esse número" é a pergunta de suporte mais frequente e consome menos tempo quando o detalhe bate com o total.
27. **DEVERIA** versionar o contrato de colunas dos relatórios exportados e dos agendados (nomes estáveis, ordem estável, tipos explícitos). Porque: integrações e planilhas do cliente quebram com troca de coluna.
28. **DEVERIA** limitar o tamanho da entrega agendada por e-mail (link com expiração em vez de anexo grande) e exigir autenticação para baixar o arquivo. Porque: anexo grande é rejeitado e link aberto vaza dado. Ver [exportação em lote](./15-exportacao-em-lote.md) e [arquitetura de notificações](./10-arquitetura-de-notificacoes.md).
29. **EVITAR** relatório calculado a cada acesso sobre milhões de linhas no banco transacional. Porque: custo cresce com os dados e a carga cai sobre as escritas.
30. **EVITAR** estrutura de resumo especulativa (cubo com todas as combinações de dimensões). Porque: o número de combinações explode, e o custo de manter e reconciliar supera o ganho; resuma só as consultas medidas como lentas e frequentes.
31. **EVITAR** SQL livre do usuário em produção, mesmo "somente leitura". Porque: consultas somente leitura ainda saturam CPU e memória, leem outros clientes e podem expor metadados.
32. **EVITAR** recalcular e sobrescrever relatório já enviado. Porque: o destinatário tem uma cópia e agora existem duas versões da verdade.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Relatório operacional, filtro seletivo por chave e janela curta, volume pequeno | Consulta direta no banco transacional com índice, limite de linhas e limite de tempo | Suba para réplica ou resumo |
| A mesma consulta pesada roda de forma recorrente e a defasagem de segundos a minutos é aceitável | Réplica de leitura, com monitoramento de atraso e carimbo "dados até" | Resumo ou armazenamento analítico |
| Agregação sobre histórico longo, repetida, mesma forma de consulta | Tabela de resumo por `(período, dimensões)` mantida por rotina idempotente | Se as dimensões forem imprevisíveis, avalie armazenamento analítico |
| Resumo pode ficar atrasado em minutos ou horas | Recomputação periódica de janelas recentes; passado fechado calculado uma vez | Se o frescor exigido é de segundos, atualização incremental na escrita (custo e risco de contenção altos) ou leitura combinada (resumo do passado + detalhe do corrente) |
| Consultas variadas do usuário, muitas dimensões, histórico grande, crescimento contínuo | Armazenamento analítico separado com carga contínua; o produto consome pela camada de métricas | Resumos pontuais mais limites no construtor |
| Número aparece em mais de uma tela, exportação ou API | Métrica nomeada na camada de métricas, consumida por todas as saídas | Aceitável só se houver exatamente uma tela e nenhuma exportação, e mesmo assim nomeie a métrica |
| Relatório vira documento formal (fechamento, extrato, conformidade) | Emissão imutável com versão da métrica, parâmetros, carimbo e verificação de integridade | Relatório vivo com carimbo "dados até" |
| Dado de origem muda depois da emissão | Ajuste no período corrente ou nova revisão numerada ligada à original, com motivo | Nunca sobrescrever o emitido |
| Consulta leva mais que o orçamento síncrono (poucos segundos) ou gera arquivo grande | Fluxo assíncrono com estado, expiração e notificação | Se o volume for pequeno, resposta síncrona com limite de tempo |
| Agendamento recorrente (diário, semanal, mensal) | Agendador que cria pedidos assíncronos idempotentes, no fuso do destinatário, com retentativa e histórico | Exportação manual sob demanda |
| Lag de réplica quebra "leia o que acabou de gravar" (usuário grava e abre o relatório) | Para o próprio usuário, ler do primário por janela curta após a escrita, ou rotular com "dados até" | Réplica com aviso |
| Consulta longa em réplica é cancelada por conflito com a aplicação do log | Ajustar tolerância de atraso para a réplica de relatório (aceitar mais lag) e reexecutar com retentativa limitada | Réplica dedicada a relatórios, separada da de alta disponibilidade |
| Usuário final quer montar os próprios relatórios | Construtor sobre modelo semântico com limites e estimativa de custo | Catálogo de relatórios fixos com filtros |
| Métrica é razão, média ou contagem distinta | Guardar componentes aditivos ou estrutura de contagem aproximada e calcular na leitura | Nunca somar a razão por linha |
| Agregado pode identificar uma pessoa (célula com poucos registros) | Suprimir ou agrupar abaixo de um limite mínimo | Mostrar apenas para papéis com acesso ao detalhe |

> Nota (posição minoritária): parte da literatura de modelagem analítica defende que qualquer relatório recorrente já nasça em modelo dimensional separado do banco transacional. A posição dominante em produto (adotada aqui) é escalar por degraus medidos, porque a maioria dos produtos atende com consulta direta, réplica e poucas tabelas de resumo, e o armazenamento analítico adiciona pipeline, latência e uma segunda fonte de verdade a operar.

> Nota (posição minoritária): alguns times de produto mantêm resumos por gatilho ou por escrita síncrona para ter frescor imediato. Funciona em volume baixo, mas cria contenção em linhas de resumo quentes e acopla escrita transacional à regra de relatório; a recomputação por janela é a escolha predominante.

## Checklist

**Ao planejar**

- [ ] Cada relatório classificado (operacional, gerencial, emitido, construído) com o frescor exigido em segundos, minutos ou dias.
- [ ] Volume atual e projetado das tabelas lidas, e orçamento de latência por relatório.
- [ ] Degrau de execução escolhido com justificativa medida (direto, réplica, resumo, analítico).
- [ ] Catálogo de métricas com nome, fórmula, filtros de inclusão, unidade, dono, versão e aditividade.
- [ ] Lista de relatórios que viram documento formal, com regra de fechamento e de correção posterior.
- [ ] Fuso e limites de período definidos (início inclusivo, fim exclusivo, fuso do cliente).
- [ ] Modelo de permissões para agregados, incluindo escopo de cliente e supressão de células pequenas.
- [ ] Fluxo assíncrono definido: estados, expiração do arquivo, notificação, idempotência, cancelamento.
- [ ] Limites do construtor definidos (junções, linhas, período, custo estimado) e modelo semântico exposto.
- [ ] Plano de reconstrução e de reconciliação dos resumos.

**Ao revisar**

- [ ] Nenhuma consulta de relatório roda sem limite de tempo, limite de linhas e sessão somente leitura.
- [ ] Credencial de relatório não escreve e não enxerga objetos fora do modelo exposto.
- [ ] O mesmo número em duas telas vem da mesma definição de métrica (testar com teste de consistência entre saídas).
- [ ] Todo resultado derivado mostra e guarda "dados até".
- [ ] Resumos são reconstruíveis a partir do detalhe e há teste de reconciliação em janela amostrada.
- [ ] Atualização de resumo é idempotente (reprocessar o mesmo evento não muda o total).
- [ ] Média, razão e contagem distinta não são somadas a partir de resumos.
- [ ] Relatório emitido não é recalculado ao reabrir; reemissão cria revisão ligada à anterior.
- [ ] Filtro de escopo de cliente é aplicado em camada central, com teste que tenta ler outro cliente.
- [ ] Paginação por chave de continuação com desempate único.
- [ ] Teste de virada de período (fim de mês, mudança de horário, ano bissexto) no fuso do cliente.
- [ ] Geração assíncrona deduplica pedidos iguais e expira arquivos.
- [ ] Exportação e agendamento passam por auditoria e autenticação no download.
- [ ] Construtor recusa consulta acima do teto de custo com mensagem acionável.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Duas telas mostram valores diferentes para o mesmo nome de indicador | Extrair a fórmula para uma definição única de métrica e fazer ambas consumi-la |
| Fórmula repetida em consultas de telas, exportações e painéis | Camada de métricas; proibir cálculo de métrica fora dela em revisão |
| Relatório lento em horário de pico derruba o produto | Réplica, limites de tempo e de concorrência, e resumos para o que for recorrente |
| Relatório reabrido hoje mostra valor diferente do enviado no mês passado | Emissão imutável com versão da métrica e parâmetros guardados |
| Correção de dado antigo altera relatórios de períodos já fechados | Fechamento explícito; ajustes entram no período corrente ou em revisão numerada |
| Resumo drifta da fonte e ninguém percebe até a reclamação do cliente | Reconciliação automática periódica e reconstrução por janela |
| Média calculada como média das médias de resumo | Guardar soma e contagem; dividir na leitura |
| Contagem distinta somada entre períodos (usuários ativos por mês somados por dia) | Estrutura de contagem aproximada ou recontagem sobre o detalhe |
| Usuário clica em "gerar" cinco vezes e dispara cinco execuções | Deduplicação por parâmetros normalizados e estado visível do pedido |
| Requisição de relatório síncrona estoura tempo do proxy | Fluxo assíncrono com estado e notificação |
| Número "de hoje" não bate com o do dia anterior por diferença de fuso | Resolver o período no fuso do cliente, com fim exclusivo, e exibir o fuso |
| Relatório sem filtro de cliente em uma consulta nova | Filtro de escopo aplicado em camada central e teste de isolamento obrigatório |
| Usuário infere dado individual a partir de um agregado com poucos registros | Supressão por limite mínimo de células e restrição de combinações de filtros |
| Construtor aceita expressões livres e produtos cartesianos | Modelo semântico com junções permitidas, limite de custo estimado e recusa |
| Paginação por deslocamento numérico lenta em páginas profundas e com linhas duplicadas | Chave de continuação com ordenação determinística |
| Cubo com todas as combinações de dimensões que ninguém consulta | Resumir apenas o que a medição mostrar lento e frequente |
| Consulta longa em réplica cancelada de forma intermitente | Réplica dedicada a relatórios com tolerância de atraso maior, e retentativa limitada |
| Anexo de relatório enviado por e-mail sem expiração nem autenticação | Link com expiração e autenticação para baixar |

## Exemplo agnóstico

Esquema neutro para um relatório gerencial de receita por mês e por região, com resumo, métrica nomeada, emissão imutável e pedido assíncrono.

```text
-- fonte da verdade (detalhe)
tabela lancamento(id, cliente_id, regiao_id, valor_centavos, moeda, ocorrido_em_utc, estornado_de_id)

-- resumo: uma linha por célula de agregação, reconstruível a partir do detalhe
tabela resumo_receita_dia(
  cliente_id, regiao_id, dia_local, fuso, moeda,   -- chave; moedas nunca se somam aqui
  soma_valor_centavos, qtd_lancamentos,            -- componentes aditivos
  calculado_em_utc,                                -- instante anterior à leitura do detalhe
  versao_metrica,
  PRIMARY KEY (cliente_id, regiao_id, dia_local, fuso, moeda, versao_metrica))

-- uma linha por alteração (só inserção), gravada na mesma transação do lançamento
tabela celula_suja(id, cliente_id, regiao_id, dia_local, fuso, criada_em_utc)

-- definição única da métrica (um lugar, versionado, com dono)
metrica "receita_liquida" v3 {
  dono: "financeiro"
  expressao: soma(valor_centavos) sobre lancamento
  inclui: estornos como valor negativo; exclui: lancamentos de teste
  aditividade: total
  granularidade: dia_local
  dimensoes_permitidas: [regiao, mes, dia]
  vigente_desde: 2026-01-01
}
metrica "ticket_medio" v1 { expressao: razao(soma_valor_centavos, qtd_lancamentos); aditividade: nao_aditiva }

-- atualização idempotente: recomputa a célula inteira a partir do detalhe
procedimento recomputar_celula(cliente, regiao, dia_local, fuso):
  inicio, fim = limites_do_dia(dia_local, fuso)          -- [inicio, fim)
  em transação, com trava da célula:
  vistas = ids de celula_suja da célula                  -- ANTES de ler o detalhe
  t0 = agora()
  por moeda: soma, qtd = SELECT moeda, sum(valor_centavos), count(*)
              FROM lancamento
              WHERE cliente_id = cliente AND regiao_id = regiao
                AND ocorrido_em_utc >= inicio AND ocorrido_em_utc < fim
              GROUP BY moeda
  substituir as linhas da célula em resumo_receita_dia (versao_metrica = vigente, calculado_em_utc = t0)
  apagar de celula_suja só os ids em vistas              -- marca nova sobrevive e recomputa de novo

-- gatilho de recomputação: evento atrasado ou correção marca a(s) célula(s) afetada(s)
ao gravar alteracao_em_lancamento(antes, depois):        -- mesma transação
  para cada l em {antes, depois} nao nulo:               -- mudou região ou data: as duas células
    inserir celula_suja(l.cliente_id, l.regiao_id, dia_local(l.ocorrido_em_utc, fuso_do_cliente))
rotina a cada N minutos: para cada celula_suja: recomputar_celula(...)
rotina diária: para amostra de janelas: comparar soma(resumo) com soma(detalhe); alertar se diferir

-- leitura da tela: passado vem do resumo, dia corrente vem do detalhe
funcao receita_mensal(cliente, mes, fuso, usuario):
  exigir permissao(usuario, cliente, "ver_receita")      -- filtro de escopo central
  linhas = LER resumo_receita_dia onde cliente, fuso, versao_metrica = vigente,
           dia_local em mes e dia_local < hoje_local(fuso), agrupado por moeda
  linhas += SOMAR detalhe do dia corrente                -- limitado, com timeout
  -- célula fechada há 20 dias e sem marca está atualizada; só alteração pendente atrasa o carimbo
  dados_ate = min(criada_em_utc das celulas_sujas do cliente no mes) ou, sem nenhuma, agora()
              -- ler marcas e resumo no mesmo snapshot; em réplica, descontar o atraso dela
  devolver { linhas, dados_ate, fuso, versao_metrica: vigente }
  -- total em uma só moeda: converter aqui, com taxa e data declaradas

-- relatório emitido (imutável)
tabela relatorio_emitido(
  id, cliente_id, tipo, periodo, fuso, parametros_normalizados,
  versao_metrica, esquema_versao, emitido_em_utc, emitido_por,
  arquivo_id, hash_conteudo, revisao, revisao_de_id, motivo_revisao)
-- nunca UPDATE do conteúdo; correção = INSERT com revisao+1 e revisao_de_id

-- pedido assíncrono
tabela pedido_relatorio(
  id, cliente_id, solicitante_id, chave_dedupe, estado, criado_em, expira_em, arquivo_id, erro)
  -- estado em {pendente, executando, pronto, falhou, expirado, cancelado}
  -- chave_dedupe = hash(relatorio, parametros_normalizados, versao_metrica, janela_de_dados)
ao pedir(parametros):
  chave = calcular_chave(parametros)
  existente = achar pedido ativo com chave_dedupe = chave
  se existente: devolver existente.id
  criar pedido(estado = pendente); enfileirar(pedido.id); devolver pedido.id
trabalhador(pedido):
  marcar executando; executar com timeout e limite de linhas em sessão somente leitura
  gravar arquivo com expiração; marcar pronto; notificar solicitante

-- construtor com limites (validação antes de executar)
validar_consulta_do_usuario(q):
  exigir: entidades e campos pertencem ao modelo semântico exposto
  exigir: junções ⊆ junções_permitidas, max_junções = 3, max_dimensões = 4
  exigir: período <= 400 dias; linhas <= 100000; colunas <= 30
  custo = estimar(q); se custo > TETO: recusar("reduza período ou agrupamentos")
  aplicar escopo(cliente_do_usuario) na camada de consulta
```

## Referências

**Livros**

- Ralph Kimball e Margy Ross, *The Data Warehouse Toolkit*, capítulos 3 (dimensão de data), 4 (aditividade de fatos) e 19 — https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/books/data-warehouse-dw-toolkit/ — embasa: classificação de medidas por aditividade (aditiva, semiaditiva, não aditiva) e dimensão de data como base de períodos. A página lista conteúdo e capítulos, não o texto; o restante do livro é citado por conhecimento consolidado.
- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 5 (atraso de replicação, leitura das próprias escritas, leituras monotônicas) e capítulos 10-11 (dados derivados, visões materializadas, reconstrução de derivados) (não aberto: citado por conhecimento consolidado) — embasa: tratar resumos como dado derivado reconstruível e os cuidados de consistência ao ler de réplica; a regra de reconstrução e de atraso também é confirmada pelas fontes abertas de site abaixo.

**Artigos/papers**

- (nenhum artigo ou paper aberto para este tópico)

**Blogs**

- Tomasz Tunguz, "MetricFlow" — https://www.tomtunguz.com/metricflow/ — embasa: camada de métricas como definição autoritativa única por métrica, com dono, busca, notificação de mudança e acesso por API; origem na plataforma interna de métricas de uma grande empresa de hospedagem.
- Markus Winand, *Use The Index, Luke*, "Fetching the Next Page" — https://use-the-index-luke.com/sql/partial-results/fetch-next-page — embasa: paginação por chave de continuação (ordenação determinística com desempate único) em vez de deslocamento, estabilidade quando linhas são inseridas e limitações (sem salto para página arbitrária).

**Sites/guias de referência**

- Documentação do PostgreSQL, "Materialized Views" — https://www.postgresql.org/docs/current/rules-materializedviews.html — embasa: visão materializada como resultado persistido e defasado, atualização apenas sob demanda, atualização concorrente que exige índice único, ausência de registro de última atualização (guardar o carimbo em tabela própria), e uso para consultas caras com tolerância a atraso.
- Documentação do PostgreSQL, "Hot Standby" (conflitos de consulta em réplica) — https://www.postgresql.org/docs/current/hot-standby.html — embasa: cancelamento de consultas longas em réplica quando a aplicação do log conflita, trade-off entre réplica de alta disponibilidade (atraso curto) e réplica de relatório (atraso tolerado maior), e uma consulta longa atrasando a aplicação do log.
- Documentação do PostgreSQL, "Client Connection Defaults" — https://www.postgresql.org/docs/current/runtime-config-client.html — embasa: limite de tempo por instrução, limite de espera por trava, encerramento de sessões ociosas em transação e transações somente leitura como padrão para sessões de relatório.
- Documentação do dbt, "About MetricFlow" — https://docs.getdbt.com/docs/build/about-metricflow — embasa: métricas definidas uma vez em arquivos versionados, tipos de métrica (simples, razão, acumulada, derivada, conversão), geração de consultas a partir da definição com caminhos de junção válidos e validação.
- Kimball Group, "Dimensional Modeling Techniques" — https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/ — embasa: vocabulário de tabelas de fatos agregadas, dimensões conformes, fotografias periódicas e fatos que chegam atrasados (a página só lista títulos; os detalhes são conhecimento consolidado).

**Tópicos relacionados**

- [Fundamentos de componentes comuns de produto](./01-fundamentos-de-componentes-de-produto.md)
- [Exportação em lote feita pelo usuário](./15-exportacao-em-lote.md)
- [Arquitetura de um sistema de notificações multicanal](./10-arquitetura-de-notificacoes.md)
- [Eventos de analytics de produto](./17-eventos-de-analytics-de-produto.md)
- [Conciliação financeira e reconhecimento de receita](./24-conciliacao-financeira-e-reconhecimento-de-receita.md)
- [Antipadrões e critérios de escolha em componentes de produto](./28-antipadroes-e-criterios-de-escolha.md)
- Fora de escopo, ver: [Otimização de consultas](../banco-de-dados/10-otimizacao-de-consultas.md), [Replicação e réplicas de leitura](../banco-de-dados/17-replicacao-e-replicas-de-leitura.md), [OLTP, OLAP e armazenamento colunar](../banco-de-dados/21-oltp-olap-e-armazenamento-colunar.md), [Modelagem dimensional](../banco-de-dados/22-modelagem-dimensional.md), [Engenharia de dados e analítica](../engenharia-de-dados-e-analitica/), [Tempo, dinheiro e identificadores](../tempo-dinheiro-e-identificadores/), [Multi-tenancy](../multi-tenancy/), [Mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/), [Segurança por design](../seguranca-por-design/).
