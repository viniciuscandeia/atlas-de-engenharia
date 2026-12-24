---
assunto: banco-de-dados
topico: armazenamento-interno-e-motores
resumo: Como um motor de banco guarda e recupera dados (páginas, buffer pool, B-tree x LSM, WAL, checkpoint, recuperação, versões de linha, linha x coluna) e que trade-offs isso impõe à escolha e à configuração.
quando_ler: ao escolher ou configurar o motor de armazenamento, ao dimensionar memória e disco, ao decidir o nível de durabilidade de commit, ao investigar latência de escrita, inchaço de tabela ou tempo de recuperação após queda
relacionados: [banco-de-dados/09-indices, banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/13-locks-e-contencao-no-banco, banco-de-dados/21-oltp-olap-e-armazenamento-colunar, banco-de-dados/24-operacao-e-saude-do-banco, banco-de-dados/17-replicacao-e-replicas-de-leitura, banco-de-dados/23-cdc-captura-de-mudancas]
---
# Armazenamento interno e motores

## Conceitos

**Motor de armazenamento.** Camada do banco que organiza dados em mídia persistente, move-os entre disco e memória, registra mudanças para sobreviver a falhas e devolve versões corretas de linhas. Todas as garantias vistas pela aplicação (durabilidade, atomicidade, isolamento) são implementadas aqui; as decisões de configuração mudam o perfil de latência, vazão, espaço e risco de perda.

**Hierarquia de custo.** Leitura em memória custa nanossegundos; em disco, de dezenas de microssegundos (SSD) a milissegundos (HDD). A unidade de I/O é o bloco, não o byte: alterar 1 byte obriga a ler e depois gravar um bloco inteiro. Quase todo projeto de motor existe para (a) evitar I/O, (b) transformar I/O aleatório em sequencial e (c) provar que o dado confirmado sobrevive a uma queda.

**Página.** Unidade fixa de armazenamento e de transferência (tipicamente 4 a 16 KiB, múltipla do bloco do dispositivo). Tabelas e índices são sequências de páginas. Layout comum, a *página com slots*:

- cabeçalho (inclui o número de sequência do último registro de log que alterou a página, o LSN, e opcionalmente checksum);
- array de ponteiros de item (deslocamento + tamanho) crescendo do início;
- espaço livre no meio;
- registros (tuplas) crescendo a partir do fim;
- área especial opcional, usada por estruturas como árvores (ponteiros para páginas irmãs).

O endereço estável de uma linha é (número da página, índice do slot). Como o ponteiro de item nunca muda enquanto não é liberado, o motor pode compactar a página movendo tuplas sem invalidar referências vindas de índices. Valores maiores que uma página vão para áreas de overflow, com ponteiro na tupla.

**Buffer pool.** Cache de páginas gerenciado pelo próprio banco, em memória compartilhada. Funções: reter páginas quentes, aceitar escritas em memória (página "suja") e permitir que a descarga ao disco ocorra depois, em segundo plano, agrupada. Substituição de páginas por algoritmo de aproximação de LRU (relógio, contadores de uso); varreduras grandes usam um anel pequeno de buffers para não expulsar o conjunto quente. O banco costuma conviver com o cache de páginas do sistema operacional, abaixo dele: um dado lido fica potencialmente em duas camadas (cópia dupla). O buffer pool tem conhecimento semântico (sabe o que é índice, o que pode ser descartado, o que precisa de log antes de descer); o cache do SO guarda blocos comprimidos/lidos de arquivo e amortece o que o buffer pool não retém.

**Duas famílias de estrutura.**

