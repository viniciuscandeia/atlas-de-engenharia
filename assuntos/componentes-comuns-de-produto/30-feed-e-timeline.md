---
assunto: componentes-comuns-de-produto
topico: feed-e-timeline
resumo: "Como montar o feed ou timeline de cada leitor a partir do que seus seguidos produzem: fan-out na escrita, na leitura ou híbrido, materialização reconstruível, paginação por cursor, cronológico versus ranqueado, invalidação (exclusão, bloqueio, deixar de seguir) e backfill."
quando_ler: "ao projetar ou revisar uma timeline, feed de atividades ou mural personalizado; quando publicar de uma conta grande derruba a entrega, quando abrir o feed fica lento, quando itens excluídos ou de contas bloqueadas ainda aparecem, ou quando um feed novo ou reconstruído nasce vazio"
relacionados: [componentes-comuns-de-produto/01-fundamentos-de-componentes-de-produto, componentes-comuns-de-produto/08-sincronizacao-e-reindexacao-do-indice, componentes-comuns-de-produto/10-arquitetura-de-notificacoes, componentes-comuns-de-produto/07-relevancia-e-avaliacao-de-busca, apis-e-contratos/09-paginacao, escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache, escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, arquitetura-e-estilos/15-cqrs, banco-de-dados/18-sharding, mensageria-e-processamento-assincrono/13-prioridade-justica-e-isolamento-de-cargas]
---
# Feed e timeline

## Conceitos

**Feed (ou timeline)** é uma lista paginada e ordenada, própria de cada leitor, formada pelos itens que as entidades seguidas por ele produzem. O problema de projeto vem de duas assimetrias: um item de um produtor precisa chegar a muitos leitores (1 para N), e cada leitor abre o feed com frequência e espera resposta rápida. O sistema escolhe onde pagar o custo: na publicação ou na leitura.

**Vocabulário.**

| Termo | Significado |
|---|---|
| Produtor | Entidade que gera itens com instante de criação (pessoa, página, tópico, fonte externa). |
| Leitor | Quem consome o feed. Segue zero ou mais produtores. |
| Grafo de seguimento | Relação leitor segue produtor. Precisa ser consultável nos dois sentidos: seguidores de um produtor (para empurrar) e seguidos de um leitor (para puxar). |
| Item | O conteúdo publicado. Fonte da verdade, armazenado uma vez, na linha do tempo do produtor. |
| Entrada de feed | Referência leve a um item na lista de um leitor: identificador do item e chave de ordem, nunca o conteúdo. |
| Feed materializado | Lista de entradas pré-montada por leitor. Dado derivado: pode ser descartado e reconstruído. |
| Hidratação | Troca das entradas pelos objetos completos (item, autor, mídia, contadores) na hora de servir. |
| Fan-out | Expansão de 1 item em N entradas, uma por leitor. |
| Janela | Só os itens mais recentes importam; o feed mantém um teto de entradas. |

**Fan-out na escrita (push).** Ao publicar, o sistema grava uma entrada em cada feed de seguidor. A leitura vira uma consulta por chave: sem mesclagem, sem cálculo. O custo de escrita cresce com o número de seguidores: um item de uma conta com 10 milhões de seguidores gera 10 milhões de gravações. Também desperdiça trabalho com leitores inativos, cujo feed é atualizado sem ninguém ver, e uma conta grande pode saturar a fila de entrega e atrasar todo o resto.

**Fan-out na leitura (pull).** Ao publicar, grava-se o item uma única vez. Ao abrir o feed, o sistema busca os itens recentes de cada seguido e mescla por ordem. A escrita é constante; o custo de leitura cresce com o número de seguidos, e a latência de cauda piora quando a mesclagem envolve centenas de fontes. Ranquear ou filtrar depois da mesclagem soma custo.

**Híbrido.** Cada par produtor/leitor usa o caminho mais barato. O feed final une a lista materializada (alimentada por push) com buscas sob demanda dos produtores que ficaram no caminho pull. Há duas regras de decisão em uso, em níveis diferentes:

