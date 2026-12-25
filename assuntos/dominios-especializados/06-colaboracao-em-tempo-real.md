---
assunto: dominios-especializados
topico: colaboracao-em-tempo-real
resumo: "Como projetar produtos em que várias pessoas editam o mesmo artefato ao mesmo tempo: modelo do documento, OT × CRDT, servidor autoritativo, presença, desfazer por usuário, histórico, permissões, escala por documento e offline."
quando_ler: "ao projetar edição simultânea de documento, quadro, planilha ou design, ou ao escolher entre servidor autoritativo com transformação operacional e CRDT"
relacionados: [dominios-especializados/01-fundamentos-e-criterio-de-entrada, dominios-especializados/02-sistemas-de-tempo-real, dominios-especializados/04-jogos-e-simulacao, sistemas-distribuidos-e-consistencia, apis-e-contratos, escalabilidade-e-performance, identidade-e-acesso, arquitetura-de-clientes, concorrencia-e-estado, ciclo-de-vida-dos-dados]
---
# Colaboração em tempo real

Este tópico cobre o domínio de produto. Teoria de CRDTs e local-first: [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/). Transporte genérico em tempo real (canais persistentes, reconexão de transporte, formatos de mensagem): [APIs e contratos](../apis-e-contratos/). Simulação multijogador com estado autoritativo e predição: [jogos e simulação](./04-jogos-e-simulacao.md). Restrição dominante e isolamento do núcleo: [fundamentos](./01-fundamentos-e-criterio-de-entrada.md).

**Critério de entrada.** Use este tópico quando duas ou mais pessoas editam o mesmo artefato na mesma sessão e precisam ver a edição alheia em segundos. Se a edição concorrente é rara e feita por formulário, basta escrita condicional com versão: ver [concorrência e estado](../concorrencia-e-estado/).

## Conceitos

**Problema.** Dois ou mais participantes editam o mesmo artefato; cada um precisa ver o efeito da própria edição imediatamente (sem esperar rede) e, depois de trocadas as edições, todos precisam ver o mesmo resultado, com a intenção de cada autor preservada. A literatura clássica formula três propriedades: **convergência** (réplicas que viram as mesmas operações têm o mesmo estado), **preservação de causalidade** (uma operação não é aplicada antes daquelas de que depende) e **preservação de intenção** (o efeito de uma operação, após ajustes por concorrência, equivale ao que o autor pretendia no estado em que a fez). Convergir não basta: um texto pode convergir e mesmo assim sair ilegível (inserções concorrentes intercaladas caractere a caractere).

**Modelo otimista.** Cada cliente mantém uma réplica local, aplica a edição na hora e envia a operação. Isso exige uma regra para reconciliar operações concorrentes. Duas famílias:

- **Transformação operacional (OT)**: operações são expressas em relação a uma posição/estado; ao receber uma operação concorrente, a réplica a transforma contra as operações locais ainda não conhecidas pelo remetente (ex.: remover o caractere na posição 2 vira posição 3 depois de uma inserção anterior). Com um servidor que define a ordem total, cada cliente só precisa transformar contra o servidor (pares cliente-servidor), evitando a transformação entre três ou mais participantes, a parte mais complexa e propensa a erro da teoria.
- **CRDT**: cada elemento ganha identidade estável e as operações comutam por construção, então a ordem de chegada não importa. Troca-se a complexidade de transformar pela de manter metadados por elemento (identificadores, marcadores de remoção) e por limites na expressão de intenção de alto nível.
- **Registrador por propriedade com ordem do servidor** (variante pragmática, comum em editores gráficos): o documento é um mapa objeto → propriedade → valor; o servidor guarda o último valor recebido por propriedade. Não há mesclagem dentro de uma propriedade; edições em propriedades distintas nunca conflitam.

**Autoridade.** Servidor autoritativo: o estado "oficial" é o que o servidor aceitou e ordenou; clientes aplicam local e especulativamente. Sem autoridade (ponto a ponto/local-first): a réplica local é primária e o servidor, se existir, é apenas retransmissor e armazenamento. A escolha determina permissões, auditoria, compactação e escala.

