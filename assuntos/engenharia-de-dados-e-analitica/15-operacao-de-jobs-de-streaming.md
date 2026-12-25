---
assunto: engenharia-de-dados-e-analitica
topico: operacao-de-jobs-de-streaming
resumo: "Como manter jobs de streaming com estado em produção: atualizar versão preservando estado, evoluir schema do estado, reprocessar por repetição do log, ler sinais de atraso e contrapressão, dimensionar e tratar registros inválidos."
quando_ler: "ao implantar nova versão de um job contínuo com estado, ao recalcular histórico, ao definir alertas e dimensionamento de um job, ou ao desenhar o tratamento de registros que o job não processa"
relacionados: [engenharia-de-dados-e-analitica/10-fundamentos-de-processamento-de-streams, engenharia-de-dados-e-analitica/11-janelas-watermarks-e-dados-atrasados, engenharia-de-dados-e-analitica/12-estado-checkpoints-e-exatamente-uma-vez, engenharia-de-dados-e-analitica/07-backfill-e-reprocessamento, engenharia-de-dados-e-analitica/14-unificacao-de-lote-e-stream, engenharia-de-dados-e-analitica/16-qualidade-de-dados, engenharia-de-dados-e-analitica/17-observabilidade-de-dados, engenharia-de-dados-e-analitica/19-contratos-de-dados, mensageria-e-processamento-assincrono, observabilidade-e-operacao, entrega-continua]
---
# Operação e evolução de jobs de streaming

## Conceitos

**Job de streaming com estado** é um processo contínuo cujo resultado depende de dois insumos: a posição de leitura no log de entrada e o estado local acumulado (contadores, janelas abertas, tabelas de junção, deduplicação). Parar o job sem preservar os dois insumos perde ou duplica resultados. Toda operação neste tópico existe para trocar código, parâmetros ou infraestrutura de um job que não pode ficar parado nem esquecer o que já viu.

Modelo mental: o estado é um **artefato versionado**, com formato, dono e ciclo de vida próprios, separado do código. O código muda a cada release; o estado só muda de formato por migração explícita.

Vocabulário:

- **Ponto de salvamento (savepoint)**: imagem consistente do estado e das posições de leitura, disparada por um operador humano ou pela automação, mantida até ser descartada de propósito. Serve para atualizar versão, mudar paralelismo, migrar de infraestrutura e bifurcar um job. Difere do **checkpoint**, que é automático, periódico e destinado só à recuperação de falhas (ver [12](./12-estado-checkpoints-e-exatamente-uma-vez.md)).
- **Identidade estável de operador**: nome explícito dado a cada operador com estado; é a chave que liga o estado salvo ao operador do código novo. Sem ele, a identidade é derivada da topologia e muda quando a topologia muda.
- **Grupos de chaves (key groups) e paralelismo máximo**: o espaço de chaves é dividido em um número fixo de fatias, distribuídas entre as instâncias. Esse número fixo define o teto de escalabilidade do estado e **não muda** depois que o estado existe, sem reconstruir o estado.
- **Evolução de schema do estado**: mudança do formato dos valores guardados (campo novo, campo removido, tipo ampliado) com migração na restauração.
- **Reprocessamento por repetição do log (replay)**: reiniciar a leitura do log de entrada de um ponto antigo para recalcular resultados com a lógica nova. Exige log retido pelo período a recalcular.
- **Implantação lado a lado**: a versão nova roda ao mesmo tempo que a antiga, escrevendo em saída separada; o consumo troca para a nova quando ela alcança a entrada.
- **Atraso de consumo (consumer lag)**: distância entre a posição do job e o fim do log, em registros ou em tempo. **Atraso de watermark**: distância entre o relógio de parede e o watermark do job (ver [11](./11-janelas-watermarks-e-dados-atrasados.md)).
- **Contrapressão (backpressure) dentro do job**: operador que não consegue entregar sua saída porque o seguinte está lento; o sinal sobe até a fonte. Contrapressão no transporte entre sistemas pertence a [mensageria](../mensageria-e-processamento-assincrono/).
- **Fila de quarentena (dead-letter) do job**: destino separado para registros que o job não consegue processar, preservando o registro original e o motivo.