- *Por taxas, por par.* Seja `φ_leitura` a frequência com que o leitor abre o feed e `φ_evento` a frequência com que o produtor publica; `H` o custo de empurrar um item para um feed e `L` o custo de puxar os itens recentes de um produtor. Empurrar um item custa `H`, uma vez. Puxar o mesmo item custa, em média, `L × φ_leitura / φ_evento` ao longo da vida dele, porque cada abertura do feed repete a busca. Logo: empurrar se `φ_leitura / φ_evento ≥ H / L`; puxar caso contrário. Sob coerência global (os `k` itens mais recentes entre todos os seguidos), troca-se `φ_evento` pela soma das frequências de todos os produtores seguidos. A decisão local por par minimiza o custo global, e basta reavaliar só os pares cujas taxas mudaram.
- *Por limiares operacionais.* Mais simples: produtores com muitos seguidores ficam em pull; leitores inativos por um período ficam em pull; o resto recebe push. É a aproximação usada na maioria dos guias, e os limiares (por exemplo, faixas por número de seguidores) são ponto de partida, calibrados por medição.

**Materialização.** A lista materializada guarda entradas leves em ordem, com teto de tamanho (a maioria dos leitores nunca percorre milhares de itens). É um dado derivado no sentido do tópico [01](./01-fundamentos-de-componentes-de-produto.md): só o fan-out escreve nela e o procedimento de reconstrução é ensaiado, como no índice de busca ([08](./08-sincronizacao-e-reindexacao-do-indice.md)).

**Propriedades que o leitor espera.** Itens em ordem de tempo; sem lacunas entre itens de um mesmo produtor; sem duplicatas; ordem estável entre duas leituras (itens já vistos continuam onde estavam). A *coerência global* garante a ordem entre todos os produtores, mas um produtor muito ativo pode empurrar os demais para fora da janela. A *coerência por produtor* limita os itens por produtor para preservar diversidade, ao custo de abrir mão da ordem global estrita.

**Paginação por cursor.** O feed muda enquanto o leitor rola. Página por número ou deslocamento repete ou pula itens quando entram itens novos no topo, e custa mais a cada página. O cursor aponta *onde continuar*: a chave de ordem do último item entregue (instante mais identificador de desempate), de modo que o próximo bloco é "tudo estritamente anterior a este ponto". Regras gerais de cursor em [apis-e-contratos/09](../apis-e-contratos/09-paginacao.md). No feed híbrido o cursor precisa lembrar a posição em cada fonte, a lista materializada e cada produtor em pull, e por isso é um valor opaco composto, que o servidor monta e interpreta.

**Cronológico versus ranqueado.** O feed cronológico é determinístico, fácil de explicar e de paginar. O ranqueado seleciona candidatos (dos seguidos e, às vezes, de fora do grafo), filtra o que é barato filtrar, pontua com sinais do leitor, confere os filtros finais (visibilidade, duplicatas, diversidade de autor) e mistura outros conteúdos (anúncios, sugestões de quem seguir). Isso muda a arquitetura em três pontos: a ordem não é mais o tempo, então o cursor não pode ser "anterior a um instante"; a pontuação depende do momento da leitura, o que favorece pull ou re-ordenação na leitura sobre candidatos pré-selecionados; e é preciso um caminho cronológico de contingência quando o ranqueador falha. Experimentos controlados com um grupo mantido em ordem cronológica servem como linha de base para medir o efeito real do ranqueamento, inclusive efeitos de amplificação indesejados (ver [07](./07-relevancia-e-avaliacao-de-busca.md) para avaliação de relevância).

**Invalidação.** O feed materializado é uma cópia de referências; o que o leitor pode ver é decidido por quem o item é, por quem o leitor é e pelo estado atual da relação. Eventos que invalidam entradas: exclusão do item, conta suspensa, bloqueio ou silenciamento, deixar de seguir, mudança de privacidade do produtor. Como a entrada só referencia o item, edição de conteúdo não exige tocar a lista: a hidratação já traz a versão corrente.