**Presença** é estado efêmero (cursor, seleção, nome, cor, viewport, "digitando"), sem valor histórico, que não pertence ao documento.

**Desfazer** em colaboração é seletivo: cada pessoa desfaz as próprias operações, não a última operação global.

## Regras

1. **DEVE** escolher o modelo de reconciliação pelo tipo do artefato antes de qualquer código: texto rico com estrutura e esquema estrito, árvore de objetos com propriedades, lista ordenada, tabela. Porque: cada modelo preserva intenção bem em um tipo e mal em outros; trocar depois reescreve armazenamento, protocolo e desfazer.
2. **DEVE** aplicar a edição local imediatamente e tratar a confirmação do servidor como reconciliação, não como pré-requisito. Porque: latência perceptível na digitação ou arrasto destrói o produto.
3. **DEVE** modelar o documento com identidade estável para cada elemento (ID gerado no cliente, com componente único do cliente) e granularidade de operação compatível com a intenção (propriedade, nó, intervalo de texto). Porque: posições numéricas são frágeis sob concorrência e IDs permitem criar objetos offline sem round-trip.
4. **DEVE** representar reordenação e movimentação como operação própria sobre o elemento existente (alterar o vínculo ao pai e a posição), nunca como remover e reinserir. Porque: remover e reinserir duplica o elemento quando duas pessoas o movem ao mesmo tempo e perde a identidade (comentários, referências).
5. **DEVE** armazenar a posição de irmãos em ordem que aceite inserção entre dois vizinhos sem renumerar (posição fracionária ou identificador denso ordenado) e o vínculo ao pai junto com a posição em uma única propriedade atômica. Use cadeia de precisão arbitrária em ordem lexicográfica, não ponto flutuante. Duas inserções simultâneas no mesmo ponto geram a mesma posição: o servidor dá outra à segunda ou, sem servidor, o identificador do elemento desempata. Porque: ponto flutuante de 64 bits se esgota em cerca de 50 inserções entre os mesmos vizinhos; renumerar gera conflitos em massa; pai e posição separados produzem estados intermediários inválidos.
6. **DEVE** impedir ciclos em árvores: o servidor rejeita um novo pai que seja descendente do próprio nó; clientes ocultam transitoriamente objetos em ciclo local até o resultado autoritativo. Porque: movimentos concorrentes de A para dentro de B e B para dentro de A, cada um válido isoladamente, geram ciclo.
7. **DEVE** deixar de exibir, no cliente, a atualização remota que conflite com propriedade que ele alterou e ainda não foi confirmada, mas guardá-la como valor confirmado. Porque: exibir o remoto e depois o local faz o objeto "piscar"; e, se a edição local for recusada, é para o valor confirmado que a tela volta.
8. **DEVE** manter presença em canal e armazenamento separados do documento: sem persistência, sem entrar no histórico nem no desfazer, com expiração por heartbeat e remoção imediata na saída. Porque: presença é de alta frequência e sem valor durável; misturá-la infla o log e sobrecarrega o canal de dados.
9. **DEVE** limitar a taxa de presença no emissor (agrupar por quadro, p. ex. 15 a 30 Hz), enviar só o delta ou o último estado e suavizar (interpolar) no receptor. Porque: o último valor basta e o resto é desperdício de banda; sem interpolação o cursor parece travar.
10. **DEVE** implementar desfazer por usuário: a pilha guarda as operações do autor local; desfazer gera uma operação inversa nova, transformada/ajustada contra o que outros fizeram depois, e é difundida como edição comum. O valor anterior é guardado na edição; a entrada de refazer é gravada com o valor vigente no instante do desfazer. Porque: desfazer global desfaz o trabalho alheio; reverter estado antigo apaga edições concorrentes.
11. **DEVE** manter o conteúdo de objetos excluídos recuperável pelo desfazer do autor da exclusão (buffer no cliente ou na sessão) ou por tombstone com política de descarte. Porque: se o servidor apaga as propriedades na exclusão, "desfazer exclusão" precisa trazer o conteúdo de algum lugar.
12. **DEVE** verificar autorização no servidor a cada operação, com a permissão vigente no momento do recebimento, e aplicar mudanças de permissão a sessões abertas imediatamente (rebaixar, remover, bloquear ao revogar). Porque: a autorização feita só no handshake deixa uma sessão antiga com poder de escrita após revogação.
13. **DEVE** validar toda operação recebida contra o esquema do documento (tipos, limites, tamanho, profundidade, existência do alvo) antes de aplicar e persistir. A recusa volta ao autor com o identificador da operação; o cliente a retira das pendentes, volta ao valor confirmado e avisa. Porque: um cliente defeituoso ou malicioso pode corromper o documento para todos, e recusa sem tratamento deixa a tela do autor diferente da dos demais.
14. **DEVE** persistir o log de operações (ou atualizações) de forma durável antes de confirmar ou de difundir, com sequência monotônica por documento. Porque: ack seguido de perda do nó perde edição que o autor já viu como salva.
15. **DEVE** produzir instantâneos periódicos e compactar o log em segundo plano, preservando o que for necessário para reconexão e para versões nomeadas. Porque: reabrir um documento reaplicando milhões de operações é lento e o armazenamento cresce sem limite.
16. **DEVE**, no modelo com servidor autoritativo, rotear todas as sessões de um mesmo documento para a mesma instância (ou para o mesmo escritor lógico) e garantir um único escritor por documento, com token de cerca conferido pelo armazenamento do log em toda gravação. Quem assume eleva primeiro o token no log e só depois lê instantâneo e operações; quem tem gravação recusada para de escrever. Porque: dois escritores autoritativos para o mesmo documento divergem. Ver [concorrência e estado](../concorrencia-e-estado/).
17. **DEVE** tratar reconexão como protocolo: o cliente envia a última sequência conhecida; o servidor responde com as operações faltantes ou, se o cliente ficou fora tempo demais ou a sequência foi compactada, com um estado completo, sobre o qual o cliente reaplica suas edições pendentes. Nos dois casos o cliente reenvia, com o mesmo identificador, as pendentes que o servidor ainda não resolveu. Porque: sem protocolo, perdem-se edições offline ou aplica-se duas vezes.
18. **DEVE** deduplicar operações por ID gerado no cliente (cliente, contador crescente), guardando com o documento o último contador resolvido de cada cliente, no log e no instantâneo. Porque: o reenvio após queda aplicaria a edição de novo, por cima da de outra pessoa; uma lista de vistos só em memória se perde na troca de escritor.
19. **DEVERIA** oferecer versões nomeadas como marcadores imutáveis sobre o log (posição de sequência ou instantâneo; com compactação, sempre instantâneo próprio), com restauração implementada como nova edição que leva o estado ao da versão. Porque: restaurar reescrevendo o histórico quebra clientes conectados e a auditoria.
20. **DEVERIA** limitar participantes ativos por documento (editores) separadamente de espectadores, com espectadores recebendo fluxo degradado (sem presença completa, atualização agrupada). Porque: o custo é por participante × taxa de atualização; leitores não precisam do mesmo fluxo.
21. **DEVERIA** definir por tipo de campo uma política de conflito explícita (último escritor vence, mesclagem de texto, união de conjunto) e documentá-la na interface quando o resultado puder surpreender. Porque: última escrita por propriedade sacrifica uma das edições silenciosamente.
22. **EVITAR** documento monolítico único para artefatos grandes; dividir em subdocumentos/páginas carregados sob demanda. Porque: memória e tempo de carga por sessão crescem com o tamanho total.
23. **EVITAR** usar a posição numérica no texto como identificador de longa vida (comentários, links, seleções). Porque: o texto muda sob concorrência; use âncoras relativas a elementos com identidade estável.
24. **EVITAR** relógios de parede do cliente para ordenar edições. Porque: relógios divergem e podem ser forjados; a ordem vem do servidor ou de relógios lógicos.
25. **EVITAR** prometer que revogar acesso apaga cópias locais em modelo sem autoridade. Porque: réplicas já entregues não podem ser recolhidas; só se corta a sincronização futura.
26. **DEVE** definir a retenção do log, dos instantâneos, dos marcadores de remoção e das versões nomeadas, e o mecanismo de eliminação definitiva: conteúdo fora do log (carga esquecível) ou cifrado por documento ou trecho, com destruição da chave. Porque: texto apagado na tela continua em log, instantâneos e versões, e log imutável não se reescreve para atender a um pedido de eliminação. Ver [propagação da exclusão](../ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Produto já centraliza edição (permissões, auditoria, política de conteúdo, cobrança) e edição offline longa é secundária | Servidor autoritativo com OT ou registrador por propriedade | Avalie CRDT com retransmissor |
| Texto rico com esquema estrito e estrutura aninhada | OT com servidor (intenção de alto nível, operações de bloco) ou CRDT com camada que preserva o esquema | Para texto simples, qualquer um serve |
| Árvore/grafo de objetos com propriedades (quadros, design) | Mapa objeto → propriedade com último valor vence no servidor, IDs de cliente, posição fracionária, pai+posição atômicos | Se houver edição de texto longo dentro do objeto, tratar o campo de texto com algoritmo próprio de texto |
| Edição offline prolongada, ponto a ponto ou criptografia ponta a ponta sem confiar no servidor | CRDT; servidor só retransmite e guarda | Servidor autoritativo e reaplicação das edições offline sobre cópia nova |
| Duas pessoas editam o mesmo valor atômico com frequência (célula, título) | Último escritor vence com indicação visual, ou bloqueio otimista de campo/seleção | Mesclagem por campo se o tipo permitir (conjunto, contador) |
| Precisa de histórico completo e visualização de autoria | Log de operações com autor e instantâneos, com o conteúdo eliminável à parte (regra 26) | Apenas instantâneos periódicos se a auditoria não exigir granularidade |
| Documento quente (muitos editores) | Único escritor por documento, agrupar difusões, reduzir presença, degradar espectadores | Sharding por subdocumento se o artefato permitir |
| Latência entre regiões alta | Mover o escritor do documento para perto da maioria dos editores; manter réplicas de leitura | CRDT com múltiplos escritores se a latência de ida e volta ao único escritor for inaceitável |
| Reconexão após lacuna curta | Reenviar operações a partir da sequência conhecida | Estado completo e reaplicação das pendentes |
| Revogação de acesso durante a sessão | Servidor fecha a escrita, notifica e encerra a conexão; presença some | Em modelo sem autoridade, rotacionar chaves/limitar sincronização futura e informar a limitação |

> Nota (posição minoritária): há autores (Sun e outros) que sustentam que OT e CRDT seguem a mesma abordagem geral de transformação em coedição, e a defesa de CRDT em local-first sustenta que a réplica local deve ser primária e o servidor, secundário. A posição dominante em produto com servidor é OT (documentos de texto) ou registrador por propriedade (design), com CRDT crescendo onde offline e ponto a ponto importam. Também há registro de produto que ofereceu colaboração por OT e a descontinuou para novos clientes: o custo de manutenção é real.

## Checklist

**Ao planejar**
- [ ] Tipo do artefato definido (texto, árvore de objetos, lista, tabela) e modelo de reconciliação escolhido com justificativa.
- [ ] Autoridade definida (servidor ou sem autoridade) e consequências para permissão, auditoria e offline anotadas.
- [ ] Esquema do documento versionado, com validação no servidor de cada operação.
- [ ] Política de conflito por tipo de campo escrita.
- [ ] Movimentação, reordenação e exclusão modeladas como operações próprias; regra de ciclo definida.
- [ ] Presença em canal separado, com taxa, expiração e remoção na saída.
- [ ] Desfazer por usuário especificado (o que acontece quando o objeto foi alterado por outro).
- [ ] Persistência: log durável, instantâneo, compactação, versões nomeadas, retenção de cada um e eliminação definitiva de conteúdo.
- [ ] Escala: limite de editores e espectadores por documento, roteamento por documento, único escritor com fencing.
- [ ] Protocolo de reconexão (sequência conhecida, lacuna, estado completo, deduplicação).
- [ ] Mudança de permissão em sessão aberta definida (rebaixar, remover, bloquear).
- [ ] Métricas: latência de ida e volta de uma edição, taxa de operações por documento, tamanho de log e instantâneo, memória por documento, tempo de carga.

**Ao revisar**
- [ ] Duas edições concorrentes na mesma propriedade, em propriedades diferentes e na mesma posição de lista têm resultado definido e testado.
- [ ] Teste de convergência: sequências aleatórias de operações concorrentes e reordenadas terminam no mesmo estado em todas as réplicas.
- [ ] Mover o mesmo elemento concorrentemente não o duplica; mover A em B e B em A não cria ciclo.
- [ ] Desfazer, copiar e refazer até o presente deixa o documento inalterado.
- [ ] Presença não aparece no log, não é persistida e some após a queda.
- [ ] Operação com tipo inválido, alvo inexistente ou sem permissão é rejeitada sem derrubar a sessão dos outros.
- [ ] Operação recusada: a tela do autor volta ao valor confirmado, com aviso, e segue recebendo as edições alheias.
- [ ] Reenvio depois da troca de escritor não reaplica edição antiga por cima da de outra pessoa.
- [ ] Eliminar um trecho o torna irrecuperável em log, instantâneos e versões nomeadas.
- [ ] Queda do nó do documento: nenhuma edição confirmada se perde; clientes reconectam e convergem.
- [ ] Rebaixar ou remover um participante tem efeito imediato na sessão aberta.
- [ ] Edições feitas offline por horas são reaplicadas sobre o estado novo sem perda silenciosa nem duplicação.
- [ ] Compactação do log não quebra reconexão nem versões nomeadas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Texto de dois autores aparece embaralhado caractere a caractere | Escolher algoritmo de texto com não intercalação ou trabalhar por blocos com identidade |
| Objeto movido por duas pessoas aparece duplicado | Operação de mover sobre o mesmo ID, com resolução de último vence |
| Objeto "pisca" entre dois valores ao arrastar | Descartar atualizações remotas conflitantes com propriedades pendentes locais |
| Desfazer reverte o trabalho de outra pessoa | Pilha por usuário com inversas ajustadas |
| Usuário removido continua editando até recarregar | Autorizar por operação e encerrar a sessão ao revogar |
| Cursores atrasam a digitação ou saturam a rede | Separar canal de presença, limitar taxa e interpolar |
| Documento abre cada vez mais lento | Instantâneos periódicos e compactação do log; subdocumentos |
| Memória do nó cresce até estourar em documentos longos | Coletar marcadores de remoção, formato binário compacto, descarregar documentos ociosos |
| Autor vê um valor que ninguém mais vê | Tratar a recusa: retirar a pendente, voltar ao valor confirmado, avisar |
| Itens trocam de lugar sozinhos em lista muito editada | Posição em cadeia de precisão arbitrária e desempate único |
| Duas instâncias aceitam escrita do mesmo documento e divergem | Roteamento por documento e fencing do escritor |
| Restaurar versão antiga some com o trabalho de quem estava conectado | Restauração como nova edição, nunca como reescrita do log |
| Edições offline sumiram ou duplicaram na reconexão | Operações com ID e deduplicação; reaplicação sobre cópia nova |
| Cliente envia operação malformada e todos veem documento corrompido | Validação de esquema no servidor |
| Comentário "desliza" para outro trecho depois de edições | Âncora relativa a elemento com identidade estável |

## Exemplo agnóstico

Servidor autoritativo por documento, mapa objeto → propriedade, posição fracionária e presença separada.

```
// Estado do documento (servidor e réplica do cliente)
Doc {
  seq: inteiro                      // última sequência aplicada
  valores: mapa<(IdObjeto, nome), valor>   // só o confirmado; inclui "existe" e
                                    // "pai_e_posicao" = (idPai, cadeia de posição)
  ultimo: mapa<idCliente, contador> // servidor: última operação resolvida de cada cliente
}
IdObjeto = (idCliente, contadorLocal)
opId     = (idCliente, contador)    // idCliente único por aba; contador só cresce

// Cliente. pendentes: lista ordenada de operações enviadas e ainda sem resposta
funcao valor(chave):                // o que a tela mostra
    retornar valor da última pendente com essa chave, ou doc.valores[chave]

funcao definir(chave, novo):
    op = { opId: novoId(), chave, valor: novo }
    pendentes.adicionar(op); enviar(op)      // a tela muda já; nada espera a rede
    retornar op.opId

funcao editar(chave, novo):
    antigo = valor(chave)                    // capturado antes de mudar
    pilhaDesfazer.push({ chave, valor: antigo, opId: definir(chave, novo) })
    pilhaRefazer.limpar()

funcao aoReceberOp(seq, op):                 // de qualquer autor; o eco da própria op é o ack
    se seq > doc.seq + 1: reconectar(); retornar          // lacuna
    pendentes.remover(op.opId)               // sem efeito se for de outro
    se seq <= doc.seq: retornar              // eco repetido
    doc.valores[op.chave] = op.valor; doc.seq = seq       // com pendente na chave, a tela não pisca

funcao aoReceberRecusa(opId, motivo):
    se opId nao esta em pendentes: retornar
    pendentes.remover(opId)                  // valor() volta sozinho ao confirmado
    tirar das pilhas de desfazer e refazer a entrada com esse opId
    avisar(motivo)

funcao reconectar():
    resp = pedir(doc.id, ultimaSeq = doc.seq)
    se resp.tipo == "delta": para cada (seq, op) em resp.ops: aoReceberOp(seq, op)
    senao: doc.valores = resp.valores; doc.seq = resp.seq
    para cada op em pendentes com contador <= resp.ultimoContador:   // resolvida antes da queda
        pendentes.remover(op.opId); avisar("edição não confirmada: confira")
    reenviar(pendentes, em ordem)            // mesmos opId; só depois, edições novas

// Servidor: único escritor do documento, uma operação por vez
funcao assumir(doc, token):
    log.elevarToken(doc.id, token)           // primeiro cerca o escritor anterior
    carregar instantâneo e aplicar as operações seguintes do log    // reconstrói valores, seq e ultimo

funcao aoReceberDoCliente(sessao, op):
    se sessao nao é a conexão vigente do cliente: ignorar; retornar  // reconectar encerra a anterior
    (cliente, n) = op.opId; exigir cliente == sessao.cliente
    se n <= doc.ultimo[cliente]: recusar(sessao, op.opId, "já resolvida"); retornar
        // se foi aceita, o eco já saiu antes por esta sessão ou veio no delta: esta recusa não tem efeito
    se nao autorizado(sessao.usuario, doc, op) ou nao valido(op, esquema) ou criaCiclo(op):
        recusar(sessao, op.opId, motivo); retornar       // permissão vigente agora
    seq = doc.seq + 1
    se !log.inserir(doc.id, seq, op, sessao.usuario, token):   // falha se seq existe ou token é menor
        deixarDeSerEscritor(); fecharSessoes(); retornar       // falha ou dúvida: quem assumir relê o log
    aplicar(op); doc.seq = seq; doc.ultimo[cliente] = n
    difundir(doc, seq, op)                   // a todos, inclusive ao autor

funcao aoReconectar(sessao, ultimaSeq):      // registra a sessão na difusão no mesmo passo
    se log tem tudo depois de ultimaSeq: responder(delta, ops, doc.ultimo[sessao.cliente])
    senao: responder(completo, doc.valores, doc.seq, doc.ultimo[sessao.cliente])

// Presença: canal separado, efêmero, sem log
a cada 50 ms, se mudou:
    enviarPresenca(doc.id, { cursor, selecao, nome, cor })   // só o último estado
servidor: guarda em memória, expira em 30 s sem heartbeat, difunde aos pares

// Desfazer por usuário: o valor antigo veio da edição; o refazer guarda o valor vigente agora
funcao desfazer(): mover(pilhaDesfazer, pilhaRefazer)
funcao refazer():  mover(pilhaRefazer, pilhaDesfazer)
funcao mover(origem, destino):
    e = origem.pop(); atual = valor(e.chave)
    destino.push({ chave: e.chave, valor: atual, opId: definir(e.chave, e.valor) })  // edição comum

// Compactação (em segundo plano)
a cada N operações ou T minutos:
    gravar(instantaneo = serializar(doc.valores, doc.seq, doc.ultimo))
    so depois de gravado: descartar log anterior a (doc.seq - janelaDeReconexao)
ao nomear versao: gravar instantâneo próprio dela       // não depende do log descartado
```

## Referências

**Livros**
- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 5 (replicação sem líder, detecção de escritas concorrentes, "acontece antes", última escrita vence, irmãos) — https://dataintensive.net/ (página oficial do livro aberta, sem o texto do capítulo; não aberto: citado por conhecimento consolidado, capítulo 5; as regras que dependem dele, sobre concorrência por "acontece antes" e perda silenciosa na última escrita vence, foram confirmadas pelos demais itens abaixo) — embasa: definição de concorrência e riscos de resolver conflito descartando uma escrita.

**Artigos/papers**
- Kleppmann et al., *Local-first software* (Ink & Switch, 2019) — https://www.inkandswitch.com/essay/local-first/ — embasa: modelo com réplica local primária, edição offline, conflito na mesma propriedade, histórico visualizável, limites (histórico não truncável, permissões, esquema).
- Kleppmann et al., *Interleaving anomalies in collaborative text editors* (PaPoC 2019), página do autor — https://martin.kleppmann.com/2019/03/25/papoc-interleaving-anomalies.html — embasa: convergência não basta; intercalação de inserções concorrentes; errata sobre a definição de não intercalação.
- Kleppmann, *Moving elements in list CRDTs* (PaPoC 2020), página do autor — https://martin.kleppmann.com/2020/04/27/papoc-list-move.html — embasa: mover como operação própria; duplicação quando dois movem o mesmo elemento ao remover e reinserir.
- Ellis e Gibbs, *Concurrency Control in Groupware Systems* (1989), conhecimento consolidado, confirmado em resumo secundário aberto — https://en.wikipedia.org/wiki/Operational_transformation — embasa: origem da OT, separação entre algoritmo de controle e funções de transformação, TP1/TP2, arquiteturas com servidor central, propriedades de desfazer em grupo. (O texto do paper de 1989 e o de Sun et al., 1998, não foram abertos; as três propriedades de convergência, causalidade e intenção seguem a literatura consolidada.)

- Sun et al., *Real Differences between OT and CRDT in Building Co-Editing Systems and Real World Applications* (2019; só o resumo foi lido) — https://arxiv.org/abs/1905.01517 — embasa: nota sobre a abordagem comum de OT e CRDT.

**Blogs**
- Figma, *How Figma's multiplayer technology works* — https://www.figma.com/blog/how-figmas-multiplayer-technology-works/ — embasa: servidor autoritativo por documento, registrador por propriedade sem timestamp, IDs com componente do cliente, pai+posição fracionária atômicos, rejeição de ciclos, descarte de atualizações conflitantes pendentes, exclusão com conteúdo no buffer de desfazer, offline por reaplicação sobre cópia nova, refazer ajustado no instante do desfazer.
- Figma, *Realtime editing of ordered sequences* — https://www.figma.com/blog/realtime-editing-of-ordered-sequences/ — embasa: posição como cadeia de precisão arbitrária em vez de ponto flutuante de 64 bits; servidor atribui posição única à segunda inserção no mesmo ponto.
- Tiny, *Real-time collaboration: OT vs CRDT* — https://tiny.cloud/blog/real-time-collaboration-ot-vs-crdt — embasa: OT com servidor evita transformação entre três participantes, CRDT e intenção em texto rico, escolha por OT em produção, descontinuação da oferta.
- Prática, *CRDT vs OT: choosing the right collaboration algorithm* (DEV Community) — https://dev.to/beefedai/crdt-vs-ot-choosing-the-right-collaboration-algorithm-50io — embasa: critérios de escolha, tombstones e coleta, instantâneos e log com retenção, presença em canal separado, abordagem híbrida (fonte de prática, não primária).

**Sites/guias de referência**
- CRDT.tech — https://crdt.tech/ — embasa: definição de CRDT, merge automático, operação sem servidor central, compromisso otimista entre disponibilidade e fusão posterior.
- Yjs docs, *Awareness* — https://docs.yjs.dev/api/about-awareness — embasa: presença como estado efêmero separado do documento, heartbeat e expiração de 30 s, remoção imediata ao anular o estado.
- Wikipedia, *Operational transformation* — https://en.wikipedia.org/wiki/Operational_transformation — embasa: transformação de posição, algoritmos de controle, servidor central, desfazer em grupo, TP1/TP2.
