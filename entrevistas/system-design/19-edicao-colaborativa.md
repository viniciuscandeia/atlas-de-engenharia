---
categoria: system-design
slug: edicao-colaborativa
titulo: "Projete um editor de documentos colaborativo em tempo real (Google Docs)"
dificuldade: staff
frequencia: alta
atlas: [sistemas-distribuidos-e-consistencia/19-crdts, sistemas-distribuidos-e-consistencia/20-sincronizacao-offline-e-local-first, sistemas-distribuidos-e-consistencia/03-relogios-logicos-e-causalidade, sistemas-distribuidos-e-consistencia/04-ordenacao-de-eventos-e-difusao, apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente, concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens, concorrencia-e-estado/13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao, arquitetura-e-estilos/16-event-sourcing/02-concorrencia-snapshots-e-fluxos-longos]
---

# Projete um editor de documentos colaborativo em tempo real (Google Docs)

## Pergunta

Projete um editor de texto no navegador em que várias pessoas editam o mesmo documento ao mesmo tempo, veem as alterações umas das outras em frações de segundo, enxergam cursores e presença, e nunca perdem uma edição nem acabam com cópias diferentes do texto. É uma pergunta de nível *staff* porque o núcleo não é infraestrutura: é **como duas edições concorrentes convergem para o mesmo resultado**, e como escalar isso para milhões de conexões sem abrir mão da durabilidade.

## Esclarecimentos

**Requisitos funcionais**
- Criar, abrir e compartilhar documentos de texto rico (formatação simples; sem tabelas complexas nem macros).
- Edição simultânea por vários usuários, com a mudança de cada um visível aos demais quase em tempo real.
- Cursor e seleção dos colegas, lista de quem está no documento.
- Histórico de versões (restaurar uma versão anterior) e desfazer/refazer.
- Edição com conexão instável: reconectar sem perder o que foi digitado.

**Requisitos não funcionais**
- Latência de propagação de uma edição: p99 abaixo de 200 ms dentro da região.
- O texto local do autor responde na hora (sem esperar o servidor).
- **Convergência**: depois que as edições cessam, todos os clientes têm o mesmo texto.
- **Durabilidade**: uma edição confirmada não se perde, mesmo se o servidor cair.
- Abrir documento em menos de 500 ms (percentil 95).
- Até 100 editores ativos por documento, com leitores adicionais em modo leitura.

**Fora de escopo**: estrutura rica de documento (tabelas, imagens flutuantes), comentários e sugestões (cito como extensão), busca, aplicativos nativos.

## Estimativas

Premissas: pico de 10 milhões de sessões de edição simultâneas; 1,5 editor por documento em média; 10% das sessões digitando num dado instante; o cliente agrupa as teclas e envia ~3 operações/s por sessão digitando; operação de ~100 B; 1 bilhão de documentos de 50 KB em média.

- **Documentos com sessão ativa**: 10 M / 1,5 ≈ **6,7 milhões** de documentos "quentes".
- **Operações de entrada**: 10 M × 10% × 3 = **3 milhões de ops/s** no pico. Banda: 3 M × 100 B = **300 MB/s**.
- **Fan-out**: cada documento tem em média 0,5 colega além do autor, então ~1,5 M msgs/s de saída (150 MB/s), mais um *ack* por operação (3 M/s, mensagens minúsculas). Presença e cursores são efêmeros e podem ser amostrados (no máximo 1 atualização a cada 100 ms por usuário).
- **Conexões WebSocket**: 10 M / 50.000 por nó ≈ **200 nós de gateway** (50 mil conexões ociosas por nó é uma premissa realista para memória e descritores de arquivo; a medir).
- **Estado em memória**: cada documento ativo ocupa ~100 KB (texto 50 KB, janela recente de operações e metadados). 6,7 M × 100 KB = **670 GB**. Com 32 GB utilizáveis por nó, ~21 nós de sessão; com folga e rebalanceamento, **~30 nós**.
- **Log de operações**: média diária de ~10% do pico = 300 mil ops/s × 86.400 s ≈ 26 bilhões de ops/dia × 100 B = **2,6 TB/dia**; 30 dias de retenção ≈ 78 TB (antes de replicação). Daí o uso de *snapshots* para compactar.
- **Snapshots**: 1 bilhão × 50 KB = **50 TB** em armazenamento de objetos (×3 com replicação: 150 TB).
- **Abertura de documento**: snapshot (~50 KB) + até 500 operações recentes (500 × 100 B = 50 KB) ≈ **100 KB**, uma leitura em armazenamento de objetos e uma no log: cabe em 500 ms.