**Backfill.** Preencher ou refazer o feed em quatro situações: (1) *novo seguimento*, para que o feed não pareça vazio de quem acabou de ser seguido; (2) *feed ausente*, de leitor novo, inativo que volta ou lista perdida; (3) *mudança de formato ou de regra de montagem*, que só vale para entradas futuras se nada for refeito; (4) *reclassificação de produtor*, que passa de push para pull (ou o contrário) e deixa entradas antigas na lista.

## Regras

### Modelo e custo

1. **DEVE** tratar o feed materializado como dado derivado: só o processo de fan-out escreve nele, e existe procedimento ensaiado para reconstruí-lo a partir da fonte da verdade (itens e grafo). Porque: lista que não pode ser refeita transforma qualquer perda, bug ou mudança de regra em dado corrompido sem reparo.
2. **DEVE** armazenar cada item uma vez, na linha do tempo do produtor, e guardar no feed só entradas leves (identificador do item, chave de ordem). Porque: copiar conteúdo multiplica o armazenamento pelo número de seguidores e deixa edições e exclusões inconsistentes.
3. **DEVE** calcular antes de escolher a estratégia: gravações por item = número de seguidores; leituras de fonte por abertura = número de seguidos; e as frequências reais de publicar e de abrir o feed. Porque: push e pull deslocam o custo entre escrita e leitura, e o ponto de equilíbrio depende dessas taxas, não de preferência.
4. **DEVERIA** começar pelo mais simples que atende a meta de latência: pull com cache para escala pequena, push para a maioria assim que a leitura dominar. Porque: a infraestrutura de roteamento do híbrido tem custo permanente (classificação, dois caminhos de leitura, fusão) e só se paga com escala medida.
5. **DEVE** adotar híbrido quando houver produtores de fan-out muito desigual, e decidir por par ou por limiares calibrados: produtores de seguidores muito numerosos em pull, leitores inativos em pull, o restante em push. Porque: push puro paga escrita proporcional ao maior produtor e pull puro paga leitura proporcional ao leitor que mais segue.
6. **DEVE** manter a classificação de produtor e de leitor reavaliável (taxas medidas continuamente, com histerese entre faixas) e tratar a mudança de classe como evento de backfill. Porque: contas crescem e leitores ficam inativos; limiar fixo envelhece e a oscilação em torno do limiar gera reprocessamento sem fim.
7. **DEVERIA** pular o push para leitores inativos e montar o feed deles sob demanda quando voltarem. Porque: atualizar feed que ninguém vai abrir é desperdício puro, e é a parcela de escrita mais fácil de cortar.
8. **EVITAR** empurrar um item para toda a base de seguidores de uma conta muito grande. Porque: uma publicação gera dezenas de milhões de gravações e pode atrasar a entrega de todos os demais produtores.

### Fan-out na escrita

9. **DEVE** executar o fan-out de forma assíncrona, fora do caminho da publicação: a publicação confirma depois de gravar o item e emitir o evento durável; os trabalhadores de fan-out consomem o evento. Porque: o autor não pode esperar milhões de gravações, e falha no fan-out não deve desfazer o item.
10. **DEVE** tornar a inserção da entrada idempotente por (leitor, item). Porque: retentativas e entrega repetida de mensagens são normais, e sem idempotência o feed mostra o mesmo item duas vezes ([mensageria 06](../mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md)).
11. **DEVE** isolar o fan-out de produtores grandes em filas e trabalhadores próprios, com limite de taxa e contrapressão. Porque: sem isolamento, uma publicação grande enche a fila comum e todos os feeds ficam desatualizados ([mensageria 10 e 13](../mensageria-e-processamento-assincrono/13-prioridade-justica-e-isolamento-de-cargas.md)).
12. **DEVE** particionar o fan-out e o armazenamento do feed pela chave do leitor, de modo que ler um feed toque uma partição ([banco 18](../banco-de-dados/18-sharding.md); [escalabilidade 14](../escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md)). Porque: a leitura é o caminho quente e precisa ser por chave.
13. **DEVE** limitar o tamanho da lista materializada e definir o que acontece quando o leitor passa do teto: cair para o caminho de pull com limite de profundidade, ou encerrar o feed. Porque: lista sem teto cresce com o histórico inteiro; a maioria dos leitores só olha os itens mais recentes.
14. **DEVERIA** medir e alertar o atraso de entrega do fan-out (do instante do item ao instante em que o último seguidor ativo o vê), em percentis. Porque: é o indicador de frescor do feed, e cresce em silêncio quando a fila atrasa.

