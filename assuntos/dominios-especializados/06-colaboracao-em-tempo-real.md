---
assunto: dominios-especializados
topico: colaboracao-em-tempo-real
resumo: "Como projetar produtos em que várias pessoas editam o mesmo artefato ao mesmo tempo: modelo do documento, OT × CRDT, servidor autoritativo, presença, desfazer por usuário, histórico, permissões, escala por documento e offline."
quando_ler: "ao projetar edição simultânea de documento, quadro, planilha ou design, ou ao escolher entre servidor autoritativo com transformação operacional e CRDT"
relacionados: [dominios-especializados/01-fundamentos-e-criterio-de-entrada, dominios-especializados/02-sistemas-de-tempo-real, dominios-especializados/04-jogos-e-simulacao, sistemas-distribuidos-e-consistencia, apis-e-contratos, escalabilidade-e-performance, identidade-e-acesso, arquitetura-de-clientes, concorrencia-e-estado, ciclo-de-vida-dos-dados]
---
# Colaboração em tempo real

Este tópico cobre o domínio de produto. Teoria de CRDTs e local-first: [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/). Transporte genérico em tempo real (canais persistentes, reconexão de transporte, formatos de mensagem): [APIs e contratos](../apis-e-contratos/). Simulação multijogador com estado autoritativo e predição: [jogos e simulação](./04-jogos-e-simulacao.md). Critérios gerais de latência e entrada no domínio: [fundamentos](./01-fundamentos-e-criterio-de-entrada.md) e [sistemas de tempo real](./02-sistemas-de-tempo-real.md).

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
5. **DEVE** armazenar a posição de irmãos em ordem que aceite inserção entre dois vizinhos sem renumerar (posição fracionária ou identificador denso ordenado) e o vínculo ao pai junto com a posição em uma única propriedade atômica. Porque: renumerar gera conflitos em massa; pai e posição separados produzem estados intermediários inválidos.
6. **DEVE** impedir ciclos em árvores: o servidor rejeita um novo pai que seja descendente do próprio nó; clientes ocultam transitoriamente objetos em ciclo local até o resultado autoritativo. Porque: movimentos concorrentes de A para dentro de B e B para dentro de A, cada um válido isoladamente, geram ciclo.
7. **DEVE** descartar, no cliente, atualizações remotas que conflitem com propriedades que o cliente alterou e ainda não foram confirmadas, até a confirmação chegar. Porque: aplicar o valor remoto e depois o local faz o objeto "piscar" entre valores.
8. **DEVE** manter presença em canal e armazenamento separados do documento: sem persistência, sem entrar no histórico nem no desfazer, com expiração por heartbeat e remoção imediata na saída. Porque: presença é de alta frequência e sem valor durável; misturá-la infla o log e sobrecarrega o canal de dados.
9. **DEVE** limitar a taxa de presença no emissor (agrupar por quadro, p. ex. 15 a 30 Hz), enviar só o delta ou o último estado e suavizar (interpolar) no receptor. Porque: o último valor basta e o resto é desperdício de banda; sem interpolação o cursor parece travar.
10. **DEVE** implementar desfazer por usuário: a pilha guarda as operações do autor local; desfazer gera uma operação inversa nova, transformada/ajustada contra o que outros fizeram depois, e é difundida como edição comum. Porque: desfazer global desfaz o trabalho alheio; reverter estado antigo apaga edições concorrentes.
11. **DEVE** manter o conteúdo de objetos excluídos recuperável pelo desfazer do autor da exclusão (buffer no cliente ou na sessão) ou por tombstone com política de descarte. Porque: se o servidor apaga as propriedades na exclusão, "desfazer exclusão" precisa trazer o conteúdo de algum lugar.
12. **DEVE** verificar autorização no servidor a cada operação, com a permissão vigente no momento do recebimento, e aplicar mudanças de permissão a sessões abertas imediatamente (rebaixar, remover, bloquear ao revogar). Porque: a autorização feita só no handshake deixa uma sessão antiga com poder de escrita após revogação.
13. **DEVE** validar toda operação recebida contra o esquema do documento (tipos, limites, tamanho, profundidade, existência do alvo) antes de aplicar e persistir. Porque: um cliente defeituoso ou malicioso pode corromper o documento para todos.
14. **DEVE** persistir o log de operações (ou atualizações) de forma durável antes de confirmar ou de difundir, com sequência monotônica por documento. Porque: ack seguido de perda do nó perde edição que o autor já viu como salva.
15. **DEVE** produzir instantâneos periódicos e compactar o log em segundo plano, preservando o que for necessário para reconexão e para versões nomeadas. Porque: reabrir um documento reaplicando milhões de operações é lento e o armazenamento cresce sem limite.
16. **DEVE** rotear todas as sessões de um mesmo documento para a mesma instância (ou para o mesmo escritor lógico) e garantir um único escritor por documento, com fencing em caso de troca. Porque: dois escritores autoritativos para o mesmo documento divergem.
17. **DEVE** tratar reconexão como protocolo: o cliente envia a última sequência conhecida; o servidor responde com as operações faltantes ou, se o cliente ficou fora tempo demais ou a sequência foi compactada, com um estado completo, sobre o qual o cliente reaplica suas edições pendentes. Porque: sem protocolo, perdem-se edições offline ou aplica-se duas vezes.
18. **DEVERIA** deduplicar operações por ID de operação gerado no cliente. Porque: reenvio após queda de conexão sem ack duplicaria edições.
19. **DEVERIA** oferecer versões nomeadas como marcadores imutáveis sobre o log (posição de sequência ou instantâneo), com restauração implementada como nova edição que leva o estado ao da versão. Porque: restaurar reescrevendo o histórico quebra clientes conectados e a auditoria.
20. **DEVERIA** limitar participantes ativos por documento (editores) separadamente de espectadores, com espectadores recebendo fluxo degradado (sem presença completa, atualização agrupada). Porque: o custo é por participante × taxa de atualização; leitores não precisam do mesmo fluxo.
21. **DEVERIA** definir por tipo de campo uma política de conflito explícita (último escritor vence, mesclagem de texto, união de conjunto) e documentá-la na interface quando o resultado puder surpreender. Porque: última escrita por propriedade sacrifica uma das edições silenciosamente.
22. **EVITAR** documento monolítico único para artefatos grandes; dividir em subdocumentos/páginas carregados sob demanda. Porque: memória e tempo de carga por sessão crescem com o tamanho total.
23. **EVITAR** usar a posição numérica no texto como identificador de longa vida (comentários, links, seleções). Porque: o texto muda sob concorrência; use âncoras relativas a elementos com identidade estável.
24. **EVITAR** relógios de parede do cliente para ordenar edições. Porque: relógios divergem e podem ser forjados; a ordem vem do servidor ou de relógios lógicos.
25. **EVITAR** prometer que revogar acesso apaga cópias locais em modelo sem autoridade. Porque: réplicas já entregues não podem ser recolhidas; só se corta a sincronização futura.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Produto já centraliza edição (permissões, auditoria, política de conteúdo, cobrança) e edição offline longa é secundária | Servidor autoritativo com OT ou registrador por propriedade | Avalie CRDT com retransmissor |
| Texto rico com esquema estrito e estrutura aninhada | OT com servidor (intenção de alto nível, operações de bloco) ou CRDT com camada que preserva o esquema | Para texto simples, qualquer um serve |
| Árvore/grafo de objetos com propriedades (quadros, design) | Mapa objeto → propriedade com último valor vence no servidor, IDs de cliente, posição fracionária, pai+posição atômicos | Se houver edição de texto longo dentro do objeto, tratar o campo de texto com algoritmo próprio de texto |
| Edição offline prolongada, ponto a ponto ou criptografia ponta a ponta sem confiar no servidor | CRDT; servidor só retransmite e guarda | Servidor autoritativo e reaplicação das edições offline sobre cópia nova |
| Duas pessoas editam o mesmo valor atômico com frequência (célula, título) | Último escritor vence com indicação visual, ou bloqueio otimista de campo/seleção | Mesclagem por campo se o tipo permitir (conjunto, contador) |
| Precisa de histórico completo e visualização de autoria | Log de operações com autor e instantâneos | Apenas instantâneos periódicos se a auditoria não exigir granularidade |
| Documento quente (muitos editores) | Único escritor por documento, agrupar difusões, reduzir presença, degradar espectadores | Sharding por subdocumento se o artefato permitir |
| Latência entre regiões alta | Mover o escritor do documento para perto da maioria dos editores; manter réplicas de leitura | CRDT com múltiplos escritores se a latência de ida e volta ao único escritor for inaceitável |
| Reconexão após lacuna curta | Reenviar operações a partir da sequência conhecida | Estado completo e reaplicação das pendentes |
| Revogação de acesso durante a sessão | Servidor fecha a escrita, notifica e encerra a conexão; presença some | Em modelo sem autoridade, rotacionar chaves/limitar sincronização futura e informar a limitação |