| | Árvore com atualização no lugar (B-tree) | Árvore de logs (LSM-tree) |
|---|---|---|
| Ideia | Páginas ordenadas em árvore balanceada de alto fan-out; atualiza a página existente | Escritas vão para uma tabela ordenada em memória; ao encher, vira arquivo imutável ordenado em disco; arquivos são fundidos em segundo plano (compactação) |
| Escrita | Lê a página, altera, grava a página inteira depois (aleatório); divisões de página propagam para cima | Em memória + log sequencial; I/O de dados é sequencial e adiado para a compactação |
| Leitura de ponto | 1 caminho raiz→folha (poucos níveis, raiz em cache) | Consulta memória e depois vários arquivos, do mais novo ao mais velho; filtros probabilísticos evitam arquivos sem a chave |
| Leitura por faixa | Folhas encadeadas e ordenadas; muito eficiente | Fusão de vários arquivos ordenados; filtros não ajudam |
| Espaço | Fragmentação interna das páginas (preenchimento parcial após divisões) | Versões antigas e marcas de remoção até a compactação; compressão tende a ser melhor em arquivos imutáveis grandes |
| Custo oculto | Escrita aleatória e grande amplificação por página | Compactação consome I/O e CPU contínuos; picos podem causar travamentos de escrita |

**Amplificações** (três métricas que não se otimizam juntas):

- *Amplificação de escrita*: bytes gravados no dispositivo ÷ bytes lógicos gravados pela aplicação.
- *Amplificação de leitura*: leituras físicas por consulta lógica.
- *Amplificação de espaço*: bytes ocupados em disco ÷ bytes de dados úteis.

Regra empírica: é possível otimizar bem duas das três; a terceira paga. A compactação é o botão que move o motor entre esses extremos. Em B-tree, o custo de leitura da página é pago na hora da escrita; em LSM, o custo é adiado e desacoplado (compactação em segundo plano). Dispositivos de memória flash acrescentam amplificação própria (coleta de lixo interna), e o custo por GB faz o espaço pesar mais.

**Write-ahead log (WAL).** Regra central de recuperação: o registro de log que descreve uma mudança vai para armazenamento estável antes da página alterada. O log é sequencial (barato), e as páginas sujas descem ao disco quando convier. Isso corresponde às políticas *steal* (página com dado não confirmado pode ser gravada) e *no-force* (o commit não exige gravar as páginas, só o log). Registro típico: identificador da transação, objeto, valor anterior (para desfazer) e/ou valor posterior (para refazer), mais checksum. Três esquemas de conteúdo:

- *físico*: bytes alterados em posição exata;
- *lógico*: a operação de alto nível (mais compacto, difícil de reaplicar com concorrência);
- *fisiológico*: alvo é uma página, a posição é dada pelo slot (híbrido; o mais comum, permite reorganizar a página).

**Commit durável.** Uma transação só é confirmada ao cliente depois que seus registros de log chegaram a mídia não volátil. "Chegaram" significa chamada de sincronização ao dispositivo concluída, não apenas `write` ao cache do sistema operacional. A cadeia de caches é: cache de páginas do SO → cache da controladora → cache do próprio disco. Cada camada com cache de escrita volátil e sem proteção de energia (bateria/capacitor) pode mentir sobre a persistência. *Group commit* agrupa vários commits concorrentes em uma sincronização.

**Commit assíncrono.** Variante em que o servidor responde antes da sincronização do log. Garante consistência e ordem de commit, mas não durabilidade das últimas transações: a janela de perda é limitada pelo intervalo do escritor de log em segundo plano (na prática, de algumas vezes esse intervalo). É distinto de desligar a sincronização globalmente, que pode corromper o banco.

**Páginas parcialmente gravadas (torn pages).** Páginas de banco são maiores que o setor atômico do disco; uma queda pode gravar só parte. Defesa: registrar a imagem completa da página no log na primeira alteração após cada checkpoint (a recuperação a restaura por inteiro); alternativa: o sistema de arquivos ou dispositivo garantir escrita atômica da página. Checksums por página e por registro de log detectam corrupção silenciosa.

**Checkpoint.** O log não pode crescer sem limite e a recuperação não pode reaplicar tudo desde o início. Periodicamente o motor: (1) anota o ponto de refazer (posição do log em que o checkpoint começou), (2) descarrega páginas sujas de forma gradual para não parar o sistema, (3) grava um registro de checkpoint no log, (4) atualiza um arquivo de controle com a localização. Segmentos de log anteriores ao ponto de refazer podem ser reciclados ou arquivados. Checkpoint frequente = recuperação rápida, mais I/O e mais imagens completas de página no log; checkpoint raro = o oposto. A variante simples (bloqueante: para novas transações e espera as ativas) é fácil, mas inaceitável em produção.