### Fan-out na leitura e fusão

15. **DEVE** mesclar por ordem de chave e parar quando a página estiver cheia, em vez de carregar tudo e ordenar. Porque: o custo passa a depender do tamanho da página, não do histórico dos seguidos.
16. **DEVERIA** consultar as fontes pull em paralelo, pular produtores sem item novo desde a última leitura e armazenar em cache curto o feed montado. Porque: o tempo da mesclagem passa a ser o da fonte mais lenta, e leituras repetidas deixam de repetir o trabalho (padrões de cache em [escalabilidade 16 a 18](../escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache.md)).
17. **DEVE** deduplicar na fusão (o mesmo item vindo da lista materializada e de uma fonte pull, ou republicado por vários seguidos). Porque: o híbrido tem dois caminhos para o mesmo item.
18. **DEVE** limitar o número de fontes pull por leitura e o custo por requisição; acima do teto, truncar de modo declarado ou reclassificar o leitor. Porque: quem segue milhares de produtores em pull tem custo sem limite por abertura.

### Ordem e paginação

19. **DEVE** usar uma chave de ordem total e imutável por item (instante de criação mais identificador único como desempate). Porque: sem desempate, itens com o mesmo instante somem ou repetem entre páginas.
20. **DEVE** paginar por cursor opaco que codifica a posição em cada fonte, vinculado a filtros e versão do formato, e rejeitar cursor malformado ou expirado com erro distinguível. Porque: deslocamento repete itens quando o topo muda e custa mais a cada página ([apis-e-contratos/09](../apis-e-contratos/09-paginacao.md)).
21. **DEVE** separar "itens novos desde que abri" de "mais antigos": a atualização traz o que é mais recente que o primeiro item visto; a rolagem continua pelo cursor. Porque: misturar as duas direções faz o conteúdo pular debaixo do leitor.
22. **DEVE** decidir de forma explícita, e documentar, qual ordem vale quando o fan-out assíncrono entrega um item atrasado com chave de ordem anterior ao que o leitor já viu: ordenar pelo instante de entrada no feed do leitor (sem lacunas para quem rola, mas a ordem deixa de ser exatamente a de criação) ou pelo de criação (ordem fiel, mas o item atrasado só aparece numa recarga). Porque: as duas escolhas violam alguma propriedade esperada, e a que se violou deve ser decisão, não acaso.
23. **DEVERIA** devolver sempre menos ou igual ao tamanho pedido e tratar o fim da lista só pela ausência de cursor; buscar `tamanho + 1` para saber se há próxima página. Porque: filtros de visibilidade podem esvaziar uma página sem que a lista tenha acabado.

### Ranqueamento

24. **DEVE** manter um caminho cronológico funcional, como contingência e como linha de base de medição. Porque: o ranqueador é uma dependência extra que falha, e sem baseline não se sabe se o ranqueamento ajuda.
25. **DEVE** separar as etapas candidatos, filtros, pontuação e mistura: filtros baratos de visibilidade e bloqueio **antes** da pontuação, e conferência final de visibilidade sobre a lista pontuada, na hidratação. Porque: pontuação cara não deve ser gasta em item que será removido, e nenhum item bloqueado pode escapar por ter pontuação alta ou por ter mudado no intervalo.
26. **DEVE** ancorar a paginação de feed ranqueado em lista congelada (identificadores já ordenados, com validade curta) ou em cursor que carregue a pontuação e o desempate, e não em "anterior a um instante". Porque: a pontuação muda entre requisições; sem ancoragem, a rolagem repete ou perde itens.
27. **DEVERIA** manter um grupo de controle em ordem cronológica ao introduzir ou alterar o ranqueamento e comparar o alcance de conteúdo e de grupos de produtores nos dois braços. Porque: o ranqueamento pode amplificar ou suprimir categorias de conteúdo sem que ninguém tenha decidido isso.
28. **DEVERIA** declarar na interface quando o feed é ranqueado e oferecer a opção cronológica quando o produto prometer uma ordem. Porque: o leitor que espera ordem de tempo interpreta ranqueamento como item perdido.