> Nota (posição minoritária): a tese de pesquisa mais citada contra a dicotomia diz que OT e CRDT são realizações do mesmo princípio de transformação e que CRDTs não são "naturalmente comutativos" para co-editores, e a defesa de CRDT em local-first sustenta que a réplica local deve ser primária e o servidor, secundário. A posição dominante em produto com servidor é OT (documentos de texto) ou registrador por propriedade (design), com CRDT crescendo onde offline e ponto a ponto importam. Também há registro de produto que ofereceu colaboração por OT e a descontinuou para novos clientes: o custo de manutenção é real.

## Checklist

**Ao planejar**
- [ ] Tipo do artefato definido (texto, árvore de objetos, lista, tabela) e modelo de reconciliação escolhido com justificativa.
- [ ] Autoridade definida (servidor ou sem autoridade) e consequências para permissão, auditoria e offline anotadas.
- [ ] Esquema do documento versionado, com validação no servidor de cada operação.
- [ ] Política de conflito por tipo de campo escrita.
- [ ] Movimentação, reordenação e exclusão modeladas como operações próprias; regra de ciclo definida.
- [ ] Presença em canal separado, com taxa, expiração e remoção na saída.
- [ ] Desfazer por usuário especificado (o que acontece quando o objeto foi alterado por outro).
- [ ] Persistência: log durável, instantâneo, compactação, retenção, versões nomeadas.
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
  objetos: mapa<IdObjeto, Objeto>
}
Objeto {
  props: mapa<nome, valor>          // inclui "pai_e_posicao" = (idPai, posicaoFracionaria)
  existe: booleano
}
IdObjeto = (idCliente, contadorLocal)

