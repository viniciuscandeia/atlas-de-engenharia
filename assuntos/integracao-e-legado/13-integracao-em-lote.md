---
assunto: integracao-e-legado
topico: integracao-em-lote
resumo: "Como projetar integrações em lote reiniciáveis, reexecutáveis sem efeito duplicado, tolerantes a itens inválidos, atraso e ausência, e quando migrar para integração contínua."
quando_ler: "ao projetar ou revisar uma troca periódica de dados em volume com sistema externo, ao definir janela, corte, reinício ou reexecução de um lote, ou ao decidir entre lote e eventos/chamadas"
relacionados: [integracao-e-legado/01-fundamentos-de-integracao-entre-sistemas, integracao-e-legado/10-polling-e-sincronizacao-incremental, integracao-e-legado/11-reconciliacao-com-sistemas-externos, integracao-e-legado/12-integracao-por-arquivo, integracao-e-legado/18-operacao-e-observabilidade-de-integracoes, integracao-e-legado/19-antipadroes-e-criterios-de-escolha-em-integracao]
---
# Integração em lote com sistemas externos

## Conceitos

**Integração em lote** é a troca de dados entre sistemas em conjuntos delimitados, processados de uma vez, em horário previsto e sem interação humana. O consumidor lê um conjunto (arquivo, extração, página de uma API de exportação, tabela de staging), processa e grava o resultado. O acoplamento é temporal frouxo: os sistemas não precisam estar disponíveis ao mesmo tempo, só na janela combinada.

Vocabulário usado neste tópico:

- **Execução (job)**: uma rodada completa do lote. Identificada por uma **chave lógica** (ex.: sistema de origem + data de referência + sequência), não por "o horário em que rodou".
- **Etapa (step)**: fase de uma execução (validar, carregar, aplicar, publicar). Etapas dependentes rodam em sequência.
- **Bloco (chunk)**: grupo de N itens lidos, processados e gravados em uma única transação. N é o **intervalo de confirmação**. O fim de cada bloco é um **ponto de controle (checkpoint)**.
- **Ponto de controle**: progresso persistido (último bloco confirmado, posição de leitura, última chave processada) que permite reiniciar sem refazer o que já foi confirmado.
- **Reinício**: continuar a *mesma* execução a partir do ponto de controle. **Reexecução**: rodar de novo a *mesma entrada lógica* (ex.: após corrigir bug), possivelmente do zero. Ambos devem ser seguros.
- **Janela de processamento**: intervalo em que o lote pode rodar (por exemplo, quando a origem congelou os dados e o destino tem folga). **Horário de corte (cut-off)**: instante que separa o que entra no lote de referência D do que fica para o D+1.
- **Item**: unidade de negócio dentro do lote (um pagamento, um cliente). **Item com erro**: item que falha validação ou aplicação sem invalidar os demais.

Por que a técnica existe: o volume é alto demais para chamadas síncronas individuais, o parceiro só expõe exportação periódica, o custo por transação favorece agrupar, ou a regra de negócio é por período (fechamento, conciliação). A fragilidade clássica é que o lote concentra risco: um erro afeta milhares de itens, roda sem ninguém olhando e, se estourar a janela, colide com a operação em tempo real.

Princípio que sustenta tudo (posição dominante nas fontes): tratar a **entrada como imutável**, derivar a **saída de forma determinística** e tornar a execução **repetível**. Quando isso vale, falha é resolvida com "descartar saída ruim e rodar de novo", não com reparo manual.

Fora do escopo, com os links certos:

- ETL, pipelines, orquestração de dados e streams: [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/).
- Agendador e jobs em background como mecanismo: [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/).
- Importação/exportação iniciada pelo usuário: [componentes-comuns-de-produto](../componentes-comuns-de-produto/).
- Formato e controles do arquivo (cabeçalho, trailer, checksum, nomenclatura): [12-integracao-por-arquivo](./12-integracao-por-arquivo.md).
- Calendário e fusos como conceito: [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/).
- Conferência de resultado contra o sistema externo: [11-reconciliacao-com-sistemas-externos](./11-reconciliacao-com-sistemas-externos.md).

## Regras