**Recuperação após queda.** Ao subir, o motor lê o arquivo de controle; se o estado não é "desligado limpo", entra em recuperação:

1. Parte do ponto de refazer do último checkpoint.
2. Reaplica registros em ordem. Para cada registro de página sem imagem completa, só reaplica se o LSN do registro for maior que o LSN gravado na página (a reaplicação não é idempotente sem essa checagem). Imagens completas sobrescrevem a página e são idempotentes.
3. Desfaz o efeito de transações que não confirmaram. Motores com versões de linha (ver abaixo) podem tratar isso como "ignorar versões de transações não confirmadas" em vez de reescrever dados.
O tempo de recuperação é proporcional ao log entre o ponto de refazer e o fim; é o preço de *no-force + steal*.

**Alternativas ao WAL.** Cópia na escrita de páginas (*shadow paging*: nova versão da árvore, troca atômica da raiz) dispensa refazer e desfazer, mas gera escritas aleatórias, fragmentação, coleta de lixo e um escritor por vez. Arquivo de diário (copiar a página original antes de sobrescrever) é simples; foi largamente substituído por WAL. Motores de LSM usam o próprio log + memória: a tabela em memória é reconstruída reexecutando o log após reiniciar, e um manifesto registra quais arquivos existem.

**Versões de linha (MVCC) no armazenamento.** Para que leitores não bloqueiem escritores, uma atualização não sobrescreve a linha: cria uma nova versão, e a antiga permanece enquanto alguma transação ainda possa vê-la. Cada versão carrega marcas de quem a criou e de quem a removeu/substituiu, e um ponteiro para a versão mais nova. A visibilidade é decidida comparando essas marcas com o instantâneo da transação (semântica de isolamento: ver [transações e níveis de isolamento](./12-transacoes-e-niveis-de-isolamento.md)). Consequências físicas:

- versões mortas ocupam espaço em tabela e em índices (inchaço, *bloat*);
- um processo de limpeza (vacuum/purge/compactação) precisa recuperar o espaço, marcar páginas todas-visíveis e "congelar" identificadores de transação antigos;
- a limpeza só avança até a transação ativa mais antiga: transações longas, sessões ociosas dentro de transação, transações preparadas esquecidas e slots de replicação parados seguram o horizonte e provocam inchaço mesmo com limpeza ativa;
- identificadores de transação têm largura finita; sem congelamento periódico, linhas antigas parecem "do futuro" e somem (esgotamento/wraparound), com parada forçada de escritas como defesa.
Alternativas de projeto: guardar a nova versão no lugar e mover a antiga para uma área de desfazer (a leitura de versão antiga reconstrói); ou anexar versões em cadeia na própria tabela. Cada uma troca custo de leitura de versão antiga, de atualização e de limpeza.

**Orientação a linha x coluna.** *Linha*: todos os atributos de uma tupla contíguos na página; ideal para acesso por entidade (inserir, atualizar, ler a linha inteira). *Coluna*: valores de um atributo contíguos; ideal para varreduras de poucas colunas sobre muitas linhas, com compressão forte, mas ruim para ponto/atualização (remontagem de tuplas). *Híbrido* (grupos de linhas com colunas dentro): equilíbrio. Detalhes analíticos: [OLTP, OLAP e armazenamento colunar](./21-oltp-olap-e-armazenamento-colunar.md). Tabela organizada por índice (*index-organized*) guarda a linha dentro da folha da árvore de chave primária, ordenada por chave; sem ela, a tabela é um monte (*heap*) não ordenado e todos os índices apontam para o endereço (página, slot).

## Regras

