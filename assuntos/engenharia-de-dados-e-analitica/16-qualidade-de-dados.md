---
assunto: engenharia-de-dados-e-analitica
topico: qualidade-de-dados
resumo: "Como definir e impor qualidade em pipelines: dimensões mensuráveis, regras declarativas, ponto de verificação por camada, bloquear versus avisar, quarentena, disjuntor, reconciliação origem-destino, duplicatas e órfãos."
quando_ler: "ao desenhar as verificações de um pipeline, ao decidir se uma falha bloqueia a publicação, ao projetar quarentena de registros ou de lotes, ao provar que origem e destino batem"
relacionados: [engenharia-de-dados-e-analitica/02-ingestao-de-dados, engenharia-de-dados-e-analitica/04-camadas-de-refinamento-de-dados, engenharia-de-dados-e-analitica/05-pipelines-em-lote, engenharia-de-dados-e-analitica/07-backfill-e-reprocessamento, engenharia-de-dados-e-analitica/17-observabilidade-de-dados, engenharia-de-dados-e-analitica/18-testes-de-pipelines-de-dados, engenharia-de-dados-e-analitica/19-contratos-de-dados, engenharia-de-dados-e-analitica/20-linhagem-de-dados]
---
# Qualidade de dados: dimensões, verificações e quarentena

## Conceitos

**Qualidade de dados** é a adequação dos dados ao uso pretendido, medida por critérios explícitos. Não existe "dado bom" em abstrato: um campo com 30% de nulos pode ser aceitável para uma análise exploratória e inaceitável para um relatório regulatório. Por isso toda regra de qualidade nasce de um consumo concreto e tem um dono.

**Dimensões** são os eixos em que a qualidade é medida. O conjunto-base mais difundido tem seis:

| Dimensão | Pergunta | Métrica típica |
|---|---|---|
| Completude | Os dados necessários estão presentes? | % de não nulos por coluna crítica; % de registros com todos os campos obrigatórios; % de partições esperadas presentes |
| Unicidade | Cada entidade aparece uma vez? | contagem de chaves duplicadas; razão `distintos / total` |
| Validade | O valor respeita formato, tipo, domínio e faixa? | % de linhas fora do domínio, do padrão ou da faixa |
| Exatidão | O valor reflete a realidade? | comparação com fonte confiável ou amostra auditada; plausibilidade |
| Consistência | Os valores não se contradizem entre campos, registros ou conjuntos? | regras entre colunas (`fim >= início`); mesma métrica igual em dois conjuntos |
| Atualidade | Os dados estão disponíveis quando esperado e recentes o bastante? | idade do dado mais recente; atraso de chegada contra o prazo combinado |

Validade não implica exatidão: um valor pode ter o formato certo e estar errado. Completude não diz nada sobre exatidão. Exatidão é a dimensão mais cara de medir, porque exige uma verdade de referência; na prática costuma ser aproximada por plausibilidade e por reconciliação.

Visão ampla (pesquisa com consumidores de dados): qualidade vai além de exatidão e inclui categorias intrínseca, contextual (relevância, atualidade, completude, quantidade adequada), de representação (interpretabilidade, consistência de formato) e de acesso. Consequência prática: parte do que o consumidor chama de "dado ruim" é falta de contexto ou de documentação, não erro de valor. Isso se trata em catálogo e contratos, não em verificação de linha.

**Regra declarativa (expectativa)** é uma afirmação verificável sobre os dados, escrita como configuração e não como código ad hoc: "coluna X nunca é nula", "chave Y é única", "valor Z pertence ao conjunto {…}". Funciona como teste unitário de dados. Um conjunto de expectativas aplicado a um lote produz um **resultado de validação** com contagens e amostras das linhas que falharam.

**Onde verificar.** Cada camada (ver [camadas de refinamento](./04-camadas-de-refinamento-de-dados.md)) tem um tipo de verificação próprio:

| Ponto | O que verificar | Natureza |
|---|---|---|
| Ingestão (entrada do bruto) | esquema esperado, volume, atualidade, completude do lote, duplicação de entrega | contrato com a origem; barato; protege o bruto |
| Transformação (bruto para tratado) | validade, domínio, tipos, nulos obrigatórios, unicidade da chave, órfãos | linha a linha; gera quarentena |
| Publicação (curado) | regras de negócio, consistência entre tabelas, reconciliação com origem, faixas de métricas | agregado; gera bloqueio ou aviso |

**Severidade.** Cada regra tem uma consequência declarada: **bloqueante** (a falha impede a publicação), **de aviso** (registra e notifica, a publicação segue) ou **de limiar** (aviso a partir de N ou X% de linhas falhas, bloqueio acima de um segundo limiar). A severidade é decisão de negócio, não de engenharia.

**Quarentena** é isolar o que falhou sem derrubar o que passou. Tem duas granularidades: **de registro** (a linha vai para uma área de rejeitados com o motivo; o restante segue) e **de lote** (o lote inteiro é retido sem publicação, e os consumidores continuam vendo a versão anterior).

**Disjuntor de pipeline** é o mecanismo que interrompe a execução de etapas posteriores quando uma verificação bloqueante falha, impedindo que dado ruim se propague e se misture ao bom. Depois de aberto, só fecha por correção ou liberação explícita.

**Gravar, auditar, publicar.** O padrão que combina os conceitos acima: grava-se o resultado numa área que ninguém consome, auditam-se as regras sobre essa área, e só então se publica (promoção atômica por troca de ponteiro, fusão de ramo ou troca de visão). Falhou a auditoria: o consumidor segue vendo o dado anterior. O custo é latência extra e o fato de a plataforma precisar suportar promoção atômica.

**Perfilamento** é a coleta de estatísticas descritivas dos dados (cardinalidade, nulos, mínimos, máximos, distribuição, padrões). Serve para descobrir como o dado realmente é antes de escrever regras, e para sugerir regras iniciais, que um humano revisa.

**Reconciliação origem-destino** é provar que o que saiu da origem chegou ao destino sem perda nem duplicação. Tem duas camadas: **de métrica** (contagem de linhas, somas, mínimos e máximos, comparados entre os lados) e **de linha** (comparação registro a registro por chave, ou por hash determinístico das colunas de negócio). Métrica é barata e serve de primeira linha; linha é cara e entra quando a precisão por registro é essencial.

## Regras