O que este tópico não cobre: operação e dimensionamento do broker ou das filas ([mensageria](../mensageria-e-processamento-assincrono/)); alertas genéricos e resposta a incidentes ([observabilidade e operação](../observabilidade-e-operacao/)); estratégias gerais de implantação ([entrega contínua](../entrega-continua/)); verificações de qualidade e política de quarentena em si ([16](./16-qualidade-de-dados.md)).

## Regras

### Identidade e preparo para evoluir

1. **DEVE** atribuir identidade explícita e estável a todo operador com estado desde a primeira versão. Porque: identidades derivadas da topologia mudam quando se insere, remove ou reordena um operador, e a restauração falha ou, pior, associa o estado ao operador errado.
2. **DEVE** fixar o paralelismo máximo (número de grupos de chaves) com folga para o crescimento previsto, antes de o estado existir. Porque: mudar esse valor depois exige reconstruir o estado; valor baixo trava a escala, valor muito alto aumenta custo de metadados e de memória.
3. **DEVE** usar, em todo estado que pode evoluir, tipos serializados com suporte a evolução (registros com esquema versionado e regras de compatibilidade). **EVITAR** serialização genérica por reflexão ou binária opaca no estado. Porque: formatos opacos não permitem migração e obrigam a recalcular tudo do log.
4. **EVITAR** evoluir a chave do estado (tipo, campos, ordem). Porque: mudar a chave pode fundir chaves antes distintas ou reparticionar o estado de modo não determinístico; a mudança de chave é sempre uma reconstrução, não uma migração.
5. **DEVE** definir o período de retenção do log de entrada a partir do maior reprocessamento que o negócio aceita fazer, e do intervalo entre pontos de salvamento retidos. Porque: sem log retido, não há repetição; o ponto de salvamento só vale se o log ainda contém tudo desde a posição nele gravada.
6. **DEVERIA** manter a posição inicial de leitura configurada de modo que uma fonte sem estado restaurado continue de onde a versão antiga parou, não do início nem do fim. Porque: ao descartar estado de um operador de leitura, o job volta à posição configurada e pode reler ou pular dados.

### Atualização de versão com estado

7. **DEVE** atualizar versão por **parar com ponto de salvamento** (operação atômica: salva e encerra) e iniciar a versão nova a partir dele. **EVITAR** salvar com o job rodando e depois matá-lo. Porque: entre o salvamento e a morte o job emite resultados que a versão nova reemite ao restaurar, gerando duplicatas em saídas que não são idempotentes.
8. **DEVE** tratar o ponto de salvamento como pré-condição reversível: guardar o último ponto compatível com a versão anterior até a nova versão provar estabilidade. Porque: reverter exige restaurar a versão antiga a partir de um estado ainda legível por ela.
9. **DEVE** lembrar que o job só desfaz o próprio estado; **não** desfaz escritas em sistemas externos. Porque: reverter para um ponto antigo reemite saídas já entregues; só destinos idempotentes (upsert por chave determinística) ou transacionais com confirmação por checkpoint toleram isso.
10. **DEVE** permitir descartar estado de operador removido apenas de forma consciente e registrada, nunca por padrão. Porque: restauração que ignora estado "sobrando" mascara erro de identidade e apaga dados válidos em silêncio.
11. **DEVE** versionar o plano de consulta em jobs declarativos (SQL de streaming) e restaurar com o plano compilado antes. Porque: o planejador pode escolher plano diferente após atualização e a estrutura de estado muda, invalidando o ponto de salvamento.
12. **DEVERIA** validar a versão nova restaurando uma cópia do ponto de salvamento em ambiente isolado, com destinos de escrita de teste, antes de produção. Porque: incompatibilidade de estado só aparece na restauração, não na compilação.

### Evolução do schema do estado

13. **DEVE** classificar a mudança antes de aplicá-la:
    - campo acrescentado, com valor padrão definido: migração automática na restauração;
    - campo removido: migração automática, valor descartado nos pontos seguintes;
    - tipo alterado ou ampliado: só se o formato serializado declara regra de resolução entre versões; caso contrário, migração por programa dedicado;
    - chave, nome do tipo ou forma de agrupamento: reconstrução.
    Porque: a classe da mudança decide entre "restaurar e seguir", "migrar o ponto de salvamento offline" e "recalcular do log".