1. **DEVE** manter o commit de dados que não podem ser perdidos com sincronização de log em mídia estável. Porque: o contrato de durabilidade só vale depois que o log chegou ao armazenamento não volátil.
2. **DEVE** garantir que nenhum cache de escrita volátil (controladora ou disco) esteja entre o log e a mídia sem proteção de energia, ou que ele honre comandos de descarga. Porque: dispositivos que ignoram descarga transformam commit "durável" em perda de dados e corrupção silenciosa.
3. **DEVE** manter a sincronização global ligada em produção. Porque: desligá-la permite corrupção do banco após queda, não só perda das últimas transações.
4. **DEVE** manter proteção contra páginas parcialmente gravadas (imagens completas no log ou escrita atômica comprovada pelo sistema de arquivos). Porque: sem isso, a reaplicação de log parte de página corrompida e não converge.
5. **DEVE** habilitar checksums de página quando o motor suportar e o custo for aceitável. Porque: converte corrupção silenciosa em erro detectável.
6. **DEVE** manter a limpeza de versões de linha (ou compactação) ativa e monitorada em motores com MVCC. Porque: sem ela, bloat e esgotamento de identificadores de transação são certos.
7. **DEVE** limitar a duração de transações e sessões ociosas em transação (timeouts). Porque: a transação mais antiga define o horizonte de limpeza para o banco inteiro.
8. **DEVE** medir amplificação de escrita (bytes no dispositivo ÷ bytes lógicos) em vez de supor. Porque: ela decide desgaste de SSD, teto de vazão e custo de infraestrutura.
9. **DEVERIA** escolher B-tree para carga dominada por leitura de ponto e faixa, atualizações aleatórias e latência previsível. Porque: poucos níveis e uma página por acesso dão leitura previsível.
10. **DEVERIA** escolher árvore de logs para carga dominada por escrita, ingestão contínua ou dados com chaves ordenadas por tempo, aceitando leitura mais cara e compactação. Porque: escrita sequencial e imutável reduz I/O aleatório e melhora compressão.
11. **DEVERIA** usar commit assíncrono somente por transação e somente para dados reconstituíveis ou toleráveis de perder (eventos de telemetria, trilhas de atividade). Porque: preserva consistência com ganho de vazão, mas perde as últimas confirmações em queda.
12. **DEVERIA** dimensionar o buffer pool como fração moderada da memória (ordem de 25% em servidor dedicado) e deixar o restante ao cache do SO, a sessões e a ordenações. Porque: valores muito altos duplicam cache e raramente ajudam.
13. **DEVERIA** dimensionar o limite de tamanho de log para checkpoints espaçados por tempo, não forçados por volume. Porque: checkpoints forçados concentram escrita, aumentam imagens completas de página e elevam latência.
14. **DEVERIA** colocar o log em dispositivo/volume separado ou de baixa latência quando a latência de commit for crítica. Porque: a sincronização do log está no caminho crítico de todo commit.
15. **DEVERIA** testar a recuperação (matar o processo, cortar energia em ambiente de teste) e medir o tempo. Porque: o objetivo de tempo de recuperação é uma propriedade medida, não suposta.
16. **EVITAR** varreduras grandes passando pelo buffer pool principal sem anel ou limite. Porque: expulsam o conjunto quente e degradam todas as outras consultas.
17. **EVITAR** valores grandes (documentos, binários) em linhas quentes. Porque: inflam páginas, reduzem linhas por página e pioram cache e amplificação.
18. **EVITAR** chaves primárias aleatórias muito largas em tabela organizada por índice ou em árvore de atualização no lugar. Porque: inserções em posições aleatórias dividem páginas, fragmentam e ampliam escrita.
19. **EVITAR** reorganização completa de tabela (reescrita exclusiva) em horário de pico como rotina. Porque: bloqueia leitura e escrita e exige espaço temporário do tamanho da tabela.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Carga transacional geral (leitura e escrita misturadas, atualizações pontuais, faixas) | Motor com árvore de atualização no lugar | Avaliar árvore de logs se escrita sustentada dominar |
| Ingestão contínua, escrita ≫ leitura, chaves temporais, ou meio de armazenamento só de anexação | Árvore de logs com compactação por níveis ou por camadas conforme o alvo | Árvore de atualização no lugar |
| Teto é o espaço em disco | Compactação por níveis (menor amplificação de espaço) | Compactação universal/por camadas (menor escrita, maior espaço e leitura) |
| Teto é a escrita (desgaste, vazão) | Compactação por camadas/universal; separar valores grandes das chaves | Compactação por níveis |
| Leitura de chaves inexistentes é frequente em árvore de logs | Filtros probabilísticos por arquivo | Aceitar leitura extra; filtros não ajudam em faixa |
| Dado confirmado não pode ser perdido | Commit síncrono, proteção de cache de escrita, replicação síncrona conforme o RPO | Commit assíncrono por transação |
| Latência de commit alta por sincronização | Group commit; log em dispositivo rápido; reduzir pequenas transações (agrupar em lote) | Commit assíncrono só se perda for aceitável |
| Recuperação demora demais | Reduzir intervalo/volume entre checkpoints, medir | Aceitar e ter réplica para failover |
| Escrita com pico a cada checkpoint | Espalhar a descarga de páginas sujas; aumentar o limite de log; checkpoint por tempo | Reduzir tamanho do buffer pool |
| Tabela com muitas atualizações e inchaço | Ajustar limpeza por tabela (limiares menores), reduzir transações longas | Reorganização online ou em janela |
| Escrita de pequenas linhas + leitura de linha inteira | Armazenamento por linha | Se leitura é por poucas colunas sobre muitas linhas, coluna |
| Varreduras agregadas sobre poucas colunas, muitas linhas, dados quase imutáveis | Armazenamento colunar (ver [21](./21-oltp-olap-e-armazenamento-colunar.md)) | Linha com índices cobrindo |
| Garantia de escrita atômica de página comprovada pela pilha de armazenamento | Pode desligar imagens completas de página | Manter ligadas |
| Mesma consulta lê linha e precisa do índice por chave primária sempre | Tabela organizada por índice | Monte (heap) com índices secundários |