## API

Canal principal: **WebSocket** (uma conexão por documento aberto), mensagens JSON ou binárias.

```
cliente → servidor
{ "t": "abrir",  "doc": "d_81", "cliente_id": "c_7f", "ultima_rev": 4120 }   # ultima_rev só ao reconectar
{ "t": "op",     "doc": "d_81", "cliente_id": "c_7f", "seq": 55,
                 "base_rev": 4120, "op": [ {"retain":10}, {"insert":"olá"}, {"delete":2} ] }
{ "t": "cursor", "doc": "d_81", "pos": 12, "sel": 0 }

servidor → cliente
{ "t": "estado",   "rev": 4120, "snapshot": "<ref ou conteúdo>", "ops": [ ... ] }
{ "t": "ack",      "seq": 55, "rev": 4121 }
{ "t": "op",       "rev": 4122, "autor": "u_3", "op": [ ... ] }       # já transformada
{ "t": "presenca", "usuarios": [ {"u":"u_3","cursor":18,"cor":"#e91e63"} ] }
{ "t": "erro",     "codigo": "sem_permissao" }
```

```http
POST /v1/docs                         → 201 { "doc_id": "d_81" }
GET  /v1/docs/{id}                    → metadados e permissão do usuário
GET  /v1/docs/{id}/versoes            → versões nomeadas e pontos de restauração
POST /v1/docs/{id}/restaurar {rev}    → cria nova revisão com o conteúdo antigo
PUT  /v1/docs/{id}/permissoes         → compartilhamento
```

A operação é uma lista de componentes (`retain n`, `insert texto`, `delete n`) que descreve a edição de ponta a ponta do documento, à moda das operações do Google Wave. `seq` é um contador do cliente: o par `(cliente_id, seq)` identifica a operação e permite **deduplicar reenvios**. `base_rev` diz sobre qual revisão do servidor o cliente construiu a edição.

## Modelo de dados

```
docs            (doc_id PK, titulo, dono_id, regiao_dona, head_rev, snapshot_rev, criado_em)
doc_ops         (doc_id, rev, op_id, autor_id, ts, op BLOB,
                 PK (doc_id, rev), UNIQUE (doc_id, op_id))        -- log append-only
doc_snapshots   (doc_id, rev, uri_objeto, bytes)                  -- conteúdo no armazenamento de objetos
versoes         (doc_id, rev, nome, autor_id, criado_em)
doc_acl         (doc_id, principal, papel {leitor|comentador|editor|dono})
presenca        (efêmera, em memória no dono da sessão; sem persistência)
```

`PK (doc_id, rev)` é o coração do desenho: cada documento tem uma **sequência total e contígua** de revisões. Quem grava a revisão `n+1` só consegue se ninguém gravou antes, e é isso que impede dois "donos" de divergirem (explico no Aprofundamento 3).

## Solução recomendada

**Decisão**: **um servidor autoritativo por documento** (o "dono da sessão", escritor único) que dá **ordem total** às operações, combinado com **Operational Transformation (OT) cliente-servidor** de uma operação em voo por vez, no estilo Jupiter/Wave. O dono transforma cada operação recebida contra as que já foram aceitas, grava no log antes de confirmar e retransmite aos demais; os clientes aplicam a edição local imediatamente e transformam o que chega contra o que ainda está pendente. Gateways WebSocket sem estado ficam na frente; documentos são distribuídos entre donos por *hashing* consistente com *lease*; *snapshots* periódicos compactam o log.

```mermaid
flowchart LR
    C1[Cliente A<br/>cópia local + pendentes] <-->|WebSocket| GW[Gateways WebSocket<br/>sem estado, ~200 nós]
    C2[Cliente B] <-->|WebSocket| GW
    GW -->|roteia por doc_id<br/>hashing consistente| SES[Dono da sessão do documento<br/>escritor único, em memória<br/>transforma, ordena, difunde]
    SES -->|append condicional<br/>rev = head + 1| LOG[(Log de operações<br/>PK doc_id, rev)]
    SES -->|snapshot a cada ~500 ops| OBJ[(Armazenamento de objetos<br/>snapshots)]
    SES <--> PRES[Presença e cursores<br/>efêmeros, em memória]
    COORD[(Coordenador<br/>lease: doc_id → dono)] -.-> GW
    COORD -.-> SES
    API[API REST<br/>docs, permissões, versões] --> META[(Banco de metadados<br/>docs, ACL, versões)]
    SES -->|checa ACL| META
```