### Identidade, idempotência e reexecução

1. **DEVE** identificar cada execução por chave lógica determinística (origem, tipo de lote, data de referência, número de sequência) e registrar o estado dela (recebido, em andamento, concluído, falho, abandonado) em armazenamento durável. Porque: sem identidade estável não há como distinguir reinício de duplicata, nem detectar lote ausente.
2. **DEVE** tornar a aplicação de cada item idempotente: chave natural ou chave de idempotência por item, com inserção-ou-atualização condicionada, nunca "somar" ou "inserir cegamente". Porque: reinício e reexecução vão reapresentar itens já aplicados.
3. **DEVE** rejeitar ou ignorar de forma explícita a reentrega de uma execução já concluída com a mesma chave (e conteúdo idêntico) e **sinalizar** quando a mesma chave chegar com conteúdo diferente. Porque: reenvio do parceiro é rotina; conteúdo divergente com mesma identidade é incidente.
4. **DEVE** gravar o ponto de controle **na mesma transação** que grava o resultado do bloco. Porque: se progresso e efeito são confirmados separadamente, uma falha entre os dois duplica ou perde itens.
5. **DEVE** manter a entrada original imutável e retida pelo prazo de reprocessamento (conteúdo bruto ou referência verificável). Porque: reexecução após correção de bug exige a mesma entrada.
6. **DEVERIA** separar a execução em etapas com resultado intermediário durável (validar tudo → aplicar → publicar). Porque: permite reiniciar a partir da etapa que falhou e não repetir trabalho caro.
7. **DEVERIA** publicar o resultado de forma atômica (o consumidor vê o lote inteiro ou nada), por troca de ponteiro, marcação de versão ou arquivo/estado "concluído". Porque: resultado parcialmente visível gera leituras inconsistentes.
8. **EVITAR** efeitos externos não idempotentes dentro do lote (envio de e-mail, chamada que cobra, notificação) sem chave de idempotência propagada. Porque: o reinício os repete.

### Blocos, reinício e volume

9. **DEVE** processar por blocos com confirmação por bloco, não numa transação única do lote inteiro (exceto lotes pequenos em que refazer tudo é barato). Porque: transação gigante retém recursos, estoura memória e perde tudo numa falha.
10. **DEVE** dimensionar o bloco por medição (throughput, tempo de bloqueio de recursos compartilhados, trabalho perdido em falha), partindo de valor moderado e ajustando. Porque: bloco de 1 item paga custo de transação por item; bloco enorme aumenta memória, retenção de locks e reprocessamento.
11. **DEVE** ler a entrada em ordem estável e determinística (por chave ou posição), de modo que "continuar do ponto de controle" signifique o mesmo conjunto de itens. Porque: leitura sem ordem definida torna o ponto de controle inválido.
12. **DEVERIA** limitar a quantidade de reinícios automáticos por execução e exigir intervenção humana após o limite. Porque: um lote que falha sempre no mesmo ponto vira laço infinito e consome a janela.
13. **DEVERIA** declarar, por etapa, se ela é refeita num reinício (validações, limpeza de área temporária) ou pulada se já concluída. Porque: o comportamento padrão deve ser decidido, não herdado por acaso.
14. **DEVE** impor limites de volume e de duração por execução (itens, bytes, tempo) com alarme em percentual do limite (ex.: 70% e 90%). Porque: volume cresce em silêncio até estourar a janela.

### Itens com erro