1. **DEVE** derivar cada regra de um consumo concreto e atribuir a ela um dono e uma severidade. Porque: regra sem dono vira alerta ignorado e regra sem consumo vira ruído.
2. **DEVE** escrever as regras de forma declarativa, versionadas junto com o pipeline, e não como código espalhado nas transformações. Porque: regra declarativa é revisável, reutilizável entre lotes e produz resultado padronizado.
3. **DEVE** cobrir as seis dimensões de forma proporcional ao risco, começando por completude, unicidade e validade nas colunas críticas. Porque: são as mais baratas e pegam a maior parte dos defeitos reais.
4. **DEVE** verificar na ingestão: esquema, volume, atualidade e duplicação de entrega, antes de gravar na camada seguinte. Porque: defeito detectado na entrada não contamina nada a jusante e é a causa mais fácil de atribuir (ver [ingestão](./02-ingestao-de-dados.md)).
5. **DEVE** verificar validade, domínio, nulos obrigatórios, unicidade de chave e órfãos na transformação, linha a linha. Porque: é onde se decide o que vira quarentena de registro.
6. **DEVE** verificar regras de negócio, consistência entre tabelas e reconciliação na publicação, antes de promover. Porque: é a última barreira antes do consumidor.
7. **DEVE** usar o padrão gravar-auditar-publicar para qualquer conjunto consumido por terceiros: a auditoria roda sobre dado ainda invisível e a promoção é atômica. Porque: corrigir depois que o consumidor já leu custa confiança, não só retrabalho.
8. **DEVE** declarar severidade por regra: bloqueante, aviso ou limiar. Porque: o comportamento em falha não pode ser decidido na hora do incidente.
9. **DEVE** tornar bloqueante toda regra cuja violação invalida o uso do dado: chave primária nula ou duplicada na tabela publicada, reconciliação de total financeiro fora da tolerância, esquema incompatível, lote vazio ou incompleto. Porque: publicar errado é pior que publicar atrasado.
10. **DEVE** tratar como aviso o que degrada sem invalidar: coluna opcional com mais nulos que o usual, domínio novo em campo descritivo, atraso dentro da tolerância. Porque: bloquear por tudo treina a equipe a desligar a regra.
11. **DEVE** usar limiar (por contagem ou por percentual) quando uma taxa pequena de falha é esperada e tolerável, com dois níveis: aviso e bloqueio. Porque: a maioria das fontes reais tem ruído de fundo, e zero tolerância gera falsos bloqueios.
12. **DEVE** isolar registros inválidos em área de quarentena com: o registro original intacto, a regra violada, o motivo, o identificador do lote, o instante e a versão da regra. Porque: sem isso o registro não é reprocessável nem auditável.
13. **DEVE** garantir que a quarentena de registro nunca descarta silenciosamente: toda linha de entrada termina em exatamente um destino (aceita ou rejeitada), e `entrada = aceitas + rejeitadas` é verificado. Porque: perda silenciosa é o defeito mais grave e mais difícil de detectar.
14. **DEVE** ter um caminho de liberação da quarentena: corrigir a origem ou a regra e reinserir os rejeitados **na entrada** da transformação do lote de origem, com a mesma deduplicação, sobrevivência por versão e auditoria do fluxo normal (ver [backfill e reprocessamento](./07-backfill-e-reprocessamento.md)). Porque: quarentena sem saída é um depósito de dados perdidos, e gravar o liberado direto no destino sobrescreve uma versão mais nova publicada enquanto ele esperava.
15. **DEVE** aplicar quarentena de lote, e não de registro, quando o defeito é estrutural (esquema quebrado, lote truncado, taxa de falha acima do limiar de bloqueio, total que não reconcilia). Porque: nesse caso o restante do lote também é suspeito.
16. **DEVE** implementar o disjuntor de modo que a falha bloqueante interrompa as etapas dependentes e marque o lote como retido, sem apagar o último dado publicado. Porque: o consumidor deve continuar vendo o dado anterior, íntegro, e não um vazio.
17. **DEVE** registrar o resultado de toda verificação, passando ou falhando, de forma consultável: regra, lote, valor medido, limiar, resultado, instante. Porque: tendência de qualidade só existe se o histórico existe; é a base da observabilidade (ver [observabilidade de dados](./17-observabilidade-de-dados.md)).
18. **DEVE** reconciliar origem e destino com ao menos contagem de linhas e soma das colunas aditivas críticas, por partição ou lote. Porque: igualdade de contagem sozinha não prova que os valores chegaram; soma sozinha não prova que as linhas chegaram.
19. **DEVE** reconciliar sobre um corte consistente: o mesmo intervalo, o mesmo critério de filtro e, quando a origem muda durante a leitura, um instantâneo ou janela estável. Porque: inserções e remoções concorrentes geram divergência falsa.
20. **DEVE** reconciliar por chave e por hash de linha quando o dado é financeiro, regulatório ou irreversível. Porque: somas iguais podem esconder erros que se compensam.
21. **DEVERIA** perfilar a fonte antes de escrever regras e depois periodicamente, comparando com o perfil anterior. Porque: o perfil revela domínios, nulos e distribuições reais, e a deriva do perfil antecipa quebras.
22. **DEVERIA** aceitar regras sugeridas por perfilamento automático apenas como rascunho revisado por quem conhece o dado. Porque: a regra sugerida descreve o que os dados são hoje, não o que deveriam ser.
23. **DEVERIA** acompanhar métricas de qualidade ao longo do tempo (completude, taxa de rejeição, volume, atualidade) e alertar por anomalia, além de limites fixos. Porque: limite fixo não pega degradação gradual.
24. **DEVERIA** marcar, em cada linha publicada, um indicador de qualidade ou a versão da regra aplicada, quando os consumidores precisarem distinguir dado limpo de dado duvidoso. Porque: permite decisão por consumo sem republicar.
25. **DEVERIA** tratar duplicata com chave natural ou de negócio, escolher regra determinística de sobrevivência (o mais recente por instante de origem, com desempate estável) e registrar quais foram descartadas. Porque: deduplicação não determinística gera resultados diferentes a cada reprocessamento.
26. **DEVERIA** tratar duplicata aproximada (mesma entidade com grafia diferente) em etapa separada, com critério de correspondência e limiar explícitos, e nunca misturada à unicidade da chave. Porque: unicidade exata é verificável; correspondência aproximada é probabilística.
27. **DEVERIA** verificar referências órfãs por relacionamento declarado entre conjuntos, com política explícita: rejeitar a linha filha, manter com chave "desconhecida" ou reter o lote até a dimensão chegar. Porque: dado filho que chega antes do pai é comum em fontes assíncronas.
28. **EVITAR** verificações que dependem do resultado da própria transformação para se validar (testar a saída contra ela mesma). Porque: um erro sistemático passa nos dois lados.
29. **EVITAR** regras com limiares arbitrários, nunca revisados. Porque: viram falsos positivos crônicos ou falsos negativos permanentes.
30. **EVITAR** corrigir dado dentro da verificação (alterar valores para passar). Porque: verificar e corrigir são papéis distintos; a correção é transformação, versionada e auditável.
31. **EVITAR** concentrar toda a verificação no fim do pipeline. Porque: o defeito aparece longe da causa e o custo de reprocessar é máximo.