14. **DEVE** migrar estados que o mecanismo automático não cobre por **programa offline sobre o ponto de salvamento** (lê o estado salvo, transforma, grava novo ponto), em vez de editar a lógica do job para aceitar dois formatos para sempre. Porque: dupla leitura permanente acumula dívida e esconde a versão real do estado.
15. **DEVERIA** semear o estado de um job novo a partir de dados históricos (carga do estado a partir de armazenamento de lote) quando o log não cobre o histórico necessário. Porque: repetir o log inteiro só é possível se o log ainda existe; a semeadura é a alternativa quando ele já expirou.
16. **EVITAR** mudar semântica de uma agregação (por exemplo, trocar a definição de "ativo") mantendo o estado antigo. Porque: o estado acumulado reflete a definição antiga; misturar dá resultados incoerentes que nenhuma migração de formato corrige. Nesse caso, reprocessar.

### Reprocessamento e mudança de lógica

17. **DEVE** reprocessar o histórico por **implantação lado a lado**: iniciar uma segunda instância do job com a lógica nova, lendo o log desde o ponto desejado, escrevendo em destino separado, com grupo de consumo, identificadores de transação e armazenamento de checkpoint próprios; trocar o consumo quando ela alcançar o fim; descartar a instância e o destino antigos. Porque: a instância antiga continua servindo sem interrupção e a troca é reversível; com identidade compartilhada, as duas dividem partições ou derrubam as transações uma da outra.
18. **DEVE** isolar o destino do reprocessamento (tabela, partição ou versão da saída próprios) e trocar por **troca atômica** de ponteiro, não por sobrescrita incremental. Porque: leitores veem ou a versão antiga completa ou a nova completa, nunca uma mistura.
19. **DEVE** limitar a taxa de leitura e de escrita do reprocessamento (ou dar a ele cota própria) quando compartilha broker, banco ou sistema servidor com a produção. Porque: a repetição lê o log à velocidade máxima e pode saturar o transporte e o destino, degradando quem está online.
20. **DEVERIA** dar à instância de reprocessamento paralelismo maior que o da operação normal. Porque: o reprocessamento é limitado por vazão, e a instância é descartável.
21. **DEVE** planejar capacidade para o período de sobreposição: o dobro de armazenamento de saída e de leitura do log durante a repetição. Porque: as duas versões coexistem até a troca.
22. **DEVERIA** usar o mesmo código para o fluxo contínuo e para a repetição, mudando só a origem e a taxa de leitura. Porque: manter dois códigos (lote e fluxo) para o mesmo cálculo é a fonte clássica de divergência; ver [14](./14-unificacao-de-lote-e-stream.md) e [07](./07-backfill-e-reprocessamento.md).
23. **DEVE** tratar reprocessamento de poucas horas (bug recente) como **restaurar estado e posição juntos**, do mesmo checkpoint ou ponto de salvamento anterior ao bug, com a lógica corrigida, estado compatível e saída idempotente. Voltar só a posição de leitura serve apenas a job sem estado. Sem ponto anterior ao bug, implantar lado a lado (regra 17). Porque: posição antiga com estado atual soma os mesmos eventos de novo e mantém o erro já acumulado; sem idempotência, a repetição duplica o que foi corretamente entregue.

### Sinais de que o job não acompanha

24. **DEVE** monitorar, por job, ao menos: (a) atraso de consumo em tempo e em registros; (b) atraso de watermark; (c) fração de tempo ocupado, ocioso e em contrapressão por operador; (d) duração, tamanho e taxa de falha dos checkpoints; (e) tamanho do estado ao longo do tempo; (f) contagem de reinícios; (g) vazão de entrada e de saída. Porque: cada sinal localiza uma classe de problema distinta; sem o conjunto, só se percebe a falha quando o consumidor reclama.
25. **DEVE** interpretar os sinais em conjunto:
    - atraso de consumo crescendo com operador ocupado: falta capacidade de computação, ou há uma chave quente;
    - atraso crescendo com contrapressão que nasce no destino: o destino é o gargalo, escalar o job não ajuda;
    - atraso estável mas atraso de watermark crescendo: uma partição ociosa ou lenta segura o watermark, ou há dado atrasado em excesso (ver [11](./11-janelas-watermarks-e-dados-atrasados.md));
    - checkpoints demorando e alinhamento longo: reflexo de contrapressão, tratar a causa, não o checkpoint;
    - tamanho de estado crescendo sem parar: falta de expiração de estado ou chave de cardinalidade ilimitada;
    - reinícios repetidos: falha determinística (registro venenoso, falta de memória), não oscilação.
    Porque: tratar o sintoma errado (por exemplo, aumentar paralelismo diante de destino lento) gasta recurso sem resolver.