**Fluxo de uma edição**
1. O usuário digita; o cliente aplica a edição **na hora** no texto local. Se não há operação em voo, envia a operação com `base_rev` e passa a "aguardar *ack*"; se já há uma em voo, **compõe** a nova num *buffer* (assim há sempre no máximo uma em voo).
2. O gateway entrega ao dono da sessão. O dono confere o `op_id` (se já viu, devolve o *ack* anterior), checa a permissão, **transforma** a operação contra as aceitas depois de `base_rev` e a grava no log como revisão `head + 1`.
3. Depois que o log confirma (gravação replicada, em lote), o dono envia *ack* ao autor e a operação transformada aos demais clientes. **Nada é divulgado antes de ser durável.**
4. Cada cliente que recebe a operação a transforma contra a sua operação em voo e contra o *buffer* e só então a aplica no texto. Quando chega o *ack*, o cliente envia o *buffer* (se houver) como a próxima operação em voo.

**Exemplo concreto de transformação.** Texto `abc`. A insere `x` na posição 0; B, ao mesmo tempo, apaga o `c` (posição 2). Aplicando a exclusão de B sem transformar sobre `xabc`, apagaria o `b`. O servidor transforma a exclusão em "apagar o caractere da posição 3", e o resultado é `xab` em todos os lugares.

**Esqueleto do cliente e do servidor (TypeScript)**

```ts
type Op = Array<{ retain: number } | { insert: string } | { delete: number }>;
type Estado =
  | { tipo: "sincronizado" }
  | { tipo: "aguardandoAck"; emVoo: Op; buffer: Op | null };

class ClienteDoc {
  private estado: Estado = { tipo: "sincronizado" };
  constructor(private texto: string, private rev: number, private envia: (op: Op, baseRev: number) => void) {}

  editarLocal(op: Op): void {
    this.texto = aplicar(this.texto, op);                           // resposta imediata ao usuário
    if (this.estado.tipo === "sincronizado") {
      this.estado = { tipo: "aguardandoAck", emVoo: op, buffer: null };
      this.envia(op, this.rev);
    } else {
      this.estado.buffer = this.estado.buffer ? compor(this.estado.buffer, op) : op;
    }
  }

  receberRemota(remota: Op): void {                                 // operação já ordenada pelo servidor
    if (this.estado.tipo === "aguardandoAck") {
      const [emVoo2, r1] = transformar(this.estado.emVoo, remota);  // o remoto vence empates de posição
      let r2 = r1, buffer2 = this.estado.buffer;
      if (buffer2) [buffer2, r2] = transformar(buffer2, r1);
      this.estado = { tipo: "aguardandoAck", emVoo: emVoo2, buffer: buffer2 };
      remota = r2;
    }
    this.texto = aplicar(this.texto, remota);
    this.rev++;
  }

  receberAck(): void {
    if (this.estado.tipo !== "aguardandoAck") return;
    this.rev++;
    const { buffer } = this.estado;
    this.estado = buffer ? { tipo: "aguardandoAck", emVoo: buffer, buffer: null } : { tipo: "sincronizado" };
    if (buffer) this.envia(buffer, this.rev);
  }
}

class SessaoDoc {                                                   // dono do documento: escritor único
  constructor(private log: LogOps, private janela: Op[] /* ops desde o último snapshot */, private head: number) {}

  async receber(opId: string, baseRev: number, op: Op, autor: string): Promise<{ rev: number; opFinal: Op }> {
    const ja = await this.log.buscarPorOpId(opId);                  // reenvio após reconexão
    if (ja) return { rev: ja.rev, opFinal: ja.op };
    let atual = op;
    for (let r = baseRev + 1; r <= this.head; r++) atual = transformar(atual, this.janela[r - this.base()])[0];
    await this.log.anexar({ rev: this.head + 1, opId, autor, op: atual }); // falha se outro dono gravou essa rev
    this.head++;
    this.janela.push(atual);
    return { rev: this.head, opFinal: atual };
  }
  private base(): number { return this.head - this.janela.length + 1; }
}

// transformar(a, b) devolve [a', b'] tais que aplicar(aplicar(t, a), b') == aplicar(aplicar(t, b), a').
// Em empate de posição de duas inserções, a operação do servidor (remota) vem primeiro.
// Insert×Delete e Delete×Delete (com sobreposição) cortam ou dividem os componentes; omitidos aqui.
declare function transformar(a: Op, b: Op): [Op, Op];
declare function compor(a: Op, b: Op): Op;
declare function aplicar(texto: string, op: Op): string;
interface LogOps { buscarPorOpId(id: string): Promise<{ rev: number; op: Op } | null>; anexar(r: { rev: number; opId: string; autor: string; op: Op }): Promise<void>; }
```