Escopo vizinho, tratado em outros tópicos: validação de entrada na aplicação em [erros e validação](../erros-e-validacao/); chaves, restrições e integridade referencial no banco transacional em [banco de dados](../banco-de-dados/INDICE.md); reconciliação com sistemas externos e financeira em [integração e legado](../integracao-e-legado/) e [componentes comuns de produto](../componentes-comuns-de-produto/); monitoramento contínuo e incidentes em [observabilidade de dados](./17-observabilidade-de-dados.md); testes do código do pipeline em [testes de pipelines](./18-testes-de-pipelines-de-dados.md); expectativas acordadas com o produtor em [contratos de dados](./19-contratos-de-dados.md); rastrear a origem de um defeito em [linhagem](./20-linhagem-de-dados.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A violação invalida o uso do dado (chave nula, total fora da tolerância, esquema quebrado) | Regra bloqueante; disjuntor abre; lote retido | Aviso ou limiar |
| A violação degrada mas não invalida | Aviso com notificação ao dono e registro | Bloqueante se houver consumidor sensível |
| Falha atinge poucos registros isolados e independentes | Quarentena de registro; lote segue | Quarentena de lote |
| Taxa de falha acima do limiar de bloqueio, defeito estrutural ou lote truncado | Quarentena de lote; reter publicação | Quarentena de registro com aviso |
| Pequena taxa de falha é normal na fonte | Regra de limiar em dois níveis | Zero tolerância somente se o risco exigir |
| Plataforma suporta promoção atômica (troca de ponteiro, ramo, visão) | Gravar, auditar, publicar | Tabela de estágio e troca por renomeação ou partição; ou auditar após gravar e marcar o lote como não confiável |
| Latência é crítica e o consumidor tolera erro eventual | Auditoria assíncrona com aviso e correção posterior | Auditoria síncrona antes de publicar |
| Dado financeiro, regulatório ou irreversível | Reconciliação de métrica e de linha por chave | Só reconciliação de métrica por partição |
| Volume muito grande | Reconciliação de métrica por partição, hash por partição e amostragem por linha | Linha a linha em tudo |
| Regra afeta só linhas novas | Verificação incremental sobre o lote novo, com métricas acumuladas | Recalcular tudo apenas em carga completa |
| Duplicata com chave de negócio disponível | Deduplicação determinística na transformação | Correspondência aproximada em etapa à parte |
| Filho chega antes do pai | Política explícita de órfão: reter, manter com chave desconhecida ou rejeitar | Rejeitar direto só se o pai nunca chega depois |
| Regra nova, sem histórico | Rodar em modo aviso por um período, medir, depois decidir a severidade | Bloqueante imediato apenas se o risco justificar |
| Origem de verdade externa existe para a exatidão | Reconciliar com ela, com tolerância declarada | Plausibilidade por faixa e por perfil histórico |

> Nota (posição minoritária): parte dos autores recomenda que toda regra comece como bloqueante e só seja rebaixada com justificativa, por considerar aviso uma forma de ignorar o problema. A posição dominante é severidade por risco e por consumo, pois bloqueio indiscriminado leva a desligar a verificação. Outra divergência: alguns conjuntos de dimensões usam "integridade" no lugar de "unicidade", ou ampliam para dezenas de dimensões; o conjunto de seis é o mais adotado e é suficiente para começar.

## Checklist

**Ao planejar**

- [ ] Cada conjunto publicado tem consumidor, dono de qualidade e lista de colunas críticas.
- [ ] As seis dimensões foram avaliadas por conjunto, com decisão explícita do que não será medido.
- [ ] Cada regra tem severidade (bloqueante, aviso ou limiar), dono e destino da notificação.
- [ ] Os pontos de verificação estão definidos por camada: ingestão, transformação, publicação.
- [ ] O destino de quarentena existe, com esquema que guarda registro original, regra, motivo, lote e instante.
- [ ] Há caminho de liberação e reprocessamento idempotente dos rejeitados.
- [ ] A publicação é atômica, ou a alternativa de retenção do lote está definida.
- [ ] A política de duplicata e de órfão está escrita, com regra de sobrevivência determinística.
- [ ] A reconciliação origem-destino está desenhada: métricas, chave, corte consistente, tolerância.
- [ ] O perfilamento inicial da fonte foi feito e as regras sugeridas foram revisadas por humano.
- [ ] O histórico de resultados das verificações é persistido e consultável.

**Ao revisar**

- [ ] Toda linha de entrada termina em aceita ou rejeitada, e a identidade `entrada = aceitas + rejeitadas` é verificada.
- [ ] Nenhuma falha bloqueante é engolida, rebaixada ou contornada por código de verificação.
- [ ] O disjuntor retém o lote e preserva o último dado publicado.
- [ ] Os limiares têm justificativa e data de revisão.
- [ ] A reconciliação usa corte consistente e compara pelo menos contagem e soma.
- [ ] A quarentena não acumula sem dono: há contagem, idade e alerta de crescimento.
- [ ] Regras novas passaram por período em modo aviso antes de bloquear.
- [ ] As regras estão versionadas com o pipeline e o resultado registra a versão aplicada.
- [ ] Verificações não testam a saída contra ela mesma.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tudo bloqueante e a equipe desliga regras para publicar | Severidade por risco; limiar em dois níveis; aviso para o que só degrada |
| Tudo aviso e ninguém lê os alertas | Promover a bloqueante o que invalida o uso; dono nomeado por alerta |
| Linhas descartadas sem registro | Quarentena com motivo e identidade de contagem |
| Quarentena que só cresce | Alerta de idade e volume; processo de liberação e dono |
| Verificação só no fim do pipeline | Distribuir por camada; verificar na ingestão |
| Dado ruim já publicado quando a verificação roda | Gravar, auditar, publicar; promoção atômica |
| Pipeline inteiro para por 3 linhas ruins | Quarentena de registro com limiar de lote |
| Lote com 40% de falhas publicado "sem as ruins" | Quarentena de lote quando a taxa passa do limiar |
| Reconciliação só por contagem de linhas | Somar colunas aditivas, reconciliar por partição, hash quando necessário |
| Divergência falsa na reconciliação, intermitente | Corte consistente; janela estável; mesmo filtro nos dois lados |
| Deduplicação que muda de resultado a cada execução | Regra de sobrevivência determinística com desempate estável |
| Duplicata de entrega tratada como duplicata de negócio (ou o contrário) | Separar unicidade de entrega (chave de evento) da unicidade de entidade |
| Órfãos silenciosamente descartados por junção interna | Política explícita de órfão e métrica de contagem |
| Regra "gerada automaticamente" sem revisão | Perfilamento como rascunho; revisão por quem conhece o dado |
| Limiar fixo que nunca dispara na degradação lenta | Detecção de anomalia sobre a série de métricas |
| Correção de valores dentro da verificação | Separar: verificação decide, transformação versionada corrige |
| Sem histórico de resultados de qualidade | Persistir toda execução de regra |

## Exemplo agnóstico

Pipeline em lote com três pontos de verificação, quarentena de registro, quarentena de lote e promoção atômica.

```
-- Regras declarativas (versionadas com o pipeline)
-- limiar(...): fração das linhas do lote que a regra reprovou; cada regra tem o seu
-- nulo: toda regra de valor diz o que faz com ele; sem isso, a comparação com nulo passa calada
regras:
  - id: R01  alvo: pedido.id            tipo: nao_nulo           severidade: limiar(aviso>0%, bloqueio>1%)
  - id: R02  alvo: pedido.id            tipo: repetidos_no_lote  severidade: limiar(aviso>5%, bloqueio>30%)
                                                                  -- medida antes de deduplicar
  - id: R08  alvo: pedido.id            tipo: unico_no_estagio   severidade: bloqueante
                                                                  -- depois de deduplicar
  - id: R03  alvo: pedido.status        tipo: dominio(['novo','pago','enviado','cancelado'])  nulo: reprova
                                                                  severidade: limiar(aviso>0.5%, bloqueio>5%)
  - id: R04  alvo: pedido.valor         tipo: faixa(>=0)  nulo: reprova  severidade: limiar(aviso>0.1%, bloqueio>2%)
  - id: R05  alvo: pedido.cliente_id    tipo: referencia(cliente.id)  nulo: reprova
                                                                  severidade: limiar(aviso>1%, bloqueio>10%)
                                                                  politica_orfao: manter_com_chave_desconhecida
  - id: R06  alvo: lote                 tipo: atualidade(max_atraso=2h)  severidade: bloqueante
  - id: R07  alvo: lote                 tipo: volume, contra a mediana dos 14 lotes
                                                                  severidade: aviso fora de 0.7x a 1.5x;
                                                                  bloqueante se vazio ou abaixo de 0.1x,
                                                                  salvo dia marcado sem movimento no calendário

-- 1) Ingestão
lote = ler_origem(janela)
verificar(lote, [R06, R07, esquema_esperado])      -- falha bloqueante: reter lote, abrir disjuntor
gravar(bruto, lote)                                 -- bruto imutável
reconciliar(origem = fonte.totais(janela), destino = bruto(lote),
            metricas = [contagem_linhas, soma(valor)])  -- totais lidos na fonte com o mesmo corte

-- 2) Transformação, linha a linha
para cada linha em bruto(lote):
    falhas = avaliar(linha, [R01, R03, R04])
    se falhas.vazio:  aceitas.adicionar(normalizar(linha))
    senao:            quarentena.adicionar({linha_original, regra: falhas, lote_id, instante, versao_regras})

verificar(aceitas, [R02])
aceitas = deduplicar(aceitas, chave = id,
                     sobrevivente = maior(instante_origem), desempate = menor(id_de_entrega))

-- Identidade de contagem (obrigatória)
assert contagem(bruto(lote)) == contagem(aceitas) + contagem(quarentena) + contagem(duplicatas_descartadas)

-- Limiar de lote
se contagem(bruto(lote)) == 0: publicar partição vazia só se o calendário prevê dia sem movimento; parar
para cada regra com limiar:
    taxa = contagem(linhas reprovadas pela regra) / contagem(bruto(lote))
    se taxa > regra.bloqueio:   reter_lote(lote); abrir_disjuntor(); notificar(dono); parar
    senao se taxa > regra.aviso: notificar(dono)

-- 3) Publicação: gravar, auditar, publicar
gravar(estagio, enriquecer(aceitas))                -- invisível ao consumidor
verificar(estagio, [R05, R08, consistencia_entre_tabelas])
reconciliar(por = particao, tolerancia = 0, metricas = [contagem_linhas, soma(valor)],
            bruto(lote) == estagio + quarentena + duplicatas_descartadas)
            -- valor ilegível na quarentena não soma: contar à parte
registrar_resultados(lote_id, todas_as_verificacoes)   -- passou ou falhou
se alguma bloqueante falhou: reter_lote(lote); abrir_disjuntor(); parar   -- consumidor segue vendo a versão anterior
promover(estagio -> publicado)                      -- troca atômica de ponteiro

```

São duas reconciliações com perguntas diferentes: fonte contra bruto diz se a ingestão perdeu linha; bruto contra estágio diz se a transformação perdeu. Só a segunda não vê o que nunca chegou.

Liberação da quarentena: depois de corrigir a origem ou a regra, `reprocessar(lote_id)` executa de novo a transformação do lote inteiro, com a linha corrigida no lugar da rejeitada: mesmas regras, mesma deduplicação, mesma auditoria. Em destino mesclado por chave, a linha só grava se a versão dela for maior que a publicada; agregados recalculam as partições afetadas. O que continuar reprovado é marcado como rejeitado definitivo, com motivo.

## Referências

**Livros**

- Ralph Kimball e Joe Caserta, *The Data Warehouse ETL Toolkit*, cap. 4 (limpeza e conformação: telas de qualidade, tabela de eventos de erro, dimensão de auditoria) — https://oreilly.com/library/view/the-data-warehouse/9780764567575/ch04.html — (não aberto: citado por conhecimento consolidado; a página retornou acesso negado) — embasa: telas de qualidade em pontos do pipeline, registro de eventos de erro, indicador de qualidade por linha; confirmado pela fonte aberta do Kimball Group abaixo.

**Artigos/papers**

- Richard Wang e Diane Strong, "Beyond Accuracy: What Data Quality Means to Data Consumers", 1996 — https://web.mit.edu/tdqm/www/tdqmpub/beyondaccuracy_files/beyondaccuracy.html — embasa: categorias intrínseca, contextual, de representação e de acesso, e a ideia de que qualidade é medida pelo uso.
- Sebastian Schelter et al., "Automating Large-Scale Data Quality Verification", VLDB 2018 — https://www.vldb.org/pvldb/vol11/p1781-schelter.pdf — embasa (apenas pela estrutura do documento; o texto corrido não pôde ser extraído): testes unitários para dados, cálculo incremental de métricas, sugestão de restrições e detecção de anomalias.

**Blogs**

- lakeFS, "Data Engineering Patterns: Write-Audit-Publish" — https://lakefs.io/blog/data-engineering-patterns-write-audit-publish/ — embasa: padrão gravar-auditar-publicar, publicação por fusão de ramo, troca de visão ou de tabela, consumidor continua vendo o dado anterior em caso de falha, custo de latência.
- Kimball Group, esquema dimensional de eventos de erro (qualidade de dados) — https://www.kimballgroup.com/?p=19414 — embasa: telas de qualidade do sistema de origem ao destino, tabela fato de eventos de erro e tabela de detalhe por coluna.

**Sites/guias de referência**

- DAMA UK via gov.uk, "Meet the data quality dimensions" — https://www.gov.uk/government/news/meet-the-data-quality-dimensions — embasa: as seis dimensões, definições e exemplos de medição.
- Documentação do Great Expectations, visão geral do GX Core — https://docs.greatexpectations.io/docs/core/introduction/gx_overview — embasa: expectativa como asserção declarativa, suíte, definição de validação, resultado de validação, execução por orquestrador e ações sobre resultados.
- Documentação do dbt, testes de dados — https://docs.getdbt.com/docs/build/data-tests — embasa: testes singulares e genéricos, teste passa com zero linhas, severidade aviso ou erro, limiares por contagem, armazenamento das linhas que falharam.
- Repositório do Deequ — https://github.com/awslabs/deequ — embasa: verificações de restrições sobre métricas, repositório de métricas ao longo do tempo, perfilamento, sugestão de restrições, análise incremental, detecção de anomalias.
- Documentação do Soda, reconciliação de dados — https://docs.soda.io/data-testing/data-reconciliation — embasa: reconciliação de métrica e de linha, limiares de tolerância, reconciliação por métrica como primeira camada, filtro para lotes incrementais, chave única não nula, corte sem alteração concorrente.
