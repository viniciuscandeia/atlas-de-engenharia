---
assunto: integracao-e-legado
topico: polling-e-sincronizacao-incremental
resumo: "Como manter uma cópia local de dados de um sistema externo por polling com cursor ou marca-d'água, sem perder, duplicar ou ressuscitar registros, e como combinar isso com notificações e sincronização bidirecional."
quando_ler: "ao projetar um job que copia dados de um sistema externo que não notifica (ou notifica mal), ao escolher entre sync completo e incremental, ou ao ligar sincronização nos dois sentidos"
relacionados: [integracao-e-legado/01-fundamentos-de-integracao-entre-sistemas, integracao-e-legado/02-padroes-de-integracao-empresarial, integracao-e-legado/06-consumo-de-apis-de-terceiros, integracao-e-legado/09-consumo-de-webhooks-de-terceiros, integracao-e-legado/11-reconciliacao-com-sistemas-externos, integracao-e-legado/13-integracao-em-lote, integracao-e-legado/18-operacao-e-observabilidade-de-integracoes]
---
# Polling e sincronização incremental com sistemas externos

## Conceitos

**Problema.** O sistema externo é dono dos dados. Você precisa de uma cópia local (para consultar rápido, juntar com dados próprios, operar durante indisponibilidade da origem). A origem não empurra mudanças, ou empurra de forma que você não pode tratar como garantida. Resta puxar: perguntar periodicamente "o que mudou?". Esse é o Polling Consumer do catálogo de padrões de integração ([02](./02-padroes-de-integracao-empresarial.md)): o consumidor decide quando consultar, em contraste com o consumidor acionado por evento.

**Vocabulário.**

- **Sincronização completa (full sync)**: lê toda a coleção da origem e torna a cópia local igual a ela. Caro, mas é a única operação que conserta qualquer divergência.
- **Sincronização incremental**: lê só o que mudou desde o ponto anterior. Barata, mas herda todas as limitações do mecanismo que a origem oferece para dizer "mudou".
- **Ponto de progresso**: o que você guarda para saber onde parou. Há três famílias:
  1. **Token de sincronização opaco (cursor do servidor)**: a origem devolve um token que codifica seu estado interno; você o devolve na próxima chamada. É o mecanismo mais seguro, porque a origem assume a responsabilidade de não perder mudanças.
  2. **Marca-d'água por data de modificação**: você guarda o maior "modificado em" visto e pede `modificado_em > marca`. Depende de relógio e de a origem preencher o campo em toda escrita.
  3. **Marca-d'água por identificador sequencial**: você guarda o maior ID visto. Só pega registros novos, nunca alterações nem exclusões, a menos que a origem tenha um log de eventos com IDs monotônicos.
- **Lápide (tombstone)**: marca que a origem devolve para indicar que um registro foi removido. Sem lápide, exclusão é invisível ao incremental.
- **Janela de sobreposição**: recuar a marca-d'água por uma margem a cada rodada e reler o que já foi visto, absorvendo atrasos de visibilidade e imprecisão de relógio. Exige escrita idempotente.
- **Rede de segurança**: um polling lento que roda mesmo quando há notificações rápidas, porque notificação pode se perder.

**Por que incremental falha em silêncio.** Todo defeito aqui produz dados faltando ou obsoletos sem erro algum. A cópia "parece" completa. Por isso este tópico trata mais de invariantes e de verificação periódica do que de código de coleta.

**Fronteiras.** Paginação como contrato da API é assunto de [apis-e-contratos](../apis-e-contratos/). Captura de mudanças no banco e replicação são de [banco-de-dados](../banco-de-dados/23-cdc-captura-de-mudancas.md). Resolução de conflitos como modelo de consistência multi-líder é de [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/). Agendamento como mecanismo é de [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/). Ingestão analítica é de [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/). A comparação sistemática entre as duas bases (conferir totais, achar divergência, corrigir) está em [11-reconciliacao-com-sistemas-externos](./11-reconciliacao-com-sistemas-externos.md); aqui aparece só o que é necessário para o polling funcionar.

### Anatomia de uma rodada incremental correta

```
1. carregar ponto_de_progresso (durável)
2. iniciar_rodada = agora_local()           -- só se for usar marca por tempo
3. paginar a consulta "mudou desde ponto" até o fim
4. para cada item: upsert idempotente por chave externa (ou apagar, se lápide)
5. SOMENTE depois de todas as páginas aplicadas com sucesso: gravar novo ponto
```