> Nota (posição minoritária): parte da literatura de motores em memória e de armazenamento em nuvem defende dispensar buffer pool próprio ou dispensar WAL (usando serviços de armazenamento replicado ou logs distribuídos como fonte de verdade). A posição dominante em motores de nó único, adotada aqui, mantém buffer pool + WAL local. Outra divergência: a regra "no máximo ~25% da memória no buffer pool" é heurística de servidor dedicado com cache do SO; motores com E/S direta (sem cache do SO) normalmente dedicam fração bem maior.

> Nota (posição minoritária): consenso da literatura é que escolher entre B-tree e LSM-tree é um trade-off (leitura x escrita x espaço), não uma hierarquia; benchmarks comparativos variam muito com compressão, tamanho de valor e configuração de compactação. Trate qualquer número de amplificação como específico da carga e meça.

## Checklist

**Ao planejar**

- [ ] Perfil de carga caracterizado: proporção leitura/escrita, ponto x faixa, tamanho de linha, taxa de ingestão, padrão de chaves (ordenadas, aleatórias).
- [ ] Estrutura escolhida (atualização no lugar x árvore de logs) com justificativa pelos trade-offs de leitura, escrita e espaço.
- [ ] Meta de durabilidade (RPO) e de tempo de recuperação (RTO) definidas e traduzidas em: modo de commit, intervalo de checkpoint, necessidade de réplica síncrona.
- [ ] Dispositivos de armazenamento verificados: cache de escrita protegido ou desativado, descarga honrada, teste de sincronização feito.
- [ ] Dimensionamento de memória: buffer pool, cache do SO, memória por sessão/ordenação.
- [ ] Orçamento de espaço: dados + inchaço + log + espaço temporário para reorganização/compactação (margem para o pior caso da amplificação de espaço).
- [ ] Estratégia de limpeza de versões definida e limites de duração de transação decididos.
- [ ] Log (WAL) em volume com latência adequada e capacidade para o intervalo entre checkpoints e para arquivamento/replicação.
- [ ] Verificado que índice/tipos de chave não criam padrão de inserção aleatória larga em estrutura de atualização no lugar.

**Ao revisar**

