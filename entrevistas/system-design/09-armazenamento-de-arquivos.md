---
categoria: system-design
slug: armazenamento-de-arquivos
titulo: "Projete um serviço de armazenamento e sincronização de arquivos (Dropbox/Drive)"
dificuldade: senior
frequencia: alta
atlas: [componentes-comuns-de-produto/02-armazenamento-de-arquivos-e-metadados, componentes-comuns-de-produto/03-upload-direto-e-retomavel, componentes-comuns-de-produto/05-entrega-e-ciclo-de-vida-de-arquivos, escalabilidade-e-performance/22-cdn, concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito, sistemas-distribuidos-e-consistencia/20-sincronizacao-offline-e-local-first, banco-de-dados/18-sharding, ciclo-de-vida-dos-dados/05-soft-delete-e-hard-delete]
---

# Projete um serviço de armazenamento e sincronização de arquivos (Dropbox/Drive)

## Pergunta

Projete um serviço em que o usuário guarda arquivos na nuvem, acessa de vários dispositivos (celular, notebook, navegador) e vê as alterações aparecerem nos outros aparelhos em segundos. Também compartilha pastas com outras pessoas. Cabe em 45 minutos porque junta quatro assuntos difíceis: separar bytes de metadados, enviar arquivos grandes de forma retomável, sincronizar de modo eficiente (só o que mudou) e resolver conflito quando dois aparelhos editam o mesmo arquivo.

## Esclarecimentos

Perguntas que valem fazer antes de desenhar, e as respostas que vou assumir:

**Requisitos funcionais**
- Enviar, baixar, renomear, mover e apagar arquivos e pastas, com tamanho de arquivo de até 50 GB.
- Sincronização automática entre dispositivos do mesmo usuário e em pastas compartilhadas.
- Histórico de versões (30 dias) e recuperação de arquivo apagado.
- Compartilhamento de pastas com permissão de leitura ou edição.
- Funciona offline: o dispositivo edita sem rede e sincroniza quando voltar.

**Requisitos não funcionais**
- Durabilidade altíssima (perder arquivo de cliente é o pior defeito do produto): objetivo de 11 noves.
- Mudança pequena em arquivo grande não reenvia o arquivo inteiro.
- Alteração chega aos outros dispositivos em poucos segundos com o cliente online.
- Metadados com **consistência forte** por pasta/espaço de nomes; dados (blocos) são imutáveis, então consistência não é problema neles.
- Disponibilidade de 99,95% na API de sincronização; o cliente tolera indisponibilidade breve porque tem cópia local.

**Fora de escopo**: edição colaborativa em tempo real do conteúdo (Google Docs é outro problema, de OT/CRDT), busca no conteúdo dos arquivos, antivírus e prévia (cito como extensão), criptografia de ponta a ponta com chaves do cliente.

## Estimativas

Premissas minhas: 50 milhões de usuários cadastrados, 20 milhões ativos por dia, 2 GB armazenados em média por usuário, 500 arquivos por usuário, 10 alterações de arquivo por usuário ativo por dia, em média 500 KB de dados realmente novos por alteração (depois de enviar só blocos mudados).

- **Armazenamento lógico**: 50 M × 2 GB = **100 PB**.
- **Com deduplicação**: assumo 30% de economia (mesmos arquivos e versões que repetem blocos): ~70 PB físicos de blocos únicos.
- **Com redundância**: replicação tripla custaria 3 × 70 = 210 PB. Com **codificação de apagamento** de 6 blocos de dados + 3 de paridade (sobrecarga de 1,5x): 70 × 1,5 = **~105 PB brutos**, metade do custo e com durabilidade comparável.
- **Arquivos**: 50 M × 500 = **25 bilhões de arquivos**. Metadados por arquivo (nome, pai, versão atual, ponteiro para lista de blocos) ~1 KB; com histórico de versões (fator 3), 25 B × 1 KB × 3 = **~75 TB** de metadados. Cabe num banco relacional particionado, mas não num nó só.
- **Blocos**: blocos de 4 MiB (explico a escolha adiante). 100 PB / 4 MB = 2,5 × 10¹⁰; como muitos arquivos são menores que um bloco, assumo ~3 × 10¹⁰ blocos. Índice de blocos (hash de 32 B + localização + contagem de referências ≈ 100 B): **~3 TB**.
- **Alterações por segundo**: 20 M × 10 = 200 M confirmações por dia / 86.400 ≈ **2.300/s** na média; pico de 5x ≈ **12.000/s** (começo do expediente).
- **Banda de envio**: 200 M × 500 KB = 100 TB/dia ≈ **1,2 GB/s** na média (~9,3 Gbps); pico de 5x ≈ 6 GB/s. A baixada é maior: cada alteração é puxada por em média 1,5 outros dispositivos, ~150 TB/dia.
- **Conexões de notificação**: assumo 10 milhões de dispositivos online ao mesmo tempo; a 100 mil conexões por servidor, ~100 servidores de notificação (mais folga).