### Invalidação

29. **DEVE** verificar visibilidade (item existente, produtor ativo, bloqueio, silenciamento, privacidade) na hidratação, no momento da leitura, e não confiar em que a lista materializada já esteja limpa. Porque: a remoção assíncrona sempre tem atraso, e esse atraso não pode expor item excluído, bloqueado ou privado.
30. **DEVE** remover de forma assíncrona e idempotente as entradas afetadas por exclusão, suspensão e deixar de seguir, e reconciliar periodicamente a lista contra a fonte. Porque: entrada inválida ocupa espaço e página, e a reconciliação corrige o que a remoção por evento perdeu.
31. **DEVERIA** tratar a hidratação em lote e com caches separados por tipo de objeto (item, autor, mídia), tolerando objeto ausente (descartar a entrada e seguir). Porque: uma entrada que aponta para item removido não pode derrubar a página inteira, e hidratar um por um repete o problema de consultas em excesso.
32. **DEVE** propagar exclusão exigida por lei ou por política para as listas materializadas e para os caches, com prazo declarado. Porque: o item some da fonte e continua acessível por cópias derivadas.

### Backfill e reconstrução

33. **DEVE** definir a política de backfill ao seguir: copiar os `n` itens mais recentes do produtor, não copiar nada e deixar o pull cobrir o passado, ou um valor por produtor, com `n` limitado. Porque: seguir uma conta com histórico longo não pode custar uma cópia ilimitada, e feed vazio logo após seguir parece defeito.
34. **DEVE** tratar o deixar de seguir como remoção das entradas daquele produtor (ou como filtro na leitura enquanto a remoção corre), com opção explícita de manter o histórico só quando o produto exigir. Porque: sem isso o leitor continua vendo quem deixou de seguir.
35. **DEVE** montar sob demanda o feed ausente (leitor novo, inativo que volta, partição perdida) pelo caminho de pull e gravar o resultado, com coalescência por leitor. Porque: reconstruir todos os feeds ao mesmo tempo é uma tempestade de cache vazio ([escalabilidade 18](../escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache.md)).
36. **DEVE** versionar o formato da entrada e da lista e reconstruir mudanças de regra em segundo plano, lendo pela versão antiga até a nova estar completa. Porque: mudança aplicada só ao futuro deixa o feed com dois comportamentos e a reconstrução abrupta derruba a origem.
37. **DEVE** reconciliar a lista com a fonte quando o produtor muda de classe: ao passar a push, preencher as entradas recentes; ao passar a pull, deixar a leitura unir a lista antiga com a fonte, sem duplicar. Porque: a fusão com deduplicação cobre a transição sem janela de lacuna.
38. **EVITAR** reconstruir feed de todos os leitores por varredura única sem limite de taxa. Porque: satura a origem e os caches de uma só vez.

### Operação