O passo 5 é a invariante central: **o ponto de progresso só avança depois que tudo que ele cobre foi aplicado**. Falha no meio significa repetir a rodada, não perder dados.

### Por que marca por data de modificação perde registros

1. **Transação longa na origem.** Uma linha recebe o carimbo T1 no início da transação, mas só fica visível ao commit, em T3. Se você consultou em T2 e avançou a marca para além de T1, a linha nunca será devolvida.
2. **Atraso de visibilidade/replicação.** A origem atende leituras de réplicas ou de índice de busca atrasado: um registro modificado em T1 só aparece na consulta em T1+Δ.
3. **Mesma marca temporal em muitos registros.** Importações em lote carimbam milhares de linhas com o mesmo instante. Com `>` o resto do grupo cortado pela paginação some; com `>=` o grupo é relido inteiro a cada rodada (e, se for maior que a página, pode nunca avançar).
4. **Relógio.** Relógio da origem com desvio, ajuste de relógio para trás, ou precisão diferente (segundos versus milissegundos) quebram a ordenação. Usar o relógio local como marca de uma origem que carimba pelo relógio dela mistura dois relógios.
5. **Escrita que não atualiza o campo.** Caminho de escrita na origem (migração, correção manual, trigger, operação em massa) que não toca o "modificado em". A mudança é invisível.
6. **Campo nulo.** Registros com o campo vazio não satisfazem `campo > marca` e nunca entram.
7. **Exclusão física.** Linha apagada não tem carimbo para ser filtrado.
8. **Alteração retroativa.** A origem corrige dados antigos (lançamento retroativo, recálculo) e carimba com data antiga ou nem carimba.

Os mitigadores correspondentes aparecem nas Regras.

## Regras