Conclusão da conta: **os metadados são um problema de consistência e de índice; os blocos são um problema de volume e custo**. Por isso os dois planos são separados.

## API

Duas famílias: plano de metadados (pequeno, consistente) e plano de dados (grande, direto no armazenamento).

```http
# Metadados / sincronização
POST /v1/commit                            # registra uma nova versão de um arquivo
{ "namespace_id": "ns_9", "caminho": "/projeto/relatorio.docx",
  "rev_pai": 41,                           # versão em que a edição se baseou
  "tamanho": 12582912, "mtime": "2026-12-07T10:00:00Z",
  "blocos": ["9f2c...", "a71b...", "c03e..."] }   # lista de hashes SHA-256, em ordem
→ 200 { "rev": 42 }                        # commit aceito
→ 200 { "precisa_blocos": ["a71b..."] }    # estes blocos ainda não existem: envie e repita o commit
→ 409 { "conflito": true, "rev_atual": 43 }       # outro dispositivo já passou de 41

GET  /v1/changes?namespace_id=ns_9&cursor=18231        # lista mudanças após o cursor
→ { "entradas": [ { "seq": 18232, "op": "criar|editar|mover|apagar", "arquivo_id": "f_1", "rev": 42, "blocos": [...] } ],
    "cursor": 18240, "tem_mais": false }
GET  /v1/longpoll?cursors=ns_9:18240,ns_12:77          # fica aberto até haver mudança (ou 60 s)

# Dados
PUT  /v1/blocos/{hash}                     # corpo = bloco (até 4 MiB); o servidor confere o hash
GET  /v1/blocos/{hash}                     # direto do armazenamento/CDN (URL assinada)

# Compartilhamento
POST /v1/namespaces/{id}/membros   { "usuario": "u_7", "papel": "editor" }
GET  /v1/arquivos/{id}/versoes  ·  POST /v1/arquivos/{id}/restaurar { "rev": 38 }
```

Todos os endpoints de dados aceitam envio em lote de vários blocos por chamada (até um limite de bytes por requisição), para reduzir o custo de abrir conexões.

## Modelo de dados

Metadados em banco relacional **particionado por `namespace_id`** (cada usuário tem um espaço de nomes raiz; cada pasta compartilhada é outro). Quem opera sobre uma pasta compartilhada sempre cai em um só shard, e isso preserva transações de metadados naquele espaço.

```
namespace   (namespace_id PK, dono, tipo, cota)
membro      (namespace_id, usuario_id, papel)
arquivo     (namespace_id, arquivo_id PK, pai_id, nome, tipo, rev_atual, apagado)  -- arquivo_id estável: renomear/mover só altera pai_id e nome
revisao     (arquivo_id, rev, lista_de_blocos, tamanho, mtime, autor, dispositivo_id) -- lista_de_blocos = hashes ordenados
diario      (namespace_id, seq, op, arquivo_id, rev)     -- seq monotônico por namespace: é o "cursor" de sincronização
bloco       (hash PK, localizacao, tamanho, refcount, criado_em)   -- índice de blocos; shard por hash
dispositivo (dispositivo_id, usuario_id, cursores por namespace)
```

O `diario` é o coração da sincronização: toda mudança confirmada vira uma linha com número sequencial **dentro do namespace**. Um dispositivo guarda o último número que viu e só pergunta "o que mudou depois de N?". O `arquivo_id` estável importa: um movimento é uma única alteração atômica (mudar `pai_id`), e não "apagar aqui + criar ali", que se perde pela metade se uma das duas pontas falha.

Blocos são objetos **imutáveis** endereçados pelo hash do conteúdo. Não existe "atualizar bloco": mudar um byte cria outro bloco.

## Solução recomendada