- [ ] Sincronização ligada; commit assíncrono restrito a transações explicitamente toleráveis.
- [ ] Proteção contra páginas parciais ligada; checksums ligados, se disponíveis.
- [ ] Monitoramento: idade do identificador de transação mais antigo, tuplas mortas por tabela, tamanho vs. tamanho esperado, última execução da limpeza, transações mais antigas, slots/transações preparadas parados.
- [ ] Monitoramento: taxa de acerto do buffer pool, páginas sujas, duração e frequência de checkpoint, atraso de sincronização do log, pendências de compactação, travamentos de escrita.
- [ ] Amplificação de escrita medida em carga realista.
- [ ] Teste de queda/recuperação realizado e tempo registrado.
- [ ] Restauração a partir de backup e do log (recuperação até um ponto no tempo) testada, não só configurada.
- [ ] Nenhum valor grande ou coluna volumosa em linhas de acesso quente sem justificativa.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Sincronização do log desativada "para ganhar desempenho" | Reativar; usar commit assíncrono por transação ou group commit para o mesmo ganho sem risco de corrupção |
| Commit "durável" mas queda de energia perde confirmações recentes | Auditar cache de escrita de controladora/disco; exigir proteção de energia ou desativar cache; testar descarga |
| Tabela cresce sem parar apesar de poucos dados vivos | Limpeza atrasada; procurar transação longa, sessão ociosa em transação, slot parado; reduzir limiares por tabela; reorganizar |
| Servidor recusa novas escritas por esgotamento de identificadores de transação | Resolver segurados do horizonte (transações, preparadas, slots), executar limpeza; prevenir com monitoramento da idade |
| Rotina que reescreve tabela inteira com bloqueio exclusivo em horário comercial | Reorganização online ou em janela; ajustar limpeza para evitar a necessidade |
| Picos de latência periódicos de escrita | Checkpoints forçados por volume de log: aumentar limite, espalhar descarga; em árvore de logs, avaliar compactação e limites de travamento |
| Buffer pool com taxa de acerto baixa após varredura grande | Anel de buffers para varreduras; mover análise para réplica ou armazenamento colunar |
| Metade da memória em buffer pool e consultas lentas/memória do SO insuficiente | Reduzir buffer pool; deixar memória ao cache do SO e a sessões |
| Árvore de logs com leituras de ponto lentas e muitos arquivos por nível | Revisar compactação, filtros, tamanho de cache de blocos |
| Árvore de logs com espaço em disco ~2x ou mais dos dados | Compactação por níveis, limite rígido de amplificação de espaço, reservar margem |
| Chave primária aleatória e larga em estrutura de atualização no lugar com muitas divisões de página | Chave ordenada no tempo/sequencial, ou fator de preenchimento ajustado; ver [chaves](./04-chaves-e-integridade-referencial.md) e [tipos físicos](./05-modelagem-fisica-e-tipos-de-dados.md) |
| Recuperação após queda leva dezenas de minutos | Reduzir volume de log entre checkpoints; medir; planejar failover em réplica ([replicação](./17-replicacao-e-replicas-de-leitura.md)) |
| Imagens completas de página desligadas sem garantia de escrita atômica | Reativar; só desligar com sistema de arquivos/dispositivo comprovadamente atômico |
| Documentos grandes inline em tabela de acesso quente | Separar em tabela/armazenamento próprio; manter só metadados na linha quente |

## Exemplo agnóstico

Caminho de escrita e leitura em um motor B-tree com WAL (pseudocódigo):

```
função atualizar(tx, chave, novo_valor):
    pagina = buffer_pool.fixar(localizar_folha(chave))   # lê do disco se ausente
    versao_nova = nova_versao(chave, novo_valor, criada_por=tx.id)
    versao_antiga = pagina.achar(chave)
    versao_antiga.removida_por = tx.id                   # MVCC: não sobrescreve
    pagina.inserir(versao_nova)

    registro = log.anexar(tx.id, pagina.id, slot, antes, depois)  # só em memória do log
    pagina.lsn = registro.lsn
    pagina.suja = verdadeiro
    buffer_pool.liberar(pagina)

função confirmar(tx):
    reg = log.anexar(COMMIT, tx.id)
    log.sincronizar_ate(reg.lsn)        # group commit: agrupa com outros commits
    responder_cliente(OK)               # só depois da sincronização

função descarregar_pagina_suja(pagina):             # escritor em segundo plano
    log.sincronizar_ate(pagina.lsn)     # WAL: log antes da página
    disco.gravar(pagina)
    pagina.suja = falso
```