39. **DEVERIA** medir por feed: latência de abertura em percentis, proporção de leituras que caem no caminho pull, tamanho médio da lista, profundidade de rolagem, atraso do fan-out e taxa de entradas descartadas na hidratação. Porque: são os sinais que dizem se os limiares do híbrido estão certos e se a materialização está saudável.
40. **EVITAR** apresentar contadores de itens novos ou de total como exatos. Porque: são derivados de caminho assíncrono e divergem da lista; rotulá-los como aproximados evita disputa com o leitor.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Poucos seguidores por produtor e baixa escala | Pull com cache curto do feed montado | Push para a maioria dos leitores |
| Leitura muito mais frequente que publicação (`φ_leitura / φ_evento ≥ H/L`) | Push para esse par | Pull para esse par |
| Distribuição de seguidores muito desigual | Híbrido: push como regra, pull para produtores grandes | Push puro, se o maior produtor ainda cabe na capacidade medida |
| Muitos leitores inativos | Não empurrar para inativos; montar no retorno | Manter push se a base é quase toda ativa |
| Leitor segue milhares de produtores | Limitar fontes pull; materializar mais para ele | Mesclagem completa só se a latência medida cabe na meta |
| Produto promete ordem de tempo | Chave (instante, identificador) e cursor por posição | Ranqueado com lista congelada e cursor por pontuação |
| Ranqueamento ainda em experimentos rápidos | Candidatos por pull e pontuação na leitura | Candidatos pré-selecionados por push quando a pontuação estabilizar |
| Item atrasado pelo fan-out com chave anterior ao que o leitor viu | Ordenar por instante de entrada no feed se a prioridade é não perder item | Ordenar por criação se a prioridade é fidelidade de ordem |
| Seguir produtor com histórico longo | Copiar `n` recentes ou deixar o pull cobrir | Cópia total só para produtores pequenos |
| Leitor pede página além do teto materializado | Pull com limite de profundidade | Encerrar o feed e dizer que acabou |
| Exclusão, bloqueio ou privacidade mudou | Filtro na hidratação agora e remoção assíncrona depois | Nunca depender só da remoção assíncrona |
| Mudança de formato ou de regra do feed | Versão nova, reconstrução em segundo plano, leitura pela versão antiga | Reconstrução sob demanda por leitor se a base é pequena |

> Nota (posição minoritária): parte dos relatos de plataformas grandes prefere pull puro (itens por produtor, montagem na leitura) porque deixa a lógica de relevância mudar sem refazer nenhuma lista materializada, e porque experimentos com algoritmo novo não pedem backfill. Aceita o custo de leitura maior. Relatos públicos também indicam que a arquitetura de montagem muda ao longo do tempo, então registre os gatilhos de revisão da decisão (taxa de leitura no caminho pull, atraso do fan-out, custo de armazenamento).

> Nota (decisão por taxas versus por seguidores): a literatura acadêmica decide por par pela razão entre a frequência de leitura e a de publicação, e prova que a decisão local minimiza o custo global. Os guias práticos usam o número de seguidores como substituto. O substituto erra para o produtor grande cujos seguidores quase não abrem o feed (push desperdiça) e para o produtor pequeno com seguidores muito ativos (pull repete). Meça as taxas quando o custo justificar.

## Checklist

**Ao planejar**

- [ ] A fonte da verdade (itens e grafo de seguimento) está separada do feed derivado, e há procedimento de reconstrução ensaiado.
- [ ] Estimei gravações por item, leituras por abertura, frequência de publicar e de abrir o feed, e o produtor com mais seguidores.
- [ ] A estratégia (pull, push ou híbrido) tem os limiares e a regra de reclassificação escritos, com histerese.
- [ ] A entrada guarda só identificador e chave de ordem; a hidratação é em lote.
- [ ] A chave de ordem é total e imutável, e o cursor é opaco, composto e vinculado ao formato.
- [ ] Defini a ordem do item atrasado, o teto da lista e a conduta além do teto.
- [ ] Defini a política de backfill ao seguir e a de deixar de seguir.
- [ ] Defini o caminho cronológico de contingência e, se ranqueado, o grupo de controle.
- [ ] Fan-out de produtores grandes isolado, com limite de taxa.

**Ao revisar**