**Decisão**: separar **plano de controle** (serviço de metadados com diário por namespace, consistente) do **plano de dados** (armazenamento de blocos imutáveis endereçados por hash, acessado direto pelo cliente). Arquivos viram listas ordenadas de **blocos de 4 MiB com SHA-256**; o cliente só envia os blocos que o servidor ainda não tem (envio incremental e deduplicação ao mesmo tempo). O **commit** de uma versão usa controle otimista pela revisão-pai e grava no diário; os outros dispositivos descobrem a mudança por um **canal de notificação leve** e puxam o delta pelo cursor. Conflito vira **cópia conflitante** explícita, nunca sobrescrita silenciosa. Blocos antigos são recolhidos por **contagem de referências com varredura de conferência** e atraso de segurança.

```mermaid
flowchart LR
    CL["Cliente de sincronização<br/>vigia pastas, divide em blocos, calcula SHA-256"] -->|"1. commit com lista de hashes"| META["Serviço de metadados<br/>sem estado"]
    META --> MDB[("Metadados<br/>particionado por namespace<br/>arquivo, revisão, diário")]
    META -->|"2. precisa_blocos"| CL
    CL -->|"3. PUT dos blocos faltantes<br/>direto, em paralelo, retomável"| BLK["Servidores de blocos<br/>valida hash"]
    BLK --> IDX[("Índice de blocos<br/>hash, local, refcount")]
    BLK --> STO[("Armazenamento de blocos<br/>replicação entre zonas<br/>e codificação de apagamento")]
    CL -->|"4. commit de novo"| META
    META -->|"5. evento: namespace mudou"| NOT["Serviço de notificação<br/>long poll ou WebSocket"]
    NOT -->|"6. aviso curto"| CL2["Outros dispositivos"]
    CL2 -->|"7. GET /changes?cursor"| META
    CL2 -->|"8. GET blocos faltantes"| CDN["CDN / cache de blocos"]
    CDN --> STO
    META -. eventos .-> Q[["Fila de eventos"]]
    Q --> GC["Coleta de lixo<br/>refcount e varredura"]
    Q --> POS["Pós-processamento<br/>antivírus, prévia, indexação"]
    GC --> IDX
```

**Fluxo de envio de um arquivo (ou de uma edição)**
1. O cliente percebe a mudança (vigia do sistema de arquivos), divide o arquivo em blocos de 4 MiB, calcula o SHA-256 de cada um (em uma thread à parte, para não travar a interface) e monta a **lista de blocos**.
2. Chama `commit` com `namespace_id`, caminho, `rev_pai` e a lista. O serviço de metadados confere permissão e quais hashes o namespace já referencia.
3. Se faltam blocos, responde `precisa_blocos` com a lista exata. Para arquivo novo, em geral todos; para edição de arquivo grande, só os blocos cujo conteúdo mudou. É aí que mora o ganho de banda.
4. O cliente envia os blocos faltantes **direto** aos servidores de blocos, em paralelo e em lotes, cada um verificado por hash ao chegar. Cada bloco é a unidade de retomada: queda de rede reenvia só o bloco em andamento (a mesma ideia de enviar em partes independentes que armazenamentos de objetos oferecem com envio multipartes).
5. O cliente repete o `commit`. Agora o serviço de metadados, **numa transação no shard do namespace**, confere que `rev_pai` ainda é a revisão atual, cria `revisao`, atualiza `arquivo.rev_atual`, incrementa `refcount` dos blocos e acrescenta uma linha ao `diario`. Responde com a nova `rev`.
6. Se `rev_pai` não é mais a atual (outro dispositivo editou antes), responde 409: veja o tratamento de conflito abaixo.

**Fluxo de recebimento em outro dispositivo**
1. Após o commit, o serviço de metadados publica "namespace X mudou" no serviço de notificação, que mantém conexões longas (long poll ou WebSocket) com os dispositivos online. A mensagem é minúscula: só "namespace X, seq ≥ 18240". Não carrega dados.
2. O dispositivo chama `GET /changes?cursor=…`, recebe as entradas do diário e, para cada arquivo alterado, compara a lista de blocos nova com a que tem. Baixa só os blocos que lhe faltam (do cache de blocos/CDN ou do armazenamento), monta o arquivo em um temporário e o troca pelo original de forma atômica.
3. Dispositivo que estava desligado ou offline usa o **mesmo caminho**: pergunta pelo seu último cursor, e o servidor devolve tudo o que veio depois. Não há lógica especial para "ficou três dias fora".

## Aprofundamentos