## Aprofundamentos

**1. Por que convergem: servidor ordena, cliente transforma uma operação por vez.** O servidor impõe uma **ordem total** (a revisão), então só existe uma história "verdadeira". O cliente com uma única operação em voo (*stop-and-wait*) só precisa transformá-la contra uma sequência linear vinda do servidor, em vez de contra operações concorrentes chegando de vários pares em ordens diferentes. É o que torna a correção demonstrável: o requisito central é que, para duas operações concorrentes `a` e `b`, aplicar `a` e depois `b'` dê o mesmo resultado que `b` e depois `a'` (a chamada propriedade TP1/CP1 da literatura). A prova das funções de transformação é a parte frágil de OT: o número de casos cresce rápido até para inserir e apagar caracteres. Por isso, teste de propriedade (gerar operações aleatórias concorrentes, aplicar em ordens diferentes e comparar) é parte do critério de pronto. O contrato de empates (quem vem primeiro numa inserção na mesma posição) tem de ser idêntico no cliente e no servidor, senão os textos divergem em silêncio.

**2. Escalar para milhões de conexões e documentos.** Duas camadas separadas, com escalas diferentes. Os **gateways** só seguram o WebSocket e roteiam por `doc_id`: sem estado, trocáveis, ~200 nós. Os **donos de sessão** guardam o documento quente em memória: o `doc_id` é mapeado a um dono por *hashing* consistente e confirmado por um *lease* no coordenador, de modo que todo o tráfego de um documento chega a um único processo. Cada documento exige pouco: 100 editores × 5 ops/s = 500 ops/s por documento, fácil para um nó. Documento muito popular (um webinar com 10 mil pessoas): limita-se o número de editores ativos e os leitores recebem as operações por uma camada de difusão (publicação/assinatura), sem passar pelo dono. Presença é amostrada e nunca vai ao log.

**3. Um dono só, mesmo com falhas (a cerca).** Se o dono cai, outro assume o documento: carrega o último *snapshot*, reaplica as operações posteriores do log e continua. O perigo é o dono antigo, só lento (pausa de GC, partição), continuar acreditando que é dono e gravar. Um *lease* sozinho não basta (o dono pausado acorda depois do vencimento). A defesa é fazer o armazenamento verificar: a gravação é `INSERT` da revisão `head + 1` com chave primária `(doc_id, rev)`; se o novo dono já gravou essa revisão, o `INSERT` do dono antigo falha e ele para. A revisão faz o papel do *fencing token*. Para o cliente, o efeito é um reenvio: ao reconectar com a operação em voo, ele a reenvia com o mesmo `op_id`, e o servidor devolve o *ack* da revisão já gravada em vez de aplicar duas vezes.

**4. *Snapshots*, histórico, offline, desfazer e presença.**
- *Snapshots*: a cada ~500 operações ou 1 minuto de inatividade, o dono grava o texto completo no armazenamento de objetos e avança `snapshot_rev`. Abrir um documento é `snapshot + operações posteriores`; o log antigo pode ser compactado e arquivado. Versões nomeadas e "restaurar" são revisões novas com conteúdo antigo (a história nunca é reescrita).
- *Offline curto* (segundos a minutos): o cliente continua editando contra o texto local, acumula no *buffer* e, ao reconectar, envia com `base_rev` antigo; o dono transforma contra as revisões perdidas. Offline longo (horas, dias) custa transformar contra milhares de operações e merece outro desenho (ver Trade-offs).
- *Desfazer*: é local de cada usuário: a operação inversa da última edição dele, transformada contra tudo o que veio depois, para não desfazer a edição dos colegas.
- *Cursores*: a posição de cada colega é transformada pelas mesmas operações, para não "pular" quando alguém insere antes.
- *Permissões*: o dono confere a ACL a cada operação e recebe evento de revogação para desconectar quem perdeu o acesso.