1. **DEVE** preferir, nesta ordem, o mecanismo que a origem oferece: (a) token de sincronização opaco ou consulta delta; (b) log de eventos/alterações com ID monotônico; (c) consulta por data de modificação; (d) varredura completa periódica. Porque: quanto mais cedo na lista, mais a origem garante a completude por você.
2. **DEVE** tratar o token de sincronização como opaco: guardá-lo, devolvê-lo, nunca interpretá-lo nem montá-lo. Porque: o formato é privado e muda sem aviso.
3. **DEVE** repetir exatamente os mesmos parâmetros de consulta em todas as rodadas incrementais de um mesmo token, incluindo a página inicial. Porque: o token codifica os parâmetros do pedido original; mudá-los gera erro ou resultado inconsistente.
4. **DEVE** aplicar filtros na cópia local, não na consulta incremental, quando a origem não permitir combinar filtro com token. Porque: filtro na origem pode invalidar o token ou omitir transições (um registro que saiu do filtro precisa ser removido localmente).
5. **DEVE** gravar o novo ponto de progresso apenas depois da última página aplicada com sucesso, em operação durável e atômica com (ou posterior a) a aplicação dos dados. Porque: avançar antes cria lacuna permanente em caso de falha.
6. **DEVE** tornar a aplicação idempotente: upsert por chave externa estável; apagar um registro já apagado é sucesso. Porque: sobreposição, repetição de rodada e reentrega pela origem produzem o mesmo item várias vezes.
7. **DEVE** tolerar o mesmo registro várias vezes na mesma rodada e em ordem arbitrária entre páginas; vence a versão mais nova segundo um critério verificável (versão ou "modificado em" do registro, nunca a ordem de chegada). Porque: consultas delta listam mudanças, não consolidam entidades.
8. **DEVE**, em marca-d'água por tempo, usar a marca vinda **dos dados lidos** (maior "modificado em" visto), não o relógio local do consumidor, limitada ao instante da origem no início da rodada (cabeçalho de data da resposta ou campo de servidor). Registro com carimbo à frente desse instante é aplicado, gera alerta e não move a marca. Porque: misturar relógios cria lacunas quando há desvio, e um único carimbo no futuro levaria a marca adiante de tudo o que ainda vai mudar.
9. **DEVE**, em marca-d'água por tempo, aplicar janela de sobreposição: consultar `modificado_em >= marca - margem`. Porque: absorve transações longas, atraso de réplica e imprecisão de relógio. Dimensione a margem pelo pior atraso de visibilidade observado, com folga, e some a ele a duração da rodada.
10. **DEVE** usar comparação inclusiva (`>=`) na fronteira combinada com a idempotência, ou desempate por par (marca, identificador) com paginação estável. Porque: com `>` o grupo de registros de mesma marca é cortado; com `>=` e sem idempotência há duplicação.
11. **DEVE** garantir que a ordenação da consulta seja total e estável (marca, depois ID) e que a página seguinte use o par como cursor, não deslocamento (offset). Porque: inserções durante a paginação deslocam offsets e pulam ou repetem itens.
12. **DEVE** tratar token inválido ou expirado (a origem sinaliza com condição de "estado perdido") como gatilho de **ressincronização completa**: descartar token, reconstruir a cópia e obter token novo. Porque: tokens têm validade, e a origem pode invalidá-los por manutenção, mudança de permissões ou migração.
13. **DEVE** tratar a ressincronização completa como operação normal e testada, não como exceção rara. Porque: ela é o único caminho de recuperação universal e roda mais do que se imagina.
14. **DEVE** detectar exclusões por um destes meios, escolhidos conforme o que a origem oferece: lápides no fluxo incremental; consulta de "excluídos desde"; ou comparação periódica do conjunto de IDs locais com o conjunto completo da origem. Porque: consulta por data de modificação não enxerga linha apagada.
15. **DEVE**, antes de propagar uma exclusão inferida por ausência, confirmar individualmente (buscar o recurso por ID): existir significa que saiu de um filtro ou de um escopo; "não encontrado" confirma a exclusão. Porque: ausência numa listagem também ocorre por mudança de permissão, de filtro ou por falha parcial de paginação.
16. **DEVERIA** preferir exclusão lógica local (marcar como removido, com data) a apagar fisicamente, e aplicar limite de segurança (ex.: se mais de X% da cópia seria removida numa rodada, parar e alertar). Porque: listagem truncada ou erro da origem parece exclusão em massa.
17. **DEVE** tratar "restaurado na origem" como criação: registro que reaparece depois de ter sido removido volta como novo. Porque: a origem pode reutilizar o ID e emitir evento de criação.
18. **DEVERIA** diferenciar tipos de lápide quando a origem os distingue (removido de forma recuperável versus definitiva, ou "saiu do escopo"). Porque: a política local muda (reter versus purgar).
19. **DEVE** agendar sincronização completa periódica mesmo com incremental saudável, com cadência decidida pelo custo e pelo impacto de divergência (ver Decisões). Porque: o incremental pode estar quebrado sem sinal; a completa é o detector e o corretor.
20. **DEVE** limitar a taxa e o volume da sincronização completa (janela fora de pico, espaçamento entre clientes ou contas, respeito aos limites da origem) e impedir que ela concorra com o polling regular da mesma conta. Porque: varredura completa pode consumir a cota inteira e atrasar tudo.
21. **DEVERIA** persistir o ponto de progresso por (conta, recurso, parâmetros de consulta), não globalmente. Porque: cada combinação tem seu token e sua falha independente; um recurso lento não deve travar outros.
22. **DEVE** armazenar o ponto de progresso em armazenamento durável, versionado junto com os dados que cobre; perdê-lo significa recomeçar com sync completa, não adivinhar. Porque: cursor perdido gera duplicata ou lacuna.
23. **DEVERIA** permitir um modo de "começar daqui" (obter só o token mais recente, sem dados existentes) quando você não precisa do histórico. Porque: evita carga inicial inútil em coleções enormes, se a origem oferecer.
24. **DEVE** respeitar a validade do token: o intervalo entre rodadas precisa ser menor que a vida útil do token, com margem. Porque: sistema parado por mais tempo que a validade cai em ressincronização completa, e isso precisa ser previsto em capacidade.
25. **DEVERIA** usar intervalo adaptativo: encurtar quando a rodada devolve muitas mudanças, alongar (com teto) quando devolve poucas ou nenhuma, e respeitar indicações de espera da origem (cabeçalhos ou códigos de limite). Porque: reduz custo e carga sem aumentar a latência quando há atividade.
26. **DEVE** adicionar jitter ao agendamento e escalonar o início por conta. Porque: milhares de jobs alinhados no mesmo segundo criam pico e batem no limite de taxa.
27. **DEVE** isolar falhas por item e por página: um registro inválido vai para quarentena com contexto, não bloqueia a rodada; falha de página repete a página, não avança o ponto. Porque: um item ruim não pode parar o progresso nem ser engolido em silêncio.
28. **DEVE**, ao combinar notificação com polling, tratar a notificação como **dica de que há algo a puxar** (e/ou como carga a aplicar de forma idempotente), e o polling como fonte de verdade. Porque: notificação pode ser perdida, atrasada, duplicada ou fora de ordem ([09](./09-consumo-de-webhooks-de-terceiros.md)).
29. **DEVE** rodar a reconciliação por polling como job separado do receptor de notificações, escrevendo no mesmo armazenamento por upsert idempotente. Porque: o receptor precisa responder rápido; o job precisa de tempo, paginação e retentativa próprias.
30. **DEVERIA** definir o intervalo de segurança do polling como o atraso máximo aceitável para notificação perdida, e dentro do período em que a origem ainda retém eventos e dentro da janela antes de ela desativar seu endpoint de notificação por falhas. Porque: o polling só recupera o que a origem ainda guarda.
31. **EVITAR** usar a data de modificação como único mecanismo quando a origem oferece token ou log de eventos. Porque: é o mecanismo com mais modos de falha silenciosa.
32. **EVITAR** deslocamento (offset) para percorrer coleção que muda durante a leitura. Porque: itens são pulados ou repetidos.
33. **EVITAR** confiar que a ordem de chegada reflete a ordem de ocorrência. Porque: notificações, páginas e réplicas reordenam.