Checkpoint e recuperação:

```
função checkpoint():
    ponto_refazer = log.posicao_atual()
    para pagina em buffer_pool.sujas():  # espalhado no tempo, com limite de taxa
        descarregar_pagina_suja(pagina)
    reg = log.anexar(CHECKPOINT, ponto_refazer)
    log.sincronizar_ate(reg.lsn)
    arquivo_controle.gravar(ultimo_checkpoint = reg.posicao)  # atômico
    log.reciclar_antes_de(ponto_refazer)

função recuperar():
    ctl = arquivo_controle.ler()
    se ctl.estado == DESLIGADO_LIMPO: retornar
    para r em log.ler_a_partir_de(ctl.ponto_refazer):
        pagina = buffer_pool.fixar(r.pagina)
        se r.tem_imagem_completa:
            pagina.sobrescrever(r.imagem)            # idempotente
        senão se r.lsn > pagina.lsn:
            r.refazer(pagina); pagina.lsn = r.lsn    # evita reaplicar
    # transações sem COMMIT no log: suas versões ficam invisíveis
    # e a limpeza as remove depois
```

Árvore de logs (LSM), caminho essencial:

```
função escrever(chave, valor):
    log.anexar(PUT, chave, valor)       # durabilidade do que está só em memória
    memtable.inserir(chave, valor)      # ordenada, em memória
    se memtable.tamanho >= LIMITE:
        arquivo = memtable.congelar_e_gravar_ordenado()   # sequencial, imutável
        nivel0.adicionar(arquivo); log.truncar_ate(arquivo)

função ler(chave):
    v = memtable.achar(chave)
    se v != nulo: retornar v           # escrita mais recente; pode ser lápide
    para arquivo em arquivos_do_mais_novo_ao_mais_velho(chave):
        se filtro(arquivo).pode_conter(chave):          # evita I/O em ausentes
            v = arquivo.buscar(chave)
            se v != nulo: retornar v   # PUT ou marca de remoção (lápide)
    retornar nulo

processo compactar():                   # em segundo plano
    escolher arquivos sobrepostos; fundir por chave;
    manter só a versão mais nova; descartar lápides sem versões abaixo;
    gravar arquivos novos; trocar atomicamente no manifesto
```

## Referências

**Livros**

- Hironobu Suzuki, *The Internals of PostgreSQL* (online, autoral), cap. 1 (layout de heap), 5 (controle de concorrência), 6 (VACUUM), 8 (gerenciador de buffers), 9 (WAL) — https://www.interdb.jp/pg/pgsql01.html (índice do livro), https://www.interdb.jp/pg/pgsql09.html, https://www.interdb.jp/pg/pgsql09/07.html, https://www.interdb.jp/pg/pgsql09/08.html, https://www.interdb.jp/pg/pgsql06.html, https://www.interdb.jp/pg/pgsql08.html — embasa: estrutura de capítulos do tema, motivação do WAL, passos de checkpoint (ponto de refazer, descarga, registro, arquivo de controle), recuperação por reaplicação com comparação de LSN e imagens completas idempotentes, papel e modos do vacuum. Observação: as páginas de capítulo abertas trouxeram principalmente introdução e índice; os detalhes de checkpoint e recuperação vêm das subpáginas 9.7 e 9.8.
- Alex Petrov, *Database Internals* (parte I, Storage Engines), página oficial — https://www.databass.dev/ — embasa: taxonomia (linha x coluna, memória x disco, atualização no lugar x imutável), B-tree e variantes, WAL e gerenciamento de buffer como estruturas auxiliares, armazenamento em log (LSM). Observação: só o sumário foi aberto, não o texto dos capítulos.
- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 3 (Storage and Retrieval), página oficial — https://dataintensive.net/ — consultado apenas como indicação do livro (a página não detalha o capítulo); não embasa regras específicas deste tópico.

**Artigos/papers**