15. **DEVE** isolar item inválido (desviar para área de rejeitados com motivo, chave, linha/posição e identificação da execução) e continuar o lote, para erros de **dado** (validação, regra de negócio, referência inexistente). Porque: um item ruim não pode bloquear milhares de bons.
16. **DEVE** tratar erro **transitório** (indisponibilidade, bloqueio, timeout) com nova tentativa limitada e espera crescente, e só depois classificar como falha do item ou do lote. Porque: erro transitório não é problema de dado e não deve ir para a fila de rejeitados.
17. **DEVE** definir limiar de tolerância: acima de X itens ou X% rejeitados, o lote é **interrompido e marcado como suspeito** (arquivo corrompido, mudança de layout, bug de origem). Porque: 40% de rejeição indica problema sistêmico, não dado ruim.
18. **DEVE** tratar falha de gravação do bloco inteiro reprocessando os itens do bloco individualmente (um por transação) para achar o culpado, descartando o resultado da tentativa revertida. Porque: o escritor do bloco não sabe qual item falhou, e estado parcial de uma transação revertida não pode ser reaproveitado.
19. **DEVE** tornar cada rejeição reprocessável: o item rejeitado, depois de corrigido na origem ou na regra, entra em novo ciclo sem exigir reexecução do lote inteiro. Porque: rejeição sem caminho de volta vira perda de dado.
20. **DEVERIA** manter relatório de execução com contadores que fecham: lidos = aplicados + ignorados (duplicata/sem mudança) + rejeitados. Porque: a conta que não fecha é o primeiro sinal de perda ou duplicação.

### Janela, corte, calendário e dependências

21. **DEVE** definir contratualmente, por lote: horário de corte, data de referência, janela de entrega esperada, janela de processamento, prazo máximo de atraso tolerado e quem é avisado. Porque: sem acordo explícito, atraso e ausência são indistinguíveis de "normal".
22. **DEVE** associar cada lote a uma **data de referência (de negócio)** distinta do instante de processamento, e aplicar as regras sobre a data de referência. Porque: lote atrasado ou reprocessado continua pertencendo ao dia dele.
23. **DEVE** usar um calendário explícito e versionado (dias úteis, feriados nacionais e locais, dias de não envio do parceiro) e fuso definido por contrato, com instantes armazenados em forma inequívoca. Porque: "meia-noite" difere entre sistemas e a virada de horário de verão ou feriado quebra a janela. Conceito de tempo e fuso: [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/).
24. **DEVE** modelar dependências entre lotes como pré-condições verificáveis ("lote A da data D concluído e publicado"), não como suposição de horário ("A termina antes das 02h"). Porque: o horário falha no dia em que A atrasa.
25. **DEVE** garantir ordem entre lotes da mesma entidade (ex.: sequência de posições/saldos): aplicar D+1 antes de D concluído deve ser impedido ou detectado. Porque: aplicar fora de ordem sobrescreve estado novo com antigo.
26. **DEVERIA** tolerar fim de semana e feriado como "lote vazio esperado" configurado no calendário, e não como falha. Porque: alarme falso treina a equipe a ignorar alarmes.
27. **DEVE** deixar claro, para os consumidores do resultado, até que ponto no tempo os dados refletem a origem (marca "posição de" / "atualizado até"). Porque: o lote entrega fotografia defasada, e o usuário precisa saber disso.

### Atraso, ausência e lote vazio

28. **DEVE** distinguir quatro situações com tratamento diferente: **ausente** (não chegou até o prazo), **atrasado** (chegou depois da janela), **vazio** (chegou, zero itens) e **parcial/truncado** (incompleto). Porque: cada uma exige ação distinta e confundi-las leva a pular dias ou aplicar dados incompletos.
29. **DEVE** tratar lote vazio como válido **somente** se o contrato permitir e a confirmação de "zero itens" for explícita (marca de conclusão, contagem zero declarada). Porque: vazio sem confirmação pode ser falha de extração da origem.
30. **DEVE** verificar a **integridade de completude** antes de aplicar: contagem declarada, total de controle, marca de fim, sequência contígua com o lote anterior. Porque: aplicar lote truncado como completo apaga ou ignora dados.
31. **DEVE** ter detector de ausência ativo (verificação no prazo de entrega) que alerta e aciona o procedimento combinado com o parceiro (pedir reenvio, esperar até limite, seguir sem). Porque: a ausência não gera evento próprio e só é percebida por quem a procura.
32. **DEVE** definir a política para lote atrasado que chega durante a operação normal: processar fora da janela ocupada (fila de espera), processar com prioridade reduzida ou descartar e esperar o próximo se o próximo é cumulativo. Porque: processar às cegas colide com o tráfego em tempo real.
33. **DEVERIA** preferir lotes **cumulativos/snapshots** (estado completo) a **incrementais** (diferenças) quando o volume permitir, ou combinar ambos com snapshot periódico. Porque: o snapshot cura lote perdido e torna a ausência de um dia recuperável; o incremental propaga a perda.
34. **DEVE** definir o que o sistema faz **enquanto o lote não chegou** (usar dado do dia anterior, marcar como desatualizado, bloquear operação sensível). Porque: o comportamento padrão por omissão costuma ser errado em silêncio.