26. **DEVE** localizar o gargalo seguindo a contrapressão até o primeiro operador **ocupado** (não em contrapressão) a jusante. Porque: operadores em contrapressão esperam o seguinte; o ocupado é quem de fato limita.
27. **DEVE** alertar por **tendência** (atraso crescendo por N minutos) e por limite absoluto ligado a um objetivo de frescor, não por picos instantâneos. Porque: rajadas curtas de atraso são normais e se recuperam; o crescimento sustentado indica falta de capacidade.
28. **EVITAR** usar apenas o atraso em número de registros. Porque: o mesmo número significa tempos muito diferentes conforme a taxa de entrada; o atraso em tempo é o que se compara ao objetivo de frescor.

### Dimensionamento

29. **DEVE** dimensionar pela taxa de pico sustentada, com folga para recuperar atraso acumulado (a taxa de processamento precisa exceder a de entrada para o atraso diminuir). Porque: um job exatamente na capacidade nunca recupera o atraso após uma parada.
30. **DEVE** escalar com troca de paralelismo por ponto de salvamento (ou por reinício automático a partir do último checkpoint, quando a plataforma suporta), sempre dentro do teto do paralelismo máximo. Porque: o estado é redistribuído pelos grupos de chaves; passar do teto exige reconstrução.
31. **DEVE** limitar o paralelismo dos operadores **de leitura** ao número de partições da entrada; instâncias de leitura além dele ficam ociosas. Operadores depois de uma redistribuição por chave podem ter paralelismo maior. Porque: o particionamento do log limita só a leitura, não o processamento seguinte.
32. **DEVERIA** automatizar o escalonamento apenas com histerese (janela de estabilização e intervalo mínimo entre mudanças) e com limites mínimo e máximo. Porque: cada mudança reinicia o job e reprocessa desde o último checkpoint; oscilar custa mais que o atraso evitado.
33. **DEVERIA** escolher o armazenamento de estado pelo tamanho e pelo padrão de acesso: estado que cabe em memória favorece latência; estado maior que a memória exige armazenamento local em disco com checkpoints incrementais. Porque: estado grande em memória causa pausas e perda de instância por falta de memória.
34. **DEVE** tratar o intervalo de checkpoint como objetivo de recuperação: é o máximo de dado reprocessado após falha e, em saídas transacionais, o atraso até o resultado ficar visível. Porque: intervalo curto aumenta custo, longo aumenta perda de tempo na recuperação e latência de visibilidade.
35. **EVITAR** chaves quentes sem tratamento (pré-agregação local, divisão da chave com recombinação). Porque: uma instância sobrecarregada limita todo o job e escalar o paralelismo não ajuda.

### Registros inválidos e quarentena

36. **DEVE** definir, para cada tipo de falha, uma política explícita: **descartar com contagem**, **desviar para quarentena** ou **parar o job**. Porque: o padrão implícito (exceção sem tratamento) derruba o job e, ao reiniciar, ele relê o mesmo registro e falha de novo, num laço sem fim.
37. **DEVE** desviar para quarentena o registro que falha por conteúdo (campo ausente, tipo errado, valor fora do domínio, falha de desserialização), preservando: carga original em bytes, origem (partição e posição), horário, versão do job e motivo. Porque: sem a carga original e a posição, não há como corrigir e reinjetar.
38. **DEVE** tratar falha **transitória** (dependência externa indisponível) por reexecução limitada com recuo progressivo, e só depois por quarentena. **EVITAR** descartar por falha transitória. Porque: perde dado válido por um problema temporário.
39. **DEVE** parar o job (falha visível) quando a taxa de registros inválidos passa de um limiar. Porque: taxa alta indica mudança de contrato do produtor ou defeito do job, não ruído; seguir adiante despeja o fluxo inteiro na quarentena (ver [19](./19-contratos-de-dados.md)).
40. **DEVE** medir e alertar o volume e a idade da quarentena. Porque: quarentena sem dono vira descarte permanente disfarçado.
41. **DEVERIA** prever o caminho de **reinjeção**: após corrigir a causa, reprocessar os registros da quarentena por um job ou etapa dedicada, com a mesma lógica, para a mesma saída, sem duplicar: a mesma deduplicação e a mesma guarda de versão do fluxo principal valem, para que o registro antigo não sobrescreva um mais novo. A política geral de qualidade está em [16](./16-qualidade-de-dados.md).
42. **EVITAR** desviar para quarentena dentro de operador com estado de modo que o estado já tenha sido alterado parcialmente. Porque: o registro rejeitado deixa efeito colateral no estado; validar na entrada do job, antes de qualquer operador com estado.