## Trade-offs e gargalos

- **OT vs CRDT.** Um CRDT (por exemplo, a biblioteca Yjs) faz as operações serem comutativas e idempotentes, de modo que podem chegar em qualquer ordem e por qualquer caminho, sem servidor central para resolver conflitos; é a escolha natural para edição *peer-to-peer*, offline por longos períodos e multirregião ativo-ativo. O custo: metadados por elemento e *tombstones* que só podem ser descartados quando todas as réplicas já viram a atualização (estabilidade causal), formato de rede maior e menos controle de ordem de aplicação. Escolhi OT cliente-servidor porque o requisito dominante é edição **online** com servidor sempre disponível, metadados mínimos, ordem total que serve de graça para histórico, auditoria e permissões; o preço é a complexidade das funções de transformação e a dependência do dono da sessão. Se o produto exigisse offline de dias ou sincronização sem servidor, eu trocaria por CRDT.
- **Last-writer-wins por propriedade** (a solução do Figma para objetos de design). Simples e sem OT, mas, segundo a própria descrição do Figma, edições simultâneas no mesmo valor de texto **não se combinam**: um dos valores vence. Serve para atributos, não para o corpo de um texto, onde duas pessoas digitando no mesmo parágrafo não podem perder nenhuma edição.
- **Escritor único por documento.** Dá ordem total sem consenso entre múltiplos escritores, mas cria um ponto de falha por documento (mitigado por *failover* com cerca) e um teto de vazão por documento (500 ops/s é pequeno; acima de milhares seria preciso dividir). Troca consciente: simplicidade de ordem vs disponibilidade, e disponibilidade é recuperada em segundos.
- **Latência vs durabilidade.** Confirmar só depois de gravar o log replicado adiciona ~10 ms ao *ack*, mas garante que nenhuma edição vista por alguém seja perdida num *failover*. A edição local do autor não espera nada disso.
- **Multirregião.** O documento "mora" numa região (a do dono); colaboradores distantes pagam o RTT até ela, mas o texto local continua instantâneo. Replicação ativa-ativa exigiria CRDT ou consenso entre regiões.
- **Texto rico.** Cada tipo de componente (formatação, listas, tabelas) multiplica os casos de transformação; manter o conjunto de operações pequeno é decisão de produto.
- **Gargalos reais**: conexões e memória nos gateways, a recuperação de um dono (carregar snapshot e reaplicar), documentos virais e a taxa de gravação do log sob pico.

## Erros comuns

- Resolver conflito com *last-write-wins* no documento inteiro, ou bloquear o documento ou o parágrafo para um editor por vez: perde edições ou destrói a colaboração.
- Aplicar a operação remota sem transformá-la contra as pendentes locais: os textos divergem.
- Ordenar edições por relógio de parede dos clientes: relógios divergem. A ordem vem de um número de revisão atribuído pelo servidor.
- Difundir a operação antes de ela estar durável: num *failover*, alguém viu uma edição que deixa de existir.
- Esquecer a reconexão com operação em voo: sem `op_id` e deduplicação, a edição é aplicada duas vezes.
- Guardar só o estado final e não o log (ou o contrário, sem *snapshots*): sem histórico não há restauração, sem *snapshot* abrir documento fica cada vez mais lento.
- Tratar presença como dado durável.
- Pôr tudo num serviço único com estado, sem separar gateway sem estado de dono de sessão.
- Dois donos para o mesmo documento por falta de cerca no armazenamento.

## Follow-ups do entrevistador