### Coexistência com operação em tempo real

35. **DEVE** executar o lote fora de contenção com o tráfego online (janela de baixa carga, recursos isolados, limite de taxa, ou réplica de leitura) ou limitar a taxa dele. Porque: lote que satura conexões ou bloqueia linhas derruba o atendimento online.
36. **DEVE** definir regra de **precedência** quando lote e operação online alteram o mesmo dado: fonte da verdade por campo, ou versão/data-hora do evento vence, nunca "quem chegou por último". Porque: o lote traz estado de horas atrás e pode desfazer atualização online recente.
37. **DEVERIA** aplicar o resultado do lote por **comparação de versão** (só aplica se mais novo que o estado atual). Porque: impede regressão silenciosa de dado.
38. **DEVE** isolar falhas entre lote e fluxo online (limites de recurso e de concorrência separados). Porque: falha em um não deve exaurir o outro.
39. **EVITAR** processamento de lote que exige parar o sistema online ("janela de manutenção") quando a operação é 24x7. Porque: cada incidente vira indisponibilidade; prefira aplicação incremental por blocos.

### Operação

40. **DEVE** emitir por execução: identificação, data de referência, início/fim, contadores (lidos, aplicados, rejeitados, ignorados), etapa atual, motivo de falha, quantidade de reinícios. Porque: operar lote às cegas é causa de incidente prolongado. Ver [18-operacao-e-observabilidade-de-integracoes](./18-operacao-e-observabilidade-de-integracoes.md).
41. **DEVE** prever procedimento de operação documentado (reiniciar, reexecutar, abandonar, forçar publicação) com os riscos de cada um. Porque: a decisão sob pressão não pode ser improvisada.
42. **DEVERIA** verificar pré-requisitos antes de iniciar (arquivo presente e íntegro, dependências no ar, credenciais válidas, espaço, lote anterior concluído) e falhar rápido se não atendidos. Porque: descobrir na hora 3 que faltava a entrada desperdiça a janela.
43. **DEVERIA** limitar chamadas a sistemas externos dentro do lote com tempo máximo por chamada, e interromper tentativas contra dependência que falha repetidamente. Porque: uma chamada pendurada sem limite trava o lote inteiro.
44. **DEVE** reconciliar o resultado periodicamente com a origem ([11-reconciliacao-com-sistemas-externos](./11-reconciliacao-com-sistemas-externos.md)). Porque: idempotência garante ausência de duplicata, não ausência de perda.
45. **DEVE** garantir uma única execução ativa por chave lógica, com reserva atômica, prazo e geração conferida em cada gravação de progresso. Porque: dois disparos do agendador, ou um retorno após pausa longa, processariam os mesmos blocos e dobrariam contadores e rejeitados.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A reexecução precisa produzir o mesmo resultado | Entrada imutável retida + aplicação idempotente por chave de item | Registre explicitamente que o lote não é repetível e proíba reexecução automática |
| O lote é pequeno e refazer tudo é barato | Transação única ou reexecução total | Processe por blocos com ponto de controle no mesmo commit |
| Falha no meio do lote | Reiniciar a partir do ponto de controle | Se a entrada mudou ou a lógica foi corrigida, reexecutar do zero com idempotência |
| Falha de dado em um item | Rejeitar o item com motivo e seguir | Se a taxa de rejeição passa do limiar, interromper e marcar lote suspeito |
| Falha transitória em dependência | Repetir com espera crescente, depois interromper por limite | Se persistir, falhar o lote em estado reiniciável |
| Falha na gravação de um bloco | Reverter e reaplicar item a item para isolar o culpado | Se o bloco é pequeno, aceitar reaplicar o bloco inteiro como unidade |
| Lote não chegou até o prazo | Alertar, acionar parceiro, aplicar política de espera e comportamento degradado definido | Se o próximo lote é snapshot, aceitar pular e confiar na cura |
| Lote chegou truncado ou sem marca de conclusão | Quarentena, não aplicar, pedir reenvio | Só aplicar se o contrato definir completude parcial explícita |
| Lote vazio | Aceitar se a confirmação de zero itens é explícita ou o calendário prevê | Tratar como suspeito e verificar na origem |
| Lote A é pré-requisito de B | Pré-condição verificável por estado | Nunca por margem de horário |
| Lotes da mesma entidade chegam fora de ordem | Segurar o mais novo ou aplicar por versão | Não aplicar fora de ordem |
| Lote e operação online mexem no mesmo dado | Regra de precedência por campo/versão | Separe a propriedade do dado por sistema |
| Lote ameaça o tráfego online | Janela de baixa carga, limite de taxa, recurso isolado | Migrar para integração incremental |
| Origem oferece snapshot e incremental | Snapshot periódico + incremental entre eles | Só incremental com detecção de lacuna e reconciliação forte |
| Cada vez menos tolerância a defasagem (minutos, não horas) | Migrar para integração contínua (ver critérios abaixo) | Manter lote e comunicar a defasagem |