### Sincronização bidirecional

34. **DEVE** evitar sincronização bidirecional quando um sentido único e uma fonte da verdade por dado resolverem o problema. Porque: bidirecional multiplica por um fator grande os casos de laço, conflito e recuperação.
35. **DEVE** definir **propriedade** explícita antes de codificar: por objeto (um sistema é dono do tipo), por registro (dono guardado na linha, muda só por ação explícita) ou por campo (cada sistema é dono de campos diferentes do mesmo registro). Porque: sem dono definido, nenhuma regra de conflito converge de forma previsível.
36. **DEVE** impedir laços em camadas: (a) filtrar o "eco", isto é, ignorar mudanças cuja autoria é a própria integração (por identidade do ator, marca de origem nas escritas de saída, ou correlação das escritas enviadas com o evento esperado, com prazo de validade); (b) deduplicar por ID de evento; (c) tornar a escrita idempotente, de modo que repetir o mesmo valor não gere mudança nem nova versão. Porque: cada camada cobre uma falha diferente das outras.
37. **DEVE** comparar o valor a escrever com o estado atual do destino e pular a escrita quando não houver diferença, normalizando tipo, precisão de data e espaços em branco antes de comparar. Porque: escrita sem diferença ainda pode carimbar "modificado em" e provocar o eco.
38. **EVITAR** hash do payload inteiro como única defesa contra laço. Porque: transformações de formato mudam o hash sem mudança real, e edições legítimas de campos diferentes também o mudam.
39. **DEVE** registrar metadados de origem das mutações (sistema de origem, ator, correlação, direção) em estrutura separada do dado de negócio. Porque: permite filtrar eco e auditar quem mudou o quê.
40. **DEVE** definir regra de conflito determinística e igual para os dois lados: propriedade primeiro; depois, se necessário, "última escrita vence" usando um instante **gerado pela própria integração**, não o relógio de cada sistema, ou mescla por campo. Porque: relógios divergentes fazem a escrita "mais nova" perder, e regras diferentes por lado não convergem.
41. **DEVERIA** detectar conflito de verdade por versão base: ao enviar, incluir a versão (ou o valor) que você leu; se o destino mudou desde então, é conflito, não sobrescrita. Porque: "última escrita vence" sem base descarta mudanças concorrentes sem avisar.
42. **DEVERIA** enviar conflitos que a regra não resolve para uma fila de revisão humana, com os dois valores e a origem de cada. Porque: perda silenciosa é pior que atraso.
43. **DEVE** tratar exclusão em bidirecional como conflito de primeira classe: exclusão num lado versus edição no outro precisa de regra explícita (ex.: edição vence e restaura, ou exclusão vence). Porque: é o caso que mais causa ressurreição de registros apagados.
44. **DEVE** manter mapeamento durável entre identificadores dos dois sistemas e criar por upsert com chave externa. Porque: criar duas vezes o mesmo registro (um por lado) é a falha clássica de bidirecional.
45. **DEVERIA** reconciliar periodicamente os dois lados ([11](./11-reconciliacao-com-sistemas-externos.md)), com amostragem frequente e varredura completa mais rara. Porque: dois pipelines unidirecionais independentes perdem atualizações sem alarme.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A origem oferece token de sincronização ou consulta delta | Use-o como ponto de progresso; trate expiração como ressincronização completa | Veja as linhas seguintes |
| A origem oferece log de eventos com ID monotônico e retenção suficiente | Percorra o log por cursor de ID; guarde o último ID aplicado | Use data de modificação |
| Só há data de modificação | Marca vinda dos dados, `>=` com janela de sobreposição, ordenação (marca, ID), upsert idempotente, completa periódica para exclusões | Varredura completa em cada ciclo |
| Coleção pequena (cabe folgadamente na cota e no tempo) | Varredura completa simples e comparação local; evita toda a complexidade de incremental | Incremental |
| Origem não sinaliza exclusões | Comparação periódica de IDs, confirmação individual por ID, exclusão lógica local com limite de segurança | Lápides do incremental bastam |
| A origem oferece notificação | Notificação como acelerador, mais polling de segurança com intervalo = atraso tolerável para perda | Só polling com intervalo adaptativo |
| Notificação cobre só alguns tipos de evento ou recursos | Polling cobre os tipos não cobertos e é a única fonte para eles | Polling de segurança menos frequente |
| Latência exigida em segundos e a origem não notifica | Polling curto limitado por cota; avalie se o contrato de integração precisa mudar ([06](./06-consumo-de-apis-de-terceiros.md)) | Intervalo mais longo |
| Latência tolerada em horas | Polling longo (ou noturno) e menos custo | Notificação + segurança |
| Muitas contas ou clientes para sincronizar | Escalonar início, jitter, intervalo adaptativo, fila com limite por origem | Agendamento uniforme |
| Dado crítico (financeiro, regulatório) | Completa mais frequente, auditoria por amostragem, alerta de divergência | Cadência padrão |
| Volume de mudanças alto e constante | Intervalo curto, páginas grandes, processamento paralelo por chave (nunca da mesma chave) | Intervalo longo |
| Fluxo precisa ser bidirecional | Propriedade por campo ou registro; filtro de eco; regra de conflito única; fila de revisão | Unidirecional com fonte da verdade única |
| Dois sistemas editam os mesmos campos | Escolha um dono por campo; só então considere "última escrita vence" com relógio da integração | Mescla por campo com fila humana |
| Conflito de edição sem dono definido e sem tolerância a perda | Versão base + detecção de conflito + revisão | Última escrita vence, aceitando perda registrada em decisão |
| Origem recusa o token com condição de estado perdido | Limpar cópia (ou reconstruir em área paralela e trocar), nova completa, novo token | Continuar incremental |