### Recuperação após perda de estado

43. **DEVE** classificar a perda: (a) falha de instância com checkpoint disponível: restauração automática; (b) checkpoint corrompido ou ausente, ponto de salvamento disponível: restaurar dele e reprocessar o intervalo; (c) nenhum estado utilizável: reconstruir do log (repetição) ou semear de armazenamento de lote. Porque: cada caso tem custo e janela de indisponibilidade distintos.
44. **DEVE** armazenar checkpoints e pontos de salvamento em armazenamento durável, fora das instâncias de computação, e alcançável pelo mesmo caminho a partir de qualquer instalação. Porque: estado só em disco local some com a instância; caminho diferente impede restaurar em outra instalação.
45. **DEVE** garantir alta disponibilidade do coordenador do job (metadados de checkpoints e do grafo). Porque: o coordenador único é ponto único de falha da recuperação.
46. **DEVERIA** ensaiar a reconstrução do estado do log periodicamente e medir o tempo. Porque: o tempo de reconstrução define o pior caso de indisponibilidade e só é conhecido testando.
47. **DEVE** retestar a restauração após cada mudança de versão do mecanismo de processamento, respeitando a matriz de compatibilidade de pontos de salvamento entre versões; atualizar o mecanismo em etapas, não em saltos. Porque: o formato interno do ponto de salvamento só é garantido entre versões suportadas.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Mudança de código sem alterar formato do estado | Parar com ponto de salvamento, subir a versão nova a partir dele | Siga as linhas abaixo |
| Campo acrescentado ou removido em tipo com esquema versionado | Restaurar do ponto de salvamento e deixar a migração automática atuar | Migrar offline o ponto de salvamento |
| Tipo de valor alterado sem regra de resolução | Programa offline que reescreve o estado | Reconstruir do log |
| Chave do estado ou semântica da agregação mudou | Reprocessar lado a lado desde o log | Semear estado de armazenamento de lote se o log expirou |
| Log cobre o intervalo a recalcular | Instância lado a lado lendo o log, destino novo, troca atômica | Carga em lote do histórico + log para o recente (ver [07](./07-backfill-e-reprocessamento.md)) |
| Bug recente, saída idempotente, e há checkpoint ou ponto de salvamento anterior a ele | Restaurar estado e posição desse ponto com a lógica corrigida | Lado a lado com destino novo |
| Reprocessamento disputa recurso com produção | Limitar taxa e dar cota própria | Janela de baixa carga |
| Atraso cresce, operador ocupado | Aumentar paralelismo (dentro do teto) ou tratar chave quente | Seguir a contrapressão até o destino |
| Contrapressão nasce no destino | Escalar ou otimizar o destino, agrupar escritas | Escalar o job apenas se o gargalo for o operador |
| Atraso de watermark cresce com atraso de consumo estável | Verificar partição ociosa e política de ociosidade da fonte | Revisar atraso permitido de dados tardios (ver [11](./11-janelas-watermarks-e-dados-atrasados.md)) |
| Teto de paralelismo máximo atingido | Reconstruir o estado com teto maior (programa offline ou repetição) | Não há atalho |
| Falha por conteúdo do registro | Quarentena com carga original e motivo | Parar o job se a taxa passar do limiar |
| Falha por dependência externa indisponível | Reexecução com recuo, depois quarentena | Parar o job se persistir |
| Escalonamento automático desejado | Janela de estabilização, intervalo mínimo e limites | Escala manual por ponto de salvamento |
| Estado maior que a memória útil | Armazenamento em disco local com checkpoints incrementais | Estado em memória |