**1. Blocos, hash e deduplicação (a decisão central do plano de dados).** Escolho **blocos de tamanho fixo de 4 MiB com SHA-256 por bloco**: é simples, previsível, e uma edição no meio de um arquivo grande (planilha, banco, vídeo regravado em parte) altera poucos blocos. Cada bloco vira um objeto imutável chamado pelo próprio hash, e o índice de blocos responde "este hash já existe?". Isso dá três ganhos de uma só vez: envio incremental (só o que falta), deduplicação (dois arquivos iguais, ou duas versões quase iguais, compartilham blocos) e verificação de integridade barata (o hash é o checksum). **Cuidado de segurança**: responder "este bloco já existe, não precisa enviar" a qualquer cliente vira um canal para descobrir se alguém armazenou determinado arquivo. Por isso só dispenso o envio quando o **próprio namespace já referencia** o hash (e dou 'precisa_blocos' caso contrário); o servidor deduplica fisicamente depois, no armazenamento, poupando espaço mas não banda. Para a lista de blocos de um arquivo de 4 GB: 1.000 hashes de 32 B = 32 KB, trivial no commit.

**2. Consistência dos metadados, conflitos e atomicidade.** O commit usa **controle otimista** pela `rev_pai`: duas edições simultâneas partem da mesma versão; a primeira vence, a segunda recebe 409. O que fazer no 409 é decisão de produto; escolho **nunca sobrescrever**: o cliente salva a versão perdedora como cópia conflitante ("relatório (conflito de Maria 2026-12-07).docx") e as duas ficam visíveis para o usuário decidir. Merge automático de conteúdo só vale para formatos conhecidos (texto, documentos colaborativos), e fica como extensão. Movimento e renomeação com `arquivo_id` estável são atômicos mesmo em subárvores enormes; e conflitos estruturais (dois usuários movendo pastas de modo que formaria um ciclo) são resolvidos pelo servidor aplicando um dos movimentos e recusando o outro, nunca deixando o grafo inválido. O cliente também guarda o **último estado sincronizado** de cada arquivo, que serve de base para distinguir "mudou só aqui", "mudou só lá" e "mudou nos dois" (comparação de três pontos).

**3. Notificação e sincronização eficiente.** Distribuir os dados por push seria caro e frágil; distribuo só um **aviso** e deixo o dispositivo puxar pelo cursor. Isso torna o canal de notificação descartável: se uma mensagem se perde, o dispositivo recupera na próxima conexão ou num poll de segurança a cada alguns minutos, porque o diário é a verdade e o cursor é idempotente (ler de novo o mesmo intervalo não faz mal). Cada namespace tem seu cursor porque o `seq` é ordenado só dentro dele (sem ordem global), o que permite particionar o diário por namespace. **Otimização conhecida**: durante o envio de um arquivo grande, o servidor pode divulgar a lista de blocos pendentes para que o outro dispositivo comece a baixar blocos já recebidos antes mesmo do commit final, encurtando o tempo total de sincronização.

**4. Durabilidade, custo e coleta de lixo.** O bloco recém-gravado é replicado em pelo menos duas zonas antes de confirmar; blocos mais antigos são agregados em contêineres maiores e codificados com apagamento (mais barato que cópia tripla). Apagar arquivo não apaga bloco: decrementa `refcount`, e o bloco só vira candidato quando zera **e** passa um prazo de segurança (por exemplo, 7 dias, para cobrir restauração, versões e corridas). Contagem de referências tem bugs sutis (falha entre o commit e o incremento), então roda uma **varredura de conferência** periódica que recalcula referências a partir das revisões vivas e corrige divergências antes de qualquer remoção física. Nunca remover bloco apenas porque o contador chegou a zero uma vez.

## Trade-offs e gargalos