**Cadência típica de camadas** (ordem de grandeza, ajuste ao contexto): incremental frequente (minutos a horas); reconciliação por janela recente diária; varredura completa com detecção de exclusões semanal, ou diária para contas muito grandes; auditoria por amostragem semanal e após mudanças relevantes. Dados que alimentam fluxos a jusante pedem cadência mais curta.

> Nota (posição minoritária): alguns guias de provedores ainda documentam o método de "modificado desde" como alternativa a tokens, e muitas ferramentas de ETL o tratam como padrão. A posição dominante nas referências abertas é que ele é o mais sujeito a perda de atualizações e deve ser evitado quando há token ou log.

> Nota (posição minoritária): para "último a escrever vence", parte dos guias de integração recomenda o instante gerado pelo seu pipeline; a literatura de sistemas distribuídos vai além e alerta que qualquer comparação de instantes de relógio de parede pode descartar escritas causalmente posteriores, preferindo versões ou vetores de versão. Adote versões quando a perda for inaceitável.

## Checklist

**Ao planejar**

- [ ] Listei os mecanismos de "o que mudou" que a origem oferece e escolhi o mais forte disponível.
- [ ] Sei dizer como exclusões, restaurações e alterações retroativas aparecem (ou não) nesse mecanismo.
- [ ] Defini a validade do token ou retenção do log e a relação com o intervalo de polling.
- [ ] Defini a chave externa estável e o upsert idempotente.
- [ ] Defini onde e como o ponto de progresso é gravado, e que só avança após aplicar tudo.
- [ ] Defini a janela de sobreposição (se houver marca por tempo) com base no pior atraso de visibilidade.
- [ ] Defini a cadência de sincronização completa e o custo em requisições e tempo, dentro da cota.
- [ ] Defini a política de exclusão: lápide, comparação de IDs, confirmação individual, exclusão lógica, limite de segurança.
- [ ] Defini o comportamento quando a origem estiver indisponível ou limitando taxa ([08](./08-indisponibilidade-de-terceiros.md)).
- [ ] Se houver notificação: defini a notificação como dica e o polling de segurança como fonte da verdade, com intervalo justificado.
- [ ] Se bidirecional: defini propriedade, regra de conflito, filtro de eco, mapeamento de IDs, tratamento de exclusão e fila de revisão.
- [ ] Defini métricas e alertas (ver Ao revisar).