**Critérios para migrar de lote para integração contínua (eventos, chamadas ou consulta incremental)**. Migre quando **dois ou mais** forem verdadeiros e o parceiro suportar:

- A defasagem do lote já causa decisão errada, reclamação ou perda financeira.
- O lote estoura ou aperta a janela e o crescimento de volume torna isso permanente.
- O pico do lote degrada a operação online e o isolamento não resolve.
- Reprocessar um lote inteiro por causa de poucos itens é frequente.
- O parceiro já oferece notificação, API incremental ou fluxo de eventos.
- Há necessidade de resposta ao item individual (confirmação, rejeição imediata).

**Não migre** (ou mantenha o lote como complemento) quando: o parceiro só entrega lote; o negócio é naturalmente periódico (fechamento, extrato, repasse); o volume é muito grande e o custo por transação individual é proibitivo; o lote serve de **conciliação** do fluxo contínuo. Em migração, rode os dois em paralelo, compare resultados (reconciliação) e só então desligue o lote; mantenha o lote como rede de segurança de baixa frequência. Ver [10-polling-e-sincronizacao-incremental](./10-polling-e-sincronizacao-incremental.md) e [19-antipadroes-e-criterios-de-escolha-em-integracao](./19-antipadroes-e-criterios-de-escolha-em-integracao.md); fundamentos de estilos de integração em [01-fundamentos-de-integracao-entre-sistemas](./01-fundamentos-de-integracao-entre-sistemas.md).

> Nota (posição minoritária): parte da literatura de dados recomenda sempre **recomputar a saída do zero** (derivada, descartável) em vez de reiniciar a partir de ponto de controle, por simplicidade e pelo ganho de poder corrigir bugs reprocessando tudo. Para integração com sistema externo que **tem efeitos no destino** (grava em sistema transacional, dispara ações), o reinício por ponto de controle com aplicação idempotente é a posição dominante, porque recomputar tudo é caro e arriscado. Use recomputação total apenas quando o destino for uma visão derivada substituível de forma atômica.

> Nota (posição minoritária): alguns tratam o limiar de rejeição como parâmetro fixo global. A prática mais robusta é parametrizá-lo por tipo de lote, pois lotes de natureza diferente têm taxas normais de rejeição distintas.

## Checklist

**Ao planejar**

- [ ] Chave lógica da execução e data de referência definidas; estado da execução persistido.
- [ ] Contrato de entrega: horário de corte, janela, atraso máximo, fuso, calendário e quem avisa.
- [ ] Chave natural ou de idempotência por item definida; aplicação idempotente desenhada.
- [ ] Ponto de controle definido e gravado na mesma transação do resultado do bloco.
- [ ] Tamanho de bloco inicial e método de ajuste por medição.
- [ ] Classificação de erros: dado (rejeitar), transitório (repetir), sistêmico (interromper); limiar de rejeição por tipo de lote.
- [ ] Área de rejeitados com motivo e caminho de reprocessamento do item.
- [ ] Comportamento para ausente, atrasado, vazio, truncado, duplicado e fora de ordem.
- [ ] Verificações de completude (contagem, total, marca de fim, contiguidade).
- [ ] Dependências entre lotes como pré-condição por estado.
- [ ] Limites de volume e duração, com alarmes preventivos.
- [ ] Regra de precedência entre lote e operação online; isolamento de recursos.
- [ ] Política de retenção da entrada bruta e dos rejeitados.
- [ ] Critério de migração para integração contínua registrado (gatilhos mensuráveis).