- **Bloco fixo vs fatiamento por conteúdo.** Com bloco fixo, inserir bytes no começo de um arquivo desloca todas as fronteiras e todos os blocos seguintes mudam; com fatiamento definido pelo conteúdo (as fronteiras seguem uma função de hash rolante sobre os bytes), uma inserção afeta só o bloco vizinho. Algoritmos modernos como o FastCDC chegam perto da taxa de deduplicação clássica com bem menos CPU. Escolhi bloco fixo porque os arquivos típicos (documentos, imagens, planilhas) mudam por substituição, não por inserção no começo, e porque o custo é menor no cliente (que roda no notebook do usuário). Se o produto fosse backup de bancos ou de imagens de máquina virtual, passaria ao fatiamento por conteúdo.
- **Deduplicação global vs por conta.** Global economiza mais, mas cria o canal de descoberta descrito acima e complica criptografia por cliente (chave diferente, bloco diferente). Escolhi deduplicação física global com **envio condicionado** ao namespace; abrir mão da economia entre contas é a alternativa conservadora para quem exige isolamento.
- **Consistência forte no metadado vs disponibilidade.** Priorizo consistência dentro do namespace (um shard, uma transação): o usuário não pode ver um arquivo duplicado, sumido ou meio movido. O preço: se o shard de um namespace está indisponível, aquele namespace não aceita commits (o cliente continua editando localmente e sincroniza depois). Multi-região ativa-ativa de metadados exigiria resolver conflito entre regiões, o que não vale o custo.
- **Codificação de apagamento vs replicação.** Apagamento custa menos disco (1,5x vs 3x) e mais CPU e latência na leitura se um disco falha; faz sentido para dado "frio" depois da primeira hora, quando a leitura cai muito. Dado novo fica replicado.
- **Push do dado vs aviso + puxar.** Aviso + puxar tolera perda de mensagem e fica simples de escalar; custa uma ida e volta a mais. Aceito, porque o ganho de simplicidade e de recuperação é maior.
- **Metadado e bloco em sistemas distintos.** Dois sistemas com ciclos de vida diferentes (blocos imutáveis e baratos; metadados pequenos e transacionais). O risco é inconsistência entre eles (metadado apontando para bloco ausente); por isso o commit só é aceito depois que os blocos existem e foram verificados, e a coleta de lixo tem varredura de conferência.
- **Criptografia.** Servidor cifra em repouso (chave por bloco ou por conta) e o tráfego usa TLS. Criptografia de ponta a ponta com chave do cliente inviabiliza deduplicação entre contas, prévia, busca e antivírus no servidor.
- **Gargalos reais**: o diário do namespace de uma pasta compartilhada gigante (milhares de membros; uma linha de escrita por mudança no mesmo shard), o índice de blocos (3 TB, consultado em todo commit: cache dos hashes mais recentes e shard por hash), a rajada do começo do expediente e arquivos com milhões de arquivos pequenos (o custo é por arquivo, não por byte; agrupar pequenos arquivos em lote por commit).

## Erros comuns

- Enviar o arquivo inteiro a cada alteração, sem dividir em blocos e sem hash.
- Guardar arquivos como linhas ou objetos inteiros no banco, misturando bytes e metadados.
- Passar os bytes pelo servidor de aplicação, em vez de o cliente falar direto com o armazenamento (o servidor vira gargalo de banda).
- Sincronizar comparando **timestamps** em vez de versões/revisões: relógios de dispositivos discordam e perde-se edição.
- Resolver conflito com "o último vence" e sobrescrever em silêncio a edição de outra pessoa.
- Tratar movimento como apagar e criar, que se perde pela metade numa falha e quebra compartilhamento.
- Não ter cursor por namespace e depender de varredura completa para sincronizar.
- Remover bloco apenas pela contagem de referências, sem prazo de segurança nem conferência.
- Esquecer o que acontece com o dispositivo que ficou semanas offline, e com upload interrompido (partes órfãs sem limpeza).
- Dizer "deduplicação global" sem mencionar o canal de descoberta de arquivo e a criptografia.

## Follow-ups do entrevistador