> Nota (posição minoritária): parte da literatura de arquitetura em lambda mantém um caminho de lote separado para reprocessar e o fluxo só para o recente. A posição dominante em operação de streaming é a de caminho único (arquitetura em kappa): o mesmo job, repetido sobre o log, refaz o histórico. O caminho de lote separado continua razoável quando o histórico é de centenas de terabytes, está só em armazenamento de lote, ou a repetição saturaria sistemas online.

> Nota (posição minoritária): alguns autores defendem restaurar sempre de checkpoint retido e nunca de ponto de salvamento. A posição adotada aqui é a inversa para atualização planejada, porque só o ponto de salvamento é garantido como portátil entre versões e infraestruturas e é retido por decisão humana; o checkpoint é para falha.

## Checklist

**Ao planejar**

- [ ] Todo operador com estado tem identidade explícita e estável.
- [ ] Paralelismo máximo definido com folga e registrado como decisão.
- [ ] Tipos de estado com suporte a evolução; chave de estado considerada imutável.
- [ ] Retenção do log cobre o maior reprocessamento aceito e o intervalo entre pontos de salvamento.
- [ ] Destinos idempotentes ou transacionais, ou o risco de duplicata aceito por escrito.
- [ ] Posição de leitura inicial definida para o caso de estado descartado.
- [ ] Política por tipo de falha: descartar, quarentena, parar; limiar de taxa de inválidos.
- [ ] Objetivo de frescor definido e traduzido em alerta de atraso em tempo.
- [ ] Intervalo de checkpoint justificado como objetivo de recuperação.
- [ ] Armazenamento de checkpoints durável, com alta disponibilidade do coordenador.
- [ ] Procedimento de reconstrução do estado ensaiado e cronometrado.

**Ao revisar**

- [ ] A mudança foi classificada: só código, schema compatível, schema incompatível, chave/semântica.
- [ ] A versão nova foi restaurada de cópia do ponto de salvamento em ambiente isolado.
- [ ] A parada usa ponto de salvamento atômico, não salvar e matar.
- [ ] Ponto de salvamento anterior retido até a nova versão estabilizar.
- [ ] Nenhum estado foi descartado sem registro explícito.
- [ ] Reprocessamento escreve em destino isolado com troca atômica.
- [ ] Taxa do reprocessamento limitada; capacidade da sobreposição prevista.
- [ ] Sinais de atraso, watermark, contrapressão, checkpoint, estado e reinícios no painel e com alertas de tendência.
- [ ] Quarentena tem dono, alerta de volume e idade e caminho de reinjeção.
- [ ] Escalonamento automático tem limites e histerese.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Restauração falha após inserir um operador novo na topologia | Identidade explícita em todo operador com estado desde o início |
| Restauração "funciona" mas contadores estão errados após mudança de topologia | Estado associado ao operador errado por identidade derivada; exigir identidade explícita e proibir descarte automático de estado |
| Duplicatas no destino após deploy | Parada atômica com ponto de salvamento; destino idempotente ou transacional |
| Job reinicia em laço sempre no mesmo ponto | Registro venenoso sem política de falha; quarentena por conteúdo e limiar de parada |
| Quarentena cresce sem ninguém olhar | Dono, alerta de volume e idade, rotina de reinjeção |
| Atraso crescendo e a resposta é "dobrar paralelismo" sem efeito | Seguir a contrapressão até o primeiro operador ocupado; pode ser o destino ou uma chave quente |
| Instâncias ociosas após escalar | Paralelismo da leitura acima do número de partições da entrada; aumentar só o dos operadores após a redistribuição |
| Escala oscilando, job reiniciando várias vezes por hora | Janela de estabilização, intervalo mínimo e limites no escalonador |
| Impossível escalar além de certo ponto | Paralelismo máximo baixo fixado no início; reconstruir o estado com teto maior |
| Reprocessamento derruba banco ou broker de produção | Limitar taxa, cota própria, destino isolado |
| Leitores veem resultado parcialmente recalculado | Troca atômica de ponteiro entre versões completas |
| Duas bases de código (lote e stream) com resultados diferentes | Mesmo código sobre o log, repetição como modo de execução (ver [14](./14-unificacao-de-lote-e-stream.md)) |
| Estado só em disco local, perdido com a instância | Checkpoints e pontos de salvamento em armazenamento durável externo |
| Restauração impossível após atualizar o mecanismo | Seguir matriz de compatibilidade, atualizar em etapas, retestar restauração |
| Estado cresce indefinidamente | Expiração de estado por tempo de vida, limite de cardinalidade, revisão da chave |
| Alerta dispara em cada pico de segundos | Alertar por tendência sustentada e por objetivo de frescor |
| Migração de schema embutida no código como "lê os dois formatos" para sempre | Migração offline única do ponto de salvamento, depois remover o suporte ao formato antigo |