**Ao revisar**

- [ ] Reiniciar no meio e reexecutar do zero produzem o mesmo estado final (teste com falha injetada entre blocos).
- [ ] Reapresentar a mesma execução não duplica nada; mesma chave com conteúdo diferente gera alerta.
- [ ] Contadores fecham (lidos = aplicados + ignorados + rejeitados).
- [ ] Um item inválido não derruba o lote; excesso de itens inválidos interrompe.
- [ ] Falha de gravação de bloco isola o item culpado sem aplicar parcialmente.
- [ ] Ausência de lote gera alerta no prazo, sem depender de alguém perceber.
- [ ] Lote em feriado/fim de semana é tratado pelo calendário, sem alarme falso.
- [ ] Virada de horário e fuso testadas com data de referência.
- [ ] Lote não regride dado mais novo alterado online.
- [ ] Nenhuma chamada externa sem tempo máximo; nenhum efeito externo sem idempotência.
- [ ] Procedimento de operação documentado e ensaiado.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Lote reiniciado "à mão" apagando dados e rodando de novo | Ponto de controle + aplicação idempotente; reinício sem limpeza manual |
| Duplicatas após falha e reinício | Chave de idempotência por item; progresso e efeito no mesmo commit |
| Um registro inválido aborta o lote inteiro | Isolar item, rejeitar com motivo, limiar para interromper |
| Registros inválidos descartados sem registro | Área de rejeitados reprocessável e relatório de execução |
| Dependência entre lotes por horário ("B às 03h porque A termina às 02h") | Pré-condição verificada por estado do lote A |
| Lote usa a data/hora da execução como data de negócio | Data de referência explícita na identidade do lote |
| Lote vazio aceito sem verificar | Marca de conclusão e contagem declarada; vazio só quando permitido |
| Ausência só percebida pelo usuário final | Detector no prazo de entrega com alerta |
| Lote atrasado processado às 10h em horário de pico | Política de espera/prioridade; processar fora do pico |
| Lote sobrescreve atualização online mais recente | Precedência por versão/campo; aplicar só se mais novo |
| Transação única para milhões de itens | Blocos com confirmação por bloco |
| Bloco de 1 item "por segurança" | Dimensionar por medição; bloco moderado |
| Reinício automático infinito no mesmo erro | Limite de reinícios e intervenção humana |
| Fim de semana/feriado gera alarme de "lote ausente" | Calendário versionado com lote vazio esperado |
| Mesma chave de lote reenviada com conteúdo diferente aplicada sem alarme | Comparar conteúdo (resumo) e sinalizar divergência |
| Lote só incremental e perda de um dia nunca detectada | Snapshot periódico, verificação de contiguidade, reconciliação |
| Estouro da janela tratado "dobrando o horário de início" | Medir, paralelizar por partição ou migrar para incremental |
| Lote requer parar o sistema online | Aplicação por blocos com concorrência limitada |
| Entrada original apagada após processar | Retenção pelo prazo de reprocessamento |
| Lote como solução permanente de problema de defasagem crítica | Aplicar critérios de migração e rodar em paralelo |

## Exemplo agnóstico

Esquema neutro de controle de execução e rejeitados:

```sql
CREATE TABLE execucao_lote (
  origem          VARCHAR(40)  NOT NULL,
  tipo_lote       VARCHAR(40)  NOT NULL,
  data_referencia DATE         NOT NULL,
  sequencia       INTEGER      NOT NULL,
  estado          VARCHAR(20)  NOT NULL,   -- RECEBIDO, AGUARDANDO, EM_ANDAMENTO, CONCLUIDO, FALHO, SUSPEITO, ABANDONADO
  resumo_entrada  VARCHAR(64)  NOT NULL,   -- hash do conteúdo
  qtd_declarada   INTEGER,
  ultimo_ponto    VARCHAR(120),            -- última chave confirmada
  lidos INTEGER DEFAULT 0, aplicados INTEGER DEFAULT 0,
  ignorados INTEGER DEFAULT 0, rejeitados INTEGER DEFAULT 0,
  reinicios INTEGER DEFAULT 0,
  reservada_ate TIMESTAMP,                 -- posse da execução
  geracao INTEGER DEFAULT 0,               -- sobe a cada posse
  PRIMARY KEY (origem, tipo_lote, data_referencia, sequencia)
);

CREATE TABLE item_rejeitado (
  origem VARCHAR(40), tipo_lote VARCHAR(40), data_referencia DATE, sequencia INTEGER,
  chave_item VARCHAR(120), motivo VARCHAR(200), conteudo TEXT,
  estado VARCHAR(20) DEFAULT 'PENDENTE',    -- PENDENTE, CORRIGIDO, REAPLICADO, DESCARTADO
  PRIMARY KEY (origem, tipo_lote, data_referencia, sequencia, chave_item)   -- sem chave legível: a posição
);
```

Pseudocódigo do ciclo de uma execução:

```
função executar(lote):
  chave = (lote.origem, lote.tipo, lote.data_ref, lote.sequencia)

  exec = obter_ou_criar(chave, resumo = hash(lote.conteudo))
  se exec.existe e exec.resumo != hash(lote.conteudo):  alertar("mesma chave, conteúdo diferente"); retornar
  se exec.estado em (CONCLUIDO, SUSPEITO, ABANDONADO):  retornar            # nada a fazer, ou espera decisão humana

  exec = assumir(chave)
  # uma atualização condicional: estado em (RECEBIDO, AGUARDANDO, FALHO), ou EM_ANDAMENTO com reserva vencida.
  # grava EM_ANDAMENTO, reservada_ate, geracao += 1, e reinicios += 1 se o estado era EM_ANDAMENTO ou FALHO
  se exec é nulo: retornar                              # outra execução tem a posse
  # daqui em diante, marcar e fechar_bloco só valem com a mesma geracao; marcar libera a reserva

  se exec.reinicios >= LIMITE_REINICIOS:                escalar_humano(exec); retornar
  se não pre_condicoes_ok(lote):                        marcar(exec, AGUARDANDO); retornar
  se não completo(lote):                                marcar(exec, SUSPEITO); alertar(); retornar

  # passada 1: valida tudo, sem efeito; num reinício é refeita e só recalcula a contagem
  se total_de_inválidos(lote) > LIMIAR:
      marcar(exec, SUSPEITO); alertar(); retornar       # nada foi aplicado

  # passada 2: aplica
  para cada bloco em ler_ordenado(lote, a_partir_de = exec.ultimo_ponto, tamanho = N):
    resultado = classificar(bloco)                  # válidos, inválidos com motivo
    tentar, repetindo erro_transitório com espera crescente até o limite:
      transação:
        para item em resultado.válidos:
          upsert(destino, chave_natural(item), item) SE item.versão > estado_atual.versão   # senão conta em ignorados
        fechar_bloco(exec, bloco, resultado.inválidos)
    se o limite de repetições esgotou:
      marcar(exec, FALHO); retornar
    se a transação falhou por erro_de_dado:         # desfeita por inteiro: refaz item a item
      culpados = []
      para item em resultado.válidos:
        tentar: aplicar_em_transação_própria(item)  # mesmo upsert condicional; transitório repete como acima
        exceto erro_de_dado: culpados.adicionar(item)
      transação: fechar_bloco(exec, bloco, resultado.inválidos + culpados)
    se exec.rejeitados > LIMIAR:                    # erros que só a gravação revela
      marcar(exec, SUSPEITO); alertar(); retornar

  verificar_contadores(exec)                        # lidos == aplicados + ignorados + rejeitados
  publicar_atomicamente(exec)                       # consumidor vê tudo ou nada; repetir não muda o resultado
  marcar(exec, CONCLUIDO)

função fechar_bloco(exec, bloco, rejeitados):       # sempre dentro da transação de quem chama
  atualizar execucao_lote: ultimo_ponto = ultima_chave(bloco), contadores += contagem do bloco,
                           reservada_ate = agora + PRAZO   SE geracao == exec.geracao
  zero linhas: desfazer a transação e encerrar      # perdeu a posse
  inserir_se_ausente(item_rejeitado, rejeitados com motivo)
```