- [ ] A inserção de entrada é idempotente por (leitor, item).
- [ ] A visibilidade é verificada na hidratação, e a remoção assíncrona é reconciliada.
- [ ] O fan-out não roda no caminho da publicação.
- [ ] O atraso do fan-out e a proporção de leituras em pull são medidos.
- [ ] Reconstruir feeds tem limite de taxa e coalescência por leitor.
- [ ] Cursor malformado ou expirado devolve erro distinguível.
- [ ] Exclusão por lei chega às listas e aos caches no prazo declarado.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Publicar de uma conta grande atrasa a entrega de todos os feeds | Isolar o fan-out do produtor grande; passar para pull; limite de taxa |
| Latência de abertura cresce com o número de seguidos | Limitar fontes pull; materializar mais; paralelizar; cursor |
| Feed guarda o conteúdo completo dos itens | Guardar só identificador e chave de ordem; hidratar em lote |
| Item excluído ou de conta bloqueada ainda aparece | Verificar visibilidade na hidratação; remover entradas por evento e reconciliar |
| Itens repetidos ou pulados ao rolar | Cursor por chave com desempate; nunca página por número |
| Página volta com poucos itens e o app encerra a rolagem | Fim só por ausência de cursor; buscar `tamanho + 1` |
| Feed de usuário novo ou que acabou de seguir vazio | Backfill dos `n` recentes ou pull na primeira leitura |
| Feed de usuário inativo atualizado a cada publicação | Pular push para inativos; montar no retorno |
| Lista única reconstruída para todos ao mesmo tempo | Montagem sob demanda por leitor, com coalescência e limite de taxa |
| Cursor de feed ranqueado por instante repete itens | Lista congelada ou cursor com pontuação e desempate |
| Ranqueamento sem baseline, mudanças não medidas | Grupo de controle cronológico e comparação de alcance |
| Atraso do fan-out cresce sem ninguém perceber | Alerta no atraso, em percentis |
| Reclassificação de produtor deixa lacuna ou duplicata | Reconciliar e deduplicar na fusão |
| Leitor continua vendo quem deixou de seguir | Remover as entradas do produtor ou filtrar na leitura |

## Exemplo agnóstico

```
# Publicar: item guardado uma vez; fan-out assíncrono
publicar(produtor, conteudo):
    em transação:                                            # item e evento juntos: caixa de saída
        item = armazenar_item(produtor, conteudo, criado_em=agora(), id=novo_id())
        gravar_evento_saida("item.criado", item.id, produtor)
    return item.id

# Trabalhador de fan-out (filas separadas por classe do produtor)
ao_receber("item.criado", id, produtor):
    se classe(produtor) == PULL:                             # produtor grande: não empurra
        return
    para cada bloco de seguidores_ativos(produtor, tamanho=1000):
        para cada leitor em bloco:
            inserir_se_ausente(feed[leitor], entrada(id, chave=(criado_em, id)))   # idempotente
            aparar(feed[leitor], teto=800)                   # janela limitada
    # leitores inativos: não recebem; ao passar a inativo, o leitor é marcado com feed_vencido

# Ler: une lista materializada e fontes pull, com cursor composto
ler_feed(leitor, cursor_opaco, tamanho):
    c = decodificar(cursor_opaco) ?? cursor_inicial()        # posição por fonte
    se feed_ausente(leitor) ou feed_vencido(leitor):         # vencido = velho, não vazio
        marcar_ativo(leitor)                                 # antes: volta a receber o fan-out
        reconstruir_por_pull(leitor, limite=teto)            # todos os produtores seguidos; coalesce por leitor
        limpar feed_vencido(leitor)
    fontes = [lista_materializada(leitor)] + fontes_pull(leitor, limite_fontes=50)   # classes PULL e TRANSICAO
    pagina = []
    repetir até TETO_VOLTAS:
        candidatas = deduplicar(mesclar_por_chave(fontes, apos=c, parar_em=tamanho + 1))
        para cada o em hidratar_em_lote(candidatas), em ordem, enquanto len(pagina) < tamanho:
            c = avancar(c, o)                                # última EXAMINADA, visível ou não
            se visivel(leitor, o): pagina.add(o)             # exclusão, bloqueio, privacidade
        mais = existe_candidata(fontes, apos=c)
        se pagina nao vazia ou nao mais: parar
    return pagina, (codificar(c) se mais senão "")           # página vazia com cursor: o cliente continua

# Seguir e deixar de seguir
seguir(leitor, produtor):
    gravar_relacao(leitor, produtor)
    se classe(produtor) em {PUSH, TRANSICAO}:
        copiar_recentes(produtor -> feed[leitor], n=20)      # backfill limitado
    # produtor PULL: a leitura já o cobre

deixar_de_seguir(leitor, produtor):
    remover_relacao(leitor, produtor)                        # a leitura já filtra por relação
    enfileirar_remocao(feed[leitor], origem=produtor)        # assíncrona, idempotente

# Reclassificar produtor (histerese: sobe acima de A, desce abaixo de B, B < A)
reavaliar(produtor):
    se classe=PUSH e seguidores > A: classe = PULL           # entradas antigas valem; fusão deduplica
    se classe=PULL e seguidores < B:
        classe = TRANSICAO                                   # empurra os novos e a leitura ainda puxa
        enfileirar_backfill(produtor, recentes=n, ao_concluir = (se classe=TRANSICAO: classe = PUSH))
```