- **Duas pessoas digitam na mesma posição ao mesmo tempo. Quem vem primeiro?** → A que chegar primeiro ao dono recebe a revisão menor; a outra é transformada e fica depois. O empate de posição é resolvido por regra fixa (servidor primeiro) igual no cliente e no servidor.
- **Como você testaria a convergência?** → Teste de propriedade e *fuzzing*: gerar sequências aleatórias de operações concorrentes entre N clientes simulados, embaralhar a entrega respeitando a ordem do servidor e verificar que todos terminam com o mesmo texto.
- **E se o usuário ficar offline por 3 horas?** → Com OT, o *buffer* cresce e a transformação contra as revisões perdidas custa caro; o limite prático é pedir recarga com mesclagem assistida acima de um limiar. Para offline de verdade, um CRDT de texto no cliente que sincroniza por atualizações incrementais é melhor.
- **Como lidar com um documento com 10.000 pessoas lendo?** → Os leitores não passam pelo dono: recebem o fluxo de operações por uma camada de difusão e se atualizam por revisão; editores ficam limitados.
- **Como migrar um documento de região ou de dono?** → Drena a sessão (para de aceitar), grava *snapshot* e `head_rev`, o novo dono assume com *lease* e carrega o *snapshot*; a chave `(doc_id, rev)` impede dupla gravação durante a troca.
- **Como seria a permissão em tempo real?** → O dono checa a ACL por operação; uma revogação publica um evento que fecha a conexão do usuário e invalida o token no gateway.
- **Como implementar comentários ancorados em trechos?** → Âncora como posição transformada pelas mesmas operações (como um cursor), guardada com o comentário; o texto ancorado removido deixa o comentário "órfão" em vez de apagá-lo.

## Ligações com o Atlas

- [CRDTs](../../assuntos/sistemas-distribuidos-e-consistencia/19-crdts.md): a alternativa a OT, comutatividade e *tombstones*.
- [Sincronização offline e local-first](../../assuntos/sistemas-distribuidos-e-consistencia/20-sincronizacao-offline-e-local-first.md): edição desconectada e reconciliação ao reconectar.
- [Relógios lógicos e causalidade](../../assuntos/sistemas-distribuidos-e-consistencia/03-relogios-logicos-e-causalidade.md): por que ordenar por relógio de parede falha e como a revisão resolve.
- [Ordenação de eventos e difusão](../../assuntos/sistemas-distribuidos-e-consistencia/04-ordenacao-de-eventos-e-difusao.md): ordem total atribuída por um sequenciador e entrega aos demais.
- [Comunicação em tempo real com o cliente](../../assuntos/apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente.md): WebSocket, reconexão e mensagens idempotentes.
- [Locks distribuídos, leases e fencing tokens](../../assuntos/concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens.md): o dono antigo e a gravação condicional como cerca.
- [Execução exclusiva e eleição de líder na aplicação](../../assuntos/concorrencia-e-estado/13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao.md): um único dono por documento.
- [Concorrência, snapshots e fluxos longos (event sourcing)](../../assuntos/arquitetura-e-estilos/16-event-sourcing/02-concorrencia-snapshots-e-fluxos-longos.md): log de operações com *snapshots* e reidratação.

## Referências

**Blogs**
- Figma Engineering, "How Figma's multiplayer technology works" — https://www.figma.com/blog/how-figmas-multiplayer-technology-works/ — embasa: servidor central por documento como autoridade, por que não usar OT para o caso deles, last-writer-wins por propriedade com ordem do servidor, IDs com identificador de cliente, reconexão baixando cópia nova e reaplicando edições offline, regras de desfazer.
- Martin Kleppmann, "How to do distributed locking" — https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html — embasa: lease com TTL não basta (pausas e atrasos), *fencing token* verificado pelo armazenamento, usado aqui como justificativa da gravação condicional `(doc_id, rev)`.

**Sites/guias de referência**
- Wikipedia, "Operational transformation" — https://en.wikipedia.org/wiki/Operational_transformation — embasa: definição de OT, exemplo de inserção e exclusão concorrentes (`abc` → `xab`), propriedades TP1/TP2, arquitetura cliente-servidor do Jupiter e do Google Wave, dificuldade de provar a correção.
- Wikipedia, "Conflict-free replicated data type" — https://en.wikipedia.org/wiki/Conflict-free_replicated_data_type — embasa: CRDT baseado em operações vs em estado, comutatividade, CRDTs de sequência para texto, *tombstones* e coleta de lixo por estabilidade causal.
- Yjs, documentação — https://docs.yjs.dev/ — embasa: CRDT de alto desempenho para edição colaborativa, atualizações que podem ser aplicadas em qualquer ordem, independência de rede (WebSocket, WebRTC), integração com editores existentes.
- Hello Interview, "Design Google Docs" (trecho aberto da página) — https://www.hellointerview.com/learn/system-design/problem-breakdowns/google-docs — embasa: requisitos funcionais (criar, edição simultânea, tempo real, cursor e presença) e os aprofundamentos indicados (escalar milhões de conexões WebSocket, armazenamento).