Queda durante o caminho item a item: o bloco não foi fechado e é refeito. Os itens já aplicados têm a mesma versão, entram como ignorados, e a soma dos contadores fecha.

Detector de ausência (roda no prazo de entrega, usa o calendário):

```
para cada contrato ativo:
  para data_ref em datas_esperadas_até(hoje, calendario[contrato]):
    se não existe execução CONCLUIDA ou em andamento para (contrato, data_ref):
        se agora > prazo_entrega(contrato, data_ref): alertar("lote ausente", contrato, data_ref)
        se agora > atraso_maximo(contrato, data_ref): acionar_parceiro_e_modo_degradado(contrato)
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo sobre processamento em lote (cap. 10 na 1ª edição, cap. 11 na 2ª) — https://www.oreilly.com/library/view/designing-data-intensive-applications/9781098119058/ch11.html (página do capítulo retornou 403; texto não aberto: citado por conhecimento consolidado; a regra de entrada imutável, saída derivada, reexecução segura e recuperação por descarte da saída ruim foi confirmada pelo resumo de capítulo abaixo) — embasa: princípio de entrada imutável, saída determinística, reexecução segura, publicação da saída só ao final.
- Michael T. Nygard, *Release It!*, capítulos sobre pontos de integração e padrões de estabilidade (tempo máximo, disjuntor, anteparas, falhar rápido) — (não aberto: citado por conhecimento consolidado; os padrões foram confirmados pelas notas de leitura abaixo) — embasa: limites de tempo por chamada, isolamento entre lote e operação online, verificação de pré-requisitos antes de iniciar.

**Artigos/papers**

- (nenhum aberto)

**Blogs**

- Developer Friendly, "Designing Data-Intensive Applications Summary: Chapter 10 - Batch Processing" — https://developerfriendly.substack.com/p/designing-data-intensive-applications-chapter10 — embasa: entrada imutável, retry seguro por idempotência, saída publicada só ao fim do processamento, recuperação de código com bug descartando a saída e reexecutando.
- Notas de leitura de *Release It!* (repositório público de notas) — https://github.com/nishantsbi/notes/blob/master/%5Bbook%5D%20release_it.md — embasa: pontos de integração como principal risco, tempo máximo, disjuntor, anteparas, falhar rápido, estado estável (limpeza de dados e logs).

**Sites/guias de referência**

- Documentação de referência do Spring Batch, introdução — https://docs.spring.io/spring-batch/reference/spring-batch-intro.html — embasa: fluxo ler-processar-gravar, reinício manual ou agendado, ignorar registros, confirmação periódica, separação entre agendador e execução do lote.
- Documentação de referência do Spring Batch, processamento orientado a blocos — https://docs.spring.io/spring-batch/reference/step/chunk-oriented-processing.html — embasa: bloco, intervalo de confirmação, processador que descarta item (retorno nulo).
- Documentação de referência do Spring Batch, intervalo de confirmação — https://docs.spring.io/spring-batch/reference/step/chunk-oriented-processing/commit-interval.html — embasa: custo de transação por item, dimensionamento do bloco por medição.
- Documentação de referência do Spring Batch, reinicialização — https://docs.spring.io/spring-batch/reference/step/chunk-oriented-processing/restart.html — embasa: instância lógica identificada por nome e parâmetros, execução como tentativa, etapa concluída não refeita por padrão, opção de refazer, limite de tentativas por etapa.
- Documentação de referência do Spring Batch, configuração de skip — https://docs.spring.io/spring-batch/reference/step/chunk-oriented-processing/configuring-skip.html — embasa: limite global de itens ignorados, reversão do bloco e reaplicação item a item em falha de gravação, cuidado com reuso da saída do processador.