- Patrick O'Neil, Edward Cheng, Dieter Gawlick, Elizabeth O'Neil, *The Log-Structured Merge-Tree (LSM-Tree)*, Acta Informatica (1996) — https://www.cs.umb.edu/~poneil/lsmtree.pdf — embasa: motivação (B-tree dobra o custo de I/O de indexação de tabelas de histórico com muitas inserções), componente em memória + componentes em disco fundidos em lote, redução de movimento de cabeça de disco, perda de eficiência em buscas com resposta imediata (útil quando inserções superam leituras).

**Blogs**

- Mark Callaghan, *Read, write and space amplification: pick 2* (Small Datum) — http://smalldatum.blogspot.com/2015/11/read-write-space-amplification-pick-2_23.html — embasa: definições de amplificação de leitura, escrita e espaço; B-tree com menor amplificação de leitura e LSM com menor de escrita; custo de leitura da página adiado na LSM; amplificação extra de flash; filtros probabilísticos não ajudam em faixa.

**Sites/guias de referência**

- Documentação do PostgreSQL, *Reliability and the Write-Ahead Log* (cap. 28.1) — https://www.postgresql.org/docs/current/wal-reliability.html — embasa: cadeia de caches (SO, controladora, disco), bateria/capacitor, páginas parcialmente gravadas e imagens completas de página, checksums de registros e de páginas, o que se perde em queda de energia.
- Documentação do PostgreSQL, *Asynchronous Commit* (cap. 28.4) — https://www.postgresql.org/docs/current/wal-async-commit.html — embasa: commit assíncrono (consistência e ordem preservadas, janela de perda de até 3 vezes o intervalo do escritor de log), diferença para desligar a sincronização, group commit.
- Documentação do PostgreSQL, *Routine Vacuuming* — https://www.postgresql.org/docs/current/routine-vacuuming.html — embasa: motivos da limpeza, inchaço, reorganização completa com bloqueio exclusivo, esgotamento de identificadores de transação e congelamento, limiares de autolimpeza, transações longas/slots/transações preparadas segurando o horizonte.
- Documentação do PostgreSQL, *Database Page Layout* — https://www.postgresql.org/docs/current/storage-page-layout.html — embasa: layout da página com slots (cabeçalho, ponteiros de item, espaço livre, tuplas, área especial), LSN na página, endereço (página, item), marcas de criação/remoção na versão da linha.
- Documentação do PostgreSQL, *Resource Consumption* (`shared_buffers`) — https://www.postgresql.org/docs/current/runtime-config-resource.html — embasa: ordem de ~25% da RAM para buffer pool em servidor dedicado, ganho limitado acima de ~40% porque o SO também faz cache, relação com o tamanho do log.
- Wiki do RocksDB, *RocksDB Overview* — https://github.com/facebook/rocksdb/wiki/RocksDB-Overview — embasa: memtable, log, arquivos ordenados imutáveis, manifesto, tipos de compactação e seus trade-offs.
- Wiki do RocksDB, *RocksDB Tuning Guide* — https://github.com/facebook/rocksdb/wiki/RocksDB-Tuning-Guide — embasa: definições operacionais de amplificações, compactação em níveis (multiplicador ~10, estimativa de amplificação de escrita da ordem de dezenas), filtros de Bloom (~10 bits por chave, ~1% de falsos positivos, não ajudam em faixa), cache de blocos x cache do SO.
- CMU 15-445/645 (Andy Pavlo), notas da aula 4 (*Database Storage II*), 5 (*Storage Models & Compression*) e 20 (*Database Logging*), Outono 2024 — https://15445.courses.cs.cmu.edu/fall2024/notes/04-storage2.pdf, https://15445.courses.cs.cmu.edu/fall2024/notes/05-storage3.pdf, https://15445.courses.cs.cmu.edu/fall2024/notes/20-logging.pdf, calendário em https://15445.courses.cs.cmu.edu/fall2024/schedule.html — embasa: armazenamento em log (memtable, tabelas ordenadas, compactação, trade-offs), tabela organizada por índice, modelos linha/coluna/híbrido, steal/force, WAL, group commit, esquemas de log físico/lógico/fisiológico, checkpoint, shadow paging e arquivo de diário.