## Exemplo agnóstico

Cenário: job que conta pedidos por cliente em janelas de 1 hora e mantém um conjunto de pedidos já vistos (deduplicação). Mudança 1: acrescentar o campo `canal` ao valor do estado. Mudança 2: trocar a definição de "pedido válido", o que muda o resultado histórico.

```text
# Preparo permanente (versão 1 do job)
job.operador("dedup",      id="dedup-v1",     estado=Esquema("PedidoVisto",  versao=1))
job.operador("contagem_h", id="contagem-h",   estado=Esquema("ContagemHora", versao=1))
job.paralelismo_maximo = 512                 # decidido uma vez, com folga
job.fonte.posicao_inicial_sem_estado = "ultima_posicao_conhecida"
job.politica_falha = {
  conteudo:   QUARENTENA(destino="pedidos_quarentena", guarda=[carga, origem, motivo, versao_job]),
  transitoria: REEXECUTAR(max=5, recuo="exponencial") entao QUARENTENA,
  limiar:     PARAR_SE(taxa_invalidos > 2% em 10 min),
}

# Mudança 1: campo novo com valor padrao (migracao automatica)
ponto = job_v1.parar_com_ponto_de_salvamento()          # atomico: salva e encerra
Esquema("ContagemHora", versao=2, campos=[..., canal: texto = "desconhecido"])
verificar: restaurar(copia(ponto), job_v2, destinos=TESTE)   # ambiente isolado
job_v2.iniciar(a_partir_de=ponto)
manter(ponto) ate job_v2 estavel por 24h

# Mudanca 2: semantica mudou -> reprocessar lado a lado
job_v3 = job(logica="valido_v2", saida="pedidos_hora@v3",
             grupo_consumo="pedidos_hora_v3", prefixo_transacao="v3", checkpoints="ckpt/v3",
             paralelismo_leitura=n_particoes(log), paralelismo_calculo=4 * normal)
job_v3.ler(log, desde=inicio_do_periodo, taxa_maxima=cota_reprocessamento)
esperar ate job_v3.atraso_em_tempo < 1 minuto
consumidores.trocar_ponteiro("pedidos_hora", de="@v2", para="@v3")   # atomico
job_v2.parar(); descartar("pedidos_hora@v2") apos periodo_de_reversao

# Sinais lidos em conjunto
se atraso_consumo.cresce e operador.ocupado:           aumentar_paralelismo ou tratar_chave_quente
se atraso_consumo.cresce e contrapressao.nasce_em(destino): otimizar_destino
se atraso_watermark.cresce e atraso_consumo.estavel:   verificar_particao_ociosa
se checkpoint.alinhamento.longo:                       tratar_contrapressao
```

## Referências

**Livros**

- Fabian Hueske e Vasiliki Kalavri, *Stream Processing with Apache Flink*, cap. 10 (operação de jobs e aplicações de streaming: pontos de salvamento, atualização, monitoramento, escala) — https://www.google.com/books/feeds/volumes?q=isbn:9781491974292 (aberto: só a ficha do livro; o texto do capítulo não foi acessível) — embasa: escopo operacional do livro (execução contínua e manutenção) (não aberto: citado por conhecimento consolidado, cap. 10); as regras de atualização, escala e monitoramento foram confirmadas nas fontes abertas de site abaixo.
- Tyler Akidau, Slava Chernyak e Reuven Lax, *Streaming Systems*, cap. 8 e 10 (persistência, evolução e reprocessamento de pipelines) (não aberto: citado por conhecimento consolidado) — embasa: reprocessamento por repetição e armazenamento de estado como artefato versionado; confirmado por Kreps/LinkedIn abaixo.

**Artigos/papers**

- Paris Carbone et al., *State Management in Apache Flink: Consistent Stateful Distributed Stream Processing*, VLDB 2017 — https://www.vldb.org/pvldb/vol10/p1718-carbone.pdf (aberto, mas o PDF não pôde ser extraído como texto; não usado como fonte direta) — embasa: contexto de grupos de chaves e redistribuição de estado, confirmado pela documentação de escala abaixo.