// Cliente: edição local
funcao editar(idObjeto, nome, valor):
    opId = novoId(idCliente)
    op = { opId, tipo: "set", idObjeto, nome, valor }
    aplicarLocal(op)                // imediato
    pendentes[(idObjeto, nome)] = opId
    enviar(op)

// Cliente: atualização remota
funcao aoReceber(msg):
    se msg.tipo == "ack":
        remover pendentes onde opId == msg.opId
        doc.seq = msg.seq
    senao:                          // op de outro participante, já ordenada
        se pendentes contém (msg.idObjeto, msg.nome):
            ignorar                 // evita piscar; o ack do servidor traz o valor final
        senao:
            aplicarLocal(msg); doc.seq = msg.seq

// Servidor: único escritor do documento
funcao aoReceberOp(sessao, op):
    se op.opId em vistos: reenviar ack; retornar     // deduplicação
    se nao autorizado(sessao.usuario, doc, op): rejeitar; retornar   // permissão vigente
    se nao valido(op, esquema): rejeitar; retornar
    se op muda pai e criaria ciclo: rejeitar; retornar
    seq = doc.seq + 1
    gravarLogDuravel(doc.id, seq, op, sessao.usuario)  // antes do ack e da difusão
    aplicar(op); doc.seq = seq; vistos.adicionar(op.opId)
    responder(sessao, ack(op.opId, seq))
    difundir(doc, op com seq, exceto sessao)

// Reconexão
funcao reconectar():
    resp = pedir(doc.id, ultimaSeq = doc.seq)
    se resp.tipo == "delta": aplicar(resp.ops)
    senao: doc = resp.estadoCompleto; reaplicar(pendentes) por cima

// Presença: canal separado, efêmero, sem log
a cada 50 ms, se mudou:
    enviarPresenca(doc.id, { cursor, selecao, nome, cor })   // só o último estado
servidor: guarda em memória, expira em 30 s sem heartbeat, difunde aos pares