- **Como o envio de um arquivo de 10 GB é retomado após queda?** → O arquivo é uma lista de blocos; o cliente repete o commit, o servidor responde só os blocos que faltam, e o envio continua do ponto em que parou. Um envio nunca fica "meio escrito" visível: a nova versão só existe depois do commit final.
- **Como dois dispositivos editam o mesmo arquivo offline?** → Cada um chega com `rev_pai` antiga; o primeiro commit vence, o segundo recebe 409 e vira cópia conflitante nomeada com autor e data. Nada se perde, o usuário reconcilia.
- **Como o outro dispositivo sabe que mudou algo sem consultar o tempo todo?** → Conexão longa por dispositivo avisa "namespace X mudou"; o dispositivo puxa o delta pelo cursor. Há um poll de segurança de baixa frequência para o caso de o aviso se perder.
- **Como escalar o serviço de notificação para 10 milhões de conexões?** → Servidores de conexão sem estado de negócio, ~100 mil conexões cada, com a lista "dispositivo → namespaces" em cache distribuído e eventos distribuídos por pub/sub por namespace.
- **Como evitar que o usuário A descubra se o usuário B tem certo arquivo?** → Só pular envio quando o próprio namespace já referencia o hash; para o resto, exigir o envio do bloco (a deduplicação física acontece depois e não vaza informação).
- **Como recuperar um arquivo apagado há 10 dias?** → Apagar marca `apagado` e adiciona linha ao diário, sem tocar nos blocos; a restauração cria nova revisão apontando para a lista de blocos antiga, ainda protegida pela retenção de 30 dias.
- **E se o índice de blocos perder uma entrada?** → Os blocos são endereçados por hash e as revisões listam os hashes: dá para reconstruir o índice varrendo o armazenamento, e a varredura de conferência detecta divergências antes de qualquer remoção.
- **Como funciona a pasta compartilhada com 5.000 pessoas?** → É um namespace próprio, com um diário só; cada membro acompanha o mesmo cursor. A escrita concentrada nesse shard é o gargalo conhecido, aliviado com lotes e limites por usuário.

## Ligações com o Atlas

- [Armazenamento de arquivos e metadados](../../assuntos/componentes-comuns-de-produto/02-armazenamento-de-arquivos-e-metadados.md): separar objetos de metadados e modelar o catálogo de arquivos.
- [Upload direto e retomável](../../assuntos/componentes-comuns-de-produto/03-upload-direto-e-retomavel.md): envio direto ao armazenamento em partes retomáveis.
- [Entrega e ciclo de vida de arquivos](../../assuntos/componentes-comuns-de-produto/05-entrega-e-ciclo-de-vida-de-arquivos.md): URLs assinadas, expiração e remoção de arquivos.
- [CDN](../../assuntos/escalabilidade-e-performance/22-cdn.md): cache de blocos próximo ao usuário na baixada.
- [Controle otimista e pessimista e tratamento de conflito](../../assuntos/concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md): `rev_pai` no commit e o que fazer quando ele falha.
- [Sincronização offline e local-first](../../assuntos/sistemas-distribuidos-e-consistencia/20-sincronizacao-offline-e-local-first.md): dispositivos que editam sem rede e convergem depois.
- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): partição de metadados por namespace e do índice de blocos por hash.
- [Soft delete e hard delete](../../assuntos/ciclo-de-vida-dos-dados/05-soft-delete-e-hard-delete.md): apagar arquivo sem apagar bloco e a janela de recuperação.

## Referências

**Artigos/papers**
- "FastCDC: a Fast and Efficient Content-Defined Chunking Approach for Data Deduplication", USENIX ATC 2016 (página da apresentação com resumo) — https://www.usenix.org/conference/atc16/technical-sessions/presentation/xia — embasa: o que é fatiamento definido pelo conteúdo e a ordem de grandeza do ganho (cerca de 10 vezes mais rápido que o Rabin clássico com taxa de deduplicação parecida). O argumento sobre deslocamento de fronteiras em bloco fixo é raciocínio deste texto, não do resumo.

**Blogs**
- Dropbox Tech, "Streaming File Synchronization" — https://dropbox.tech/infrastructure/streaming-file-synchronization — embasa: blocos de 4 MB com SHA-256, lista de blocos por arquivo, diário no servidor, protocolo de commit com "precisa de blocos", envio em lote ao servidor de blocos e prefetch pelo outro dispositivo.
- Dropbox Tech, "Inside the Magic Pocket" — https://dropbox.tech/infrastructure/inside-the-magic-pocket — embasa: blocos imutáveis de até 4 MB endereçados por SHA-256, índice de blocos em MySQL particionado, replicação em pelo menos duas zonas, codificação de apagamento para dado mais antigo, reparo e ordens de grandeza de escala.
- Dropbox Tech, "Rewriting the heart of our sync engine" — https://dropbox.tech/infrastructure/rewriting-the-heart-of-our-sync-engine — embasa: identificador estável de arquivo (e o problema de mover como apagar e criar), movimentos atômicos, consistência forte do modelo de dados e tratamento de conflito de movimento que formaria ciclo.

**Sites/guias de referência**
- Amazon S3, "Uploading and copying objects using multipart upload" — https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpuoverview.html — embasa: envio em partes independentes e paralelas, retentativa só da parte que falhou, checksum por parte e do objeto, limpeza de envios incompletos.