**Blogs**

- Jay Kreps, *Questioning the Lambda Architecture* (resumo acessível) — https://dobachi.github.io/memo-blog/2020/01/13/Questioning-the-Lambda-Architecture — embasa: reprocessamento como problema central da evolução de sistemas em tempo real; custo de duas vezes o armazenamento de saída durante a repetição; necessidade de destino com alta vazão de escrita. (O texto original em oreilly.com retornou 403 e não foi aberto.)
- LinkedIn Engineering, *Stream Processing Hard Problems – Part 1: Killing Lambda* — https://www.linkedin.com/blog/engineering/data-streaming-processing/stream-processing-hard-problems-part-1-killing-lambda — embasa: reprocessamento completo com limite de taxa para não afetar a produção, mesclagem de saídas, rebobinar leitura após bug com processamento idempotente, limites de retenção e do armazenamento de estado, reprocessamento em lote para escalas de centenas de terabytes.

**Sites/guias de referência**

- Apache Flink, *Apache Kafka Connector* — https://nightlies.apache.org/flink/flink-docs-stable/docs/connectors/datastream/kafka/ — embasa: prefixo de transação único por aplicação, para que jobs paralelos não interfiram nas transações um do outro.
- Apache Flink, *Savepoints* — https://nightlies.apache.org/flink/flink-docs-stable/docs/ops/state/savepoints/ — embasa: identidade de operador, parada com ponto de salvamento, formatos canônico e nativo, descarte de estado não restaurado, mudança de paralelismo, modos de reivindicação, caveat de pontos intermediários.
- Apache Flink, *Upgrading Applications and Flink Versions* — https://nightlies.apache.org/flink/flink-docs-stable/docs/ops/upgrading/ — embasa: procedimento de atualização, compatibilidade de mudanças de operador, plano compilado em SQL, matriz de compatibilidade entre versões, efeitos colaterais externos e posição inicial de leitura.
- Apache Flink, *State Schema Evolution* — https://nightlies.apache.org/flink/flink-docs-stable/docs/dev/datastream/fault-tolerance/serialization/schema_evolution/ — embasa: tipos com suporte a evolução, regras de campo acrescentado e removido, proibição de evoluir chave, serialização genérica que não evolui, migração por restauração.
- Apache Flink, *State Processor API* — https://nightlies.apache.org/flink/flink-docs-stable/docs/libs/state_processor_api/ — embasa: migração offline de estado, semeadura de estado a partir de histórico, mudança de paralelismo máximo e de identidade.
- Apache Flink, *Monitoring Back Pressure* — https://nightlies.apache.org/flink/flink-docs-stable/docs/ops/monitoring/back_pressure/ — embasa: métricas de tempo ocupado, ocioso e em contrapressão; localização do gargalo no primeiro operador ocupado a jusante.
- Apache Flink, *Monitoring Checkpointing* — https://nightlies.apache.org/flink/flink-docs-stable/docs/ops/monitoring/checkpoint_monitoring/ — embasa: duração, alinhamento, tamanho e falhas de checkpoint como sinais; alinhamento longo como reflexo de contrapressão.
- Apache Flink, *Metrics* — https://nightlies.apache.org/flink/flink-docs-stable/docs/ops/metrics/ — embasa: métricas de watermark, vazão, atraso de fonte e tempo ocupado.
- Apache Flink, *Elastic Scaling* — https://nightlies.apache.org/flink/flink-docs-stable/docs/deployment/elastic_scaling/ — embasa: escala por ponto de salvamento ou reinício automático, teto do paralelismo máximo, janela de estabilização e intervalo mínimo entre escalas.
- Apache Flink, *Production Readiness Checklist* — https://nightlies.apache.org/flink/flink-docs-stable/docs/ops/production_ready/ — embasa: paralelismo máximo imutável sem perda de estado, identidade de operador, intervalo de checkpoint como objetivo de recuperação, coordenador com alta disponibilidade.
- Apache Flink, *State Backends* — https://nightlies.apache.org/flink/flink-docs-stable/docs/ops/state/state_backends/ — embasa: estado em memória versus em disco local, checkpoints incrementais, custos de recuperação.