**Ao revisar**

- [ ] O ponto de progresso não avança em rodada com falha ou parcial.
- [ ] A marca vem dos dados, não do relógio local; há sobreposição; a fronteira é inclusiva ou tem desempate.
- [ ] A paginação usa cursor ordenado de forma total, não deslocamento.
- [ ] Reaplicar a mesma rodada duas vezes não altera o resultado (teste explícito).
- [ ] Token expirado leva à ressincronização completa automática e testada.
- [ ] Exclusões têm caminho testado; ausência em listagem é confirmada antes de apagar; existe limite de exclusões por rodada.
- [ ] Existe sync completa agendada, com limite de taxa, que não compete com o polling regular.
- [ ] Há jitter e escalonamento por conta; intervalo adaptativo tem teto e piso.
- [ ] Itens inválidos vão para quarentena e não bloqueiam a rodada.
- [ ] Métricas existem: idade do último sucesso por conta e recurso, itens por rodada, taxa de lacunas na reconciliação, exclusões por rodada, ressincronizações completas, rodadas vazias consecutivas, erros e limites de taxa ([18](./18-operacao-e-observabilidade-de-integracoes.md)).
- [ ] Bidirecional: teste com eco (escrita própria volta como evento) mostra zero mudança líquida; teste de conflito simultâneo produz resultado determinístico; exclusão versus edição tem comportamento documentado.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Registros da origem faltam na cópia, sem erro nos logs | Adicionar sobreposição, marca vinda dos dados, completa periódica e métrica de lacuna |
| Ponto de progresso gravado no início da rodada ou por página antes da aplicação | Gravar apenas após aplicar tudo; tornar a aplicação idempotente |
| Marca-d'água = `agora()` do consumidor | Usar o maior valor lido; se usar tempo local, subtrair margem de sobreposição |
| Consulta com `>` estrito e importações em lote na origem | `>=` com idempotência e ordenação (marca, ID) |
| Paginação por deslocamento sobre dados que mudam | Cursor por chave ordenada, ou token da origem |
| Registros apagados na origem continuam na cópia | Lápides, comparação periódica de IDs, confirmação por ID |
| Cópia esvazia de repente após uma rodada | Exclusão lógica, limite percentual de exclusões, confirmação individual, pausa e alerta |
| Registro apagado "ressuscita" depois | Regra explícita de exclusão versus edição; ressurreição só por criação confirmada na origem |
| Token expirado causa laço de erro infinito | Tratar o código de estado perdido como gatilho de sync completa |
| Sync completa derruba a cota ou atrasa tudo | Janela fora de pico, escalonamento, limite de taxa, prioridade menor que o incremental |
| Receptor de notificação faz a sincronização completa dentro do handler | Receptor só registra e responde; job separado sincroniza |
| Só notificação, sem polling de segurança | Adicionar reconciliação por polling com intervalo ≤ atraso tolerável |
| Polling de segurança a cada poucos segundos "por garantia" | Intervalo pelo atraso tolerável e retenção da origem; o aceleramento é papel da notificação |
| Polling com intervalo fixo igual para todas as contas | Adaptativo, com jitter e escalonamento |
| Mudança aplicada localmente reaparece como evento e vira nova escrita (laço) | Filtro de eco por ator, origem ou correlação; deduplicação por ID; pular escrita sem diferença |
| Dois pipelines unidirecionais independentes simulam bidirecional | Modelo único com propriedade, regra de conflito e reconciliação |
| "Última escrita vence" com o relógio de cada sistema | Instante gerado pela integração, ou versão base com detecção de conflito |
| Mesma entidade criada duas vezes (uma por lado) | Mapeamento de IDs e upsert por chave externa |
| Mudanças de um campo específico nunca chegam | Verificar se o campo é rastreado pelo mecanismo da origem; incluir no escopo selecionado ou cobrir por completa |
| Backlog de dias após parada, depois cai em ressincronização total sem aviso | Alertar idade do último sucesso; planejar capacidade para a completa; intervalo menor que a validade do token |
| Tratar "rodada sem mudanças" como saudável sem verificação | Métrica de rodadas vazias consecutivas e amostragem de verificação contra a origem |

## Exemplo agnóstico

Esquema local neutro:

```
estado_sync(conta, recurso, parametros_hash, token, marca, ultima_completa_em,
            ultimo_sucesso_em, status)                       -- PK (conta, recurso, parametros_hash)
copia(conta, recurso, chave_externa, versao_origem, modificado_em_origem,
      dados, removido_em NULL, visto_em_rodada)             -- PK (conta, recurso, chave_externa)
quarentena(conta, recurso, chave_externa, payload, motivo, em)
```

Rodada incremental com token da origem, e queda para completa:

```
função rodada_incremental(conta, recurso):
    e = ler(estado_sync, conta, recurso)
    se e.token é nulo: retornar rodada_completa(conta, recurso)

    cursor_pagina = nulo
    novo_token = nulo
    iniciar transação_de_rodada
    repetir:
        resp = origem.listar_mudancas(token = e.token, pagina = cursor_pagina)  -- mesmos parâmetros sempre
        se resp.erro == ESTADO_PERDIDO:
            descartar transação_de_rodada
            retornar rodada_completa(conta, recurso)
        se resp.erro é transitório: reagendar com recuo; retornar   -- ponto NÃO avança
        para cada item em resp.itens:
            se item.é_lápide:
                marcar_removido(copia, item.chave, agora)
            senão se valido(item):
                upsert_se_mais_novo(copia, item)       -- compara versão/modificado_em do item
            senão:
                gravar(quarentena, item, motivo)
        cursor_pagina = resp.proxima_pagina
        novo_token = resp.novo_token                   -- só vem na última página
    até cursor_pagina é nulo

    confirmar transação_de_rodada
    gravar(estado_sync, token = novo_token, ultimo_sucesso_em = agora)  -- só aqui
```

Rodada por data de modificação (sem token), com sobreposição:

```
margem = pior_atraso_de_visibilidade_observado + duração_típica_da_rodada
desde  = e.marca - margem                             -- sem marca ainda: rodada completa
maior_visto = e.marca                                 -- rodada vazia não altera a marca
teto   = instante_da_origem()                         -- relógio da origem, lido antes da primeira página
cursor = (desde, "")                                  -- (marca, chave)
repetir:
    lote = origem.listar(modificado_em >= cursor.marca
                         ordenar por (modificado_em, chave)
                         após (cursor.marca, cursor.chave), limite N)
    aplicar(lote)                                     -- idempotente
    se lote vazio: sair
    cursor = (ultimo(lote).modificado_em, ultimo(lote).chave)
    se cursor.marca > teto: alertar("carimbo no futuro", itens do lote com modificado_em > teto)
    maior_visto = max(maior_visto, min(cursor.marca, teto))
gravar(estado_sync, marca = maior_visto)              -- dos dados, só ao final com sucesso
```

Detecção de exclusão por comparação de IDs (periódica, com confirmação e limite):

```
ids_origem = varrer_ids(origem, recurso, com limite de taxa)   -- só se a varredura terminou sem erro
candidatos = ids_locais_ativos - ids_origem
se tamanho(candidatos) > limite_percentual * total_local:
    alertar; pausar; retornar                          -- provável falha, não exclusão real
para cada id em candidatos:
    r = origem.buscar_por_id(id)
    se r.não_encontrado: marcar_removido(copia, id, agora)
    senão se r.ok:      atualizar(copia, r)            -- saiu de filtro/escopo, ou sync falhou
```

Notificação + polling de segurança:

```
receptor_de_notificacao(msg):
    validar autenticidade; deduplicar por msg.id
    enfileirar(sincronizar_item(msg.conta, msg.recurso, msg.chave))   -- ou apenas "acordar" o incremental
    responder 2xx imediatamente

job_de_seguranca(conta, recurso):        -- a cada intervalo = atraso tolerável a notificação perdida
    rodada_incremental(conta, recurso)

job_completa(conta, recurso):            -- semanal, fora de pico, com limite de taxa
    rodada_completa(conta, recurso)      -- inclui detecção de exclusões e compara com a cópia
```

Bidirecional com filtro de eco e conflito:

```
ao_receber_mudanca(lado_origem, item):
    se item.ator == identidade_da_integracao: ignorar                 -- eco
    se correlacao_recente(item.chave, item.valor): ignorar            -- escrita nossa esperada, TTL curto
    se já_processado(item.evento_id): ignorar
    destino = oposto(lado_origem)
    se dono(item.campo) == destino: concluir(item, "pulado"); retornar        -- propriedade por campo

    id_destino = mapa_ids[item.chave]
    se id_destino não existe:                                          -- criação
        novo = criar_ou_obter(destino, item, chave_externa = item.chave)      -- upsert: repetir não cria outro
        concluir(item, "criado", mapa = novo.id, versao_base = novo.versao); retornar

    atual = ler(destino, id_destino)                                   -- excluído no destino: regra 43
    se normalizar(atual.valor) == normalizar(item.valor):              -- iguais: nem escrita nem conflito
        concluir(item, "sem diferença", versao_base = atual.versao); retornar
    se atual.versao != versao_base(item.chave, destino):               -- mudou desde a última sincronização
        conflito(item, atual); retornar
    r = escrever(destino, id_destino, item, se_versao = atual.versao,
                 marcar_origem = "integracao", correlacao = correlacao_registrada_antes(item))
    se r == VERSAO_MUDOU: conflito(item, ler(destino, id_destino)); retornar  -- editado entre ler e escrever
    concluir(item, "escrito", versao_base = r.versao)

concluir(item, desfecho, ...):                                         -- uma transação
    gravar evento_id como processado, mapa_ids e versao_base quando informados, e sync_metadata(origem, ator, direção)
conflito(item, atual):
    aplicar a regra determinística; o que ela não resolve vai à fila de revisão, na transação de concluir(item, "conflito")
```

Queda entre `escrever` e `concluir`: a repetição lê o destino já igual ao item e só registra. Se o destino não aceita escrita condicional, resta a janela entre `ler` e `escrever`; uma edição nela é sobrescrita, e a reconciliação da regra 45 é a rede.

## Referências

**Livros**

- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, padrão Polling Consumer (cap. 10, Messaging Endpoints) — https://www.enterpriseintegrationpatterns.com/patterns/messaging/PollingConsumer.html — embasa: definição de polling como consumo em que o receptor decide quando consultar, contraste com consumidor orientado a evento e controle do ritmo de consumo (página de catálogo aberta; texto do capítulo não aberto).
- Martin Kleppmann, *Designing Data-Intensive Applications*, caps. 5 (Replication: conflitos e "last write wins") e 8 (relógios não confiáveis) (não aberto: citado por conhecimento consolidado) — embasa: risco de comparar instantes de relógio de parede para resolver conflito e preferência por versões; a regra sobre relógios e "última escrita vence" está confirmada também pelo guia aberto de sincronização bidirecional abaixo.

**Artigos/papers**

- Nenhum aberto.

**Blogs**

- Truto, "The architect's guide to bi-directional API sync without infinite loops" — https://truto.one/blog/the-architects-guide-to-bi-directional-api-sync-without-infinite-loops/ — embasa: filtro de eco, correlação com prazo, deduplicação por ID de evento, marca-d'água que só avança em rodada sem erros, escritas idempotentes, propriedade por objeto/registro/campo, instante gerado pela integração como desempate, diff antes de escrever, fragilidade do hash do payload inteiro.
- Nylas, "Webhooks vs polling for syncing data" — https://developer.nylas.com/docs/cookbook/use-cases/build/webhooks-vs-polling/ — embasa: desenho híbrido (caminho ao vivo + job de reconciliação separado), upsert idempotente, avanço do ponto só após sucesso, intervalo de polling por tolerância a atraso e custo, limite de retentativas e janela até desativação do endpoint.

**Sites/guias de referência**

- Documentação de API de calendário, "Synchronize resources efficiently" — https://developers.google.com/calendar/api/guides/sync — embasa: token de sincronização opaco, sync completa inicial e incremental, token só na última página, lápides no incremental, token expirado (410) com ressincronização completa, mesmos parâmetros em todas as chamadas, filtros incompatíveis com token, método de "modificado desde" como legado mais sujeito a perda.
- Documentação de API de dados corporativos, "Use delta query to track changes" — https://learn.microsoft.com/en-us/graph/delta-query-overview — embasa: nextLink/deltaLink, página não mistura os dois, estado opaco, entidade repetida e ordem arbitrária, lápides com motivo (removido recuperável versus definitivo), restaurado como criação, replays, atraso de processamento, reset de sincronização (410), validade do token (ex.: sete dias), combinação de notificação (push) com delta (pull) para reduzir polling.
- Documentação de integração de voluntariado, "Reconciliation patterns" — https://docs.virtuous.org/volunteer/polling-and-sync/reconciliation-patterns — embasa: incremental diário por janela recente, completa semanal, detecção de exclusões por diferença de IDs com confirmação por ID (200 versus 404), cadências por recurso, auditoria por amostragem, sinais de alerta de lacunas e tratamento do resultado da reconciliação como sinal de investigação.