## Referências

**Livros**

- Alex Xu, *System Design Interview: An Insider's Guide*, vol. 1, cap. 12 "Design A News Feed System" — https://bytebytego.com/courses/system-design-interview/design-a-news-feed-system — embasa: fluxos de publicação e de montagem, fan-out na escrita e na leitura, híbrido com contas de muitos seguidores em pull, filtro por silenciamento, cache de identificadores com limite, hidratação, camadas de cache.

**Artigos/papers**

- Silberstein, Terrace, Cooper e Ramakrishnan, *Feeding Frenzy: Selectively Materializing Users' Event Feeds*, SIGMOD 2010 — https://sns.cs.princeton.edu/assets/papers/2010-sigmod-silberstein.pdf — embasa: custo de push e de pull, regra de decisão por razão entre frequência de leitura e de publicação, decisão local ótima, coerência global e por produtor, diversidade, propriedades do feed, adaptação por prioridade, mudança de classe por par.
- Huszár, Ktena, O'Brien, Belli, Schlaikjer e Hardt, *Algorithmic Amplification of Politics on Twitter* (PNAS 2022; arXiv:2110.11010) — https://arxiv.org/pdf/2110.11010 — embasa: grupo de controle em ordem cronológica como linha de base, medição da amplificação, limite de interferência entre grupos.

**Blogs**

- Michael Hahn, *Evolving API Pagination at Slack*, 2017 — https://slack.engineering/evolving-api-pagination-at-slack/ — embasa: limites do deslocamento (custo crescente, itens repetidos com escrita frequente), cursor por posição, cursor opaco codificado, cursor composto entre fontes.
- Stream, *How to Fan-Out Activities to Millions of Followers* — https://getstream.io/blog/fan-out-activities-followers/ — embasa: custo de escrita versus de leitura, desperdício com inativos, saturação de fila por conta grande, faixas do híbrido, classificação, roteador, fusão com deduplicação.
- Stream, *How Do I Architect a Scalable Activity Feed System That Won't Crash Under Load?* — https://getstream.io/blog/scalable-activity-feed-architecture/ — embasa: eventos imutáveis, visão de serviço e hidratação, paginação por chave, mudança de agregação só vale para o futuro, pull facilita experimentos de ranqueamento.

**Sites/guias de referência**

- Twitter, *the-algorithm*, `home-mixer/README.md` — https://raw.githubusercontent.com/twitter/the-algorithm/main/home-mixer/README.md — embasa: etapas de candidatos, hidratação, pontuação, filtros e mistura; abas cronológicas ao lado da ranqueada; caminho cronológico de contingência; cursor e paginação na camada de serviço.
- Stream, documentação de seguir e deixar de seguir — https://getstream.io/activity-feeds/docs/javascript/follows/ — embasa: política de cópia de itens existentes ao seguir (limite configurável), remoção das atividades anteriores ao deixar de seguir, operações idempotentes de seguir e deixar de seguir.