// Desfazer por usuário
funcao desfazer():
    op = pilhaDoUsuario.pop()
    inversa = inverter(op, estadoAtualDoAlvo)   // usa o valor atual, não o antigo
    editar(inversa)                              // é uma edição comum, difundida a todos
    pilhaRefazer.push(op)

// Compactação (em segundo plano)
a cada N operações ou T minutos:
    instantaneo = serializar(doc, seq)
    gravar(instantaneo)
    descartar log anterior a (seq - janelaDeReconexao), exceto marcos de versões nomeadas
```

## Referências

**Livros**
- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 5 (replicação sem líder, detecção de escritas concorrentes, "acontece antes", última escrita vence, irmãos) — https://dataintensive.net/ (página oficial do livro aberta, sem o texto do capítulo; não aberto: citado por conhecimento consolidado, capítulo 5; as regras que dependem dele, sobre concorrência por "acontece antes" e perda silenciosa na última escrita vence, foram confirmadas pelos demais itens abaixo) — embasa: definição de concorrência e riscos de resolver conflito descartando uma escrita.

**Artigos/papers**
- Kleppmann et al., *Local-first software* (Ink & Switch, 2019) — https://www.inkandswitch.com/essay/local-first/ — embasa: modelo com réplica local primária, edição offline, conflito na mesma propriedade, histórico visualizável, limites (histórico não truncável, permissões, esquema).
- Kleppmann et al., *Interleaving anomalies in collaborative text editors* (PaPoC 2019), página do autor — https://martin.kleppmann.com/2019/03/25/papoc-interleaving-anomalies.html — embasa: convergência não basta; intercalação de inserções concorrentes; errata sobre a definição de não intercalação.
- Kleppmann, *Moving elements in list CRDTs* (PaPoC 2020), página do autor — https://martin.kleppmann.com/2020/04/27/papoc-list-move.html — embasa: mover como operação própria; duplicação quando dois movem o mesmo elemento ao remover e reinserir.
- Ellis e Gibbs, *Concurrency Control in Groupware Systems* (1989), conhecimento consolidado, confirmado em resumo secundário aberto — https://en.wikipedia.org/wiki/Operational_transformation — embasa: origem da OT, separação entre algoritmo de controle e funções de transformação, TP1/TP2, arquiteturas com servidor central, propriedades de desfazer em grupo. (O texto do paper de 1989 e o de Sun et al., 1998, não foram abertos; as três propriedades de convergência, causalidade e intenção seguem a literatura consolidada.)

**Blogs**
- Figma, *How Figma's multiplayer technology works* — https://www.figma.com/blog/how-figmas-multiplayer-technology-works/ — embasa: servidor autoritativo por documento, registrador por propriedade sem timestamp, IDs com componente do cliente, pai+posição fracionária atômicos, rejeição de ciclos, descarte de atualizações conflitantes pendentes, exclusão com conteúdo no buffer de desfazer, offline por reaplicação sobre cópia nova.
- Tiny, *Real-time collaboration: OT vs CRDT* — https://tiny.cloud/blog/real-time-collaboration-ot-vs-crdt — embasa: OT com servidor evita transformação entre três participantes, CRDT e intenção em texto rico, escolha por OT em produção, descontinuação da oferta.
- Prática, *CRDT vs OT: choosing the right collaboration algorithm* (DEV Community) — https://dev.to/beefedai/crdt-vs-ot-choosing-the-right-collaboration-algorithm-50io — embasa: critérios de escolha, tombstones e coleta, instantâneos e log com retenção, presença em canal separado, abordagem híbrida (fonte de prática, não primária).

**Sites/guias de referência**
- CRDT.tech — https://crdt.tech/ — embasa: definição de CRDT, merge automático, operação sem servidor central, compromisso otimista entre disponibilidade e fusão posterior.
- Yjs docs, *Awareness* — https://docs.yjs.dev/api/about-awareness — embasa: presença como estado efêmero separado do documento, heartbeat e expiração de 30 s, remoção imediata ao anular o estado.
- Wikipedia, *Operational transformation* — https://en.wikipedia.org/wiki/Operational_transformation — embasa: transformação de posição, algoritmos de controle, servidor central, desfazer em grupo, TP1/TP2.
