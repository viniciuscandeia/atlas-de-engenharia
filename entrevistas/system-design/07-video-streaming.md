---
categoria: system-design
slug: video-streaming
titulo: "Projete uma plataforma de streaming de vídeo (YouTube/Netflix)"
dificuldade: senior
frequencia: alta
atlas: [componentes-comuns-de-produto/02-armazenamento-de-arquivos-e-metadados, componentes-comuns-de-produto/03-upload-direto-e-retomavel, componentes-comuns-de-produto/04-processamento-pos-upload, componentes-comuns-de-produto/05-entrega-e-ciclo-de-vida-de-arquivos, escalabilidade-e-performance/22-cdn, escalabilidade-e-performance/21-cache-http, mensageria-e-processamento-assincrono/15-workflows-de-longa-duracao-e-execucao-duravel, custo-e-eficiencia/12-custo-de-armazenamento-e-de-dados]
---

# Projete uma plataforma de streaming de vídeo (YouTube/Netflix)

## Pergunta

Projete uma plataforma em que usuários enviam vídeos e outros usuários os assistem, com início rápido e sem travar mesmo em conexões ruins. A pergunta avalia se você sabe separar três problemas diferentes: **ingestão** (upload de arquivos grandes e retomável), **processamento** (transcodificar em vários formatos, caro em CPU) e **entrega** (cache em CDN e adaptação de qualidade no cliente). O gargalo dominante é banda de saída e armazenamento, não o banco de metadados.

## Esclarecimentos

**Requisitos funcionais**
- Enviar vídeo (arquivos de dezenas de GB) com retomada se a conexão cair.
- Assistir ao vídeo (VOD) com troca automática de qualidade conforme a rede.
- Metadados básicos: título, descrição, status de processamento, miniatura.
- Retomar a reprodução de onde parou (cito como extensão leve).

**Requisitos não funcionais**
- **Disponibilidade acima de consistência**: um vídeo recém-publicado aparecer com alguns segundos de atraso é aceitável; a reprodução não pode falhar.
- Início de reprodução rápido (alvo: primeiro quadro em menos de 2 s para vídeos populares) e pouco *rebuffering*.
- Upload retomável, sem reenviar o que já chegou.
- Durabilidade alta do original e dos formatos derivados.
- Custos de banda e armazenamento sob controle (é onde a conta da plataforma está).

**Fora de escopo**: transmissão ao vivo (cito como extensão), busca, comentários, recomendações, inscrições e contagem exata de visualizações (trato a contagem como pipeline assíncrono).

## Estimativas

Premissas: 1 milhão de uploads por dia, 100 milhões de reproduções por dia, vídeo médio de 5 minutos com original a 8 Mbps, visualização média de 4 minutos, pico de 3x.

- **Uploads**: 1 M / 86.400 ≈ **12/s**. Original médio: 5 min × 60 s × 8 Mbps / 8 = **300 MB**. Ingresso: 1 M × 300 MB = **300 TB/dia** ≈ 3,5 GB/s ≈ **28 Gbps** na média; pico de 3x ≈ 84 Gbps.
- **Escada de formatos (ABR)**: 5 níveis de qualidade (240p a 1080p) somando ~9,4 Mbps (0,4 + 0,8 + 1,2 + 2,5 + 4,5). Derivados por vídeo: 300 s × 9,4 Mbps / 8 ≈ **352 MB**, ou seja, ~1,2x o original. Armazenamento novo por dia: 300 TB (originais) + 352 TB (derivados) ≈ **650 TB/dia ≈ 237 PB/ano**. Conclusão: armazenamento é o maior custo; justifica camadas frias para originais e formatos pouco vistos.
- **Segmentos**: segmentos de 4 s → 75 por rendição por vídeo; 5 rendições → **375 objetos por vídeo**; 1 M × 375 ≈ 375 M objetos novos por dia (pressão no armazenamento de objetos e na enumeração).
- **Metadados**: 1 M × 365 = **365 M linhas/ano** × ~1 KB ≈ 365 GB/ano. Trivial para um banco particionado.
- **Processamento (premissa a validar por teste)**: se codificar 5 rendições custa ~5 segundos de CPU por segundo de vídeo, 1 M × 300 s × 5 = 1,5 bilhão de núcleo-segundos/dia ≈ **17.000 núcleos** na média e ~**52.000** no pico de 3x. É a etapa mais cara em CPU.
- **Reproduções**: 100 M / 86.400 ≈ **1.160 inícios/s**; 100 M × 4 min = 400 M min / 1.440 ≈ **280.000 espectadores simultâneos** na média, ~830.000 no pico.
- **Banda de saída**: 280.000 × 3 Mbps médios ≈ **830 Gbps** na média, ≈ **2,5 Tbps** no pico. Por dia: 100 M × (4 × 60 × 3 / 8 = 90 MB) = **9 PB/dia**. Nenhum datacenter próprio entrega isso: **a entrega precisa estar na borda (CDN)**.
- **Requisições de segmento**: 280.000 espectadores / 4 s ≈ **70.000 req/s** na média (210.000 no pico). Com 95% de acerto na CDN, a origem recebe ~3.500 a 10.500 req/s.

## API

```http
# Upload (fluxo direto ao armazenamento de objetos, sem passar pelos servidores de aplicação)
POST /v1/videos                         # Idempotency-Key
{ "title": "...", "size_bytes": 1932735283, "content_type": "video/mp4" }
→ 201 { "video_id": "vid_8Kx...", "upload_id": "...", "part_size": 8388608,
        "parts": [ { "n": 1, "url": "https://objetos.../part1?assinatura=..." }, ... ] }

PUT {url pré-assinada da parte n}       # cliente → armazenamento de objetos, em paralelo
→ 200 ETag: "..."

POST /v1/videos/{video_id}/complete     { "parts": [ {"n":1,"etag":"..."}, ... ] }
→ 202 { "status": "processing" }

GET  /v1/videos/{video_id}/upload       # retomada: quais partes já chegaram
→ 200 { "uploaded": [1,2,3,5], "missing": [4,6] }

# Reprodução
GET  /v1/videos/{video_id}              → { "title": "...", "status": "ready", "manifest_url": "https://cdn.../vid_8Kx/master.m3u8" }
GET  https://cdn.../vid_8Kx/master.m3u8      # lista de variantes (qualidades)
GET  https://cdn.../vid_8Kx/720p/seg_00042.m4s   # segmento de ~4 s
```

O vídeo só fica `ready` quando o pacote HLS/DASH completo foi publicado. A URL pré-assinada tem validade curta e o escopo de uma parte; o servidor de aplicação nunca toca nos bytes do vídeo.

## Modelo de dados

```
videos      (video_id PK, owner_id, title, description, status, duration_s, source_key, created_at, published_at)
              -- status: uploading | processing | ready | failed | removed
renditions  (video_id, rendition_id, codec, resolution, bitrate_kbps, manifest_key, status)   -- PK (video_id, rendition_id)
uploads     (upload_id PK, video_id, part_count, parts_done BITMAP/lista, expires_at)
jobs        (job_id PK, video_id, tipo, estado, tentativa, ...)        -- pode ficar no orquestrador de fluxos
view_events (video_id, ts, user_hash, posição, qualidade)               -- Kafka → agregação → contagens (eventual)
```

Os metadados são acessados por `video_id` (chave exata): banco particionado por `video_id` (chave-valor, colunar ou relacional particionado). Os bytes ficam no **armazenamento de objetos**: `s3://originais/{video_id}` e `s3://derivados/{video_id}/{rendição}/seg_N.m4s`, com os manifestos no mesmo prefixo.

## Solução recomendada

**Decisão**: **upload direto e retomável** ao armazenamento de objetos por URLs pré-assinadas (multipart); **fluxo durável em DAG** que divide o vídeo em blocos, codifica em paralelo cada bloco em cada qualidade e empacota em **HLS/DASH com segmentos curtos**; **entrega por CDN em camadas** (borda → camada regional de proteção da origem → armazenamento de objetos), com **adaptação de bitrate (ABR) decidida pelo player**. Metadados em banco particionado; contagem de visualizações por eventos assíncronos.

```mermaid
flowchart LR
    U[Cliente: upload] -->|1. cria upload| API[API de vídeos<br/>stateless]
    API --> META[(Metadados<br/>particionado por video_id)]
    U -->|2. partes em paralelo<br/>URLs pré-assinadas| OBJ[(Armazenamento de objetos<br/>originais)]
    OBJ -->|3. evento: upload completo| Q[[Fila / Kafka]]
    Q --> WF[Orquestrador de fluxos duráveis<br/>DAG por vídeo]
    WF --> VAL[Validação + inspeção<br/>formato, malware, moderação]
    WF --> SPLIT[Divisão em blocos]
    SPLIT --> ENC[Pool de codificação<br/>blocos × rendições em paralelo]
    ENC --> PKG[Montagem + empacotamento<br/>HLS/DASH, manifestos, miniaturas]
    PKG --> DER[(Armazenamento de objetos<br/>derivados)]
    PKG -->|status = ready| META
    P[Player] -->|manifesto| EDGE[CDN: borda]
    EDGE -. miss .-> SHIELD[Camada regional<br/>proteção da origem]
    SHIELD -. miss .-> DER
    P -->|segmentos; troca de qualidade conforme a rede| EDGE
    P -->|eventos de reprodução| KV[[Kafka: view_events]]
    KV --> AGG[Agregador] --> CNT[(Contagens / analytics)]
```

**Fluxo de upload**
1. `POST /videos`: cria o registro (`uploading`) e inicia o upload multipart no armazenamento de objetos; devolve URLs pré-assinadas por parte (partes de ~8 MB; para 1,8 GB são ~230 partes).
2. O cliente envia as partes em paralelo, guarda o `ETag` de cada uma e as informa ao backend; se a rede cai, `GET /upload` lista o que falta e só essas partes são reenviadas. O armazenamento de objetos monta o arquivo no `complete`. Configure uma regra de ciclo de vida que apague uploads incompletos antigos (partes órfãs são cobradas).
3. O evento de upload completo entra na fila e dispara o fluxo.

**Fluxo de processamento (DAG)**
1. **Validar e inspecionar**: extensão e cabeçalhos reais (não confiar no `Content-Type`), duração, resolução, triagem de malware e de conteúdo proibido.
2. **Dividir** o original em blocos alinhados a quadros-chave (ex.: 10–30 s); cada bloco é independente.
3. **Codificar**: para cada bloco × rendição, um job (pool de trabalhadores, escalado por tamanho da fila). Falha de um job reexecuta só aquele bloco. Paralelismo: um vídeo de 5 min dividido em ~15 blocos × 5 rendições = ~75 jobs simultâneos, o que traz o tempo total para perto de 1–2 min em vez de dezenas.
4. **Montar e empacotar**: junta blocos em segmentos de 4 s por rendição, gera as listas de reprodução (uma por rendição e a mestra), miniaturas e pré-visualização.
5. **Publicar**: grava os derivados, atualiza `videos.status = ready` e invalida cache do manifesto, se houver.

**Fluxo de reprodução**
1. O player pega o manifesto mestre, que lista as variantes (cada uma com `BANDWIDTH`, resolução e codec).
2. Escolhe uma variante inicial conservadora conforme a rede e baixa segmentos de 4 s; **monitora** a vazão e o *buffer* e troca de variante entre segmentos (sobe se há folga, desce se o buffer encolhe).
3. Cada segmento vem da borda da CDN; no *miss*, da camada regional; no segundo *miss*, do armazenamento de objetos, e fica em cache na volta.

## Aprofundamentos

**1. Upload de arquivos enormes e retomável.** Enviar o arquivo pelo servidor de aplicação queima banda e conexões do backend. O upload direto com URL pré-assinada tira o backend do caminho dos bytes. O multipart do armazenamento de objetos divide o arquivo em partes independentes: dá paralelismo (mais vazão), retentativa só da parte falha e pausa/retomada (o upload não expira até ser concluído ou cancelado). O backend guarda o número da parte e o ETag, e a lista de partes do `complete` deve vir do próprio cliente/backend, não de uma listagem do armazenamento. Armadilhas: partes órfãs cobradas (regra de ciclo de vida), URL pré-assinada com validade curta e escopo mínimo, e idempotência do `POST /videos`.

**2. Transcodificação em escala.** É o passo mais caro: divida em blocos e paralelize. O pipeline é um DAG (validação → divisão → codificação por bloco e rendição → montagem → publicação), e um orquestrador durável (Temporal ou equivalente) guarda o progresso, reexecuta o bloco que falhou e sobrevive à queda de trabalhadores. Dividir a fonte em blocos, codificar em paralelo e montar depois é a abordagem que o guia da Hello Interview também descreve. **Escada de qualidade**: uma escada fixa é simples, mas a Netflix mostrou que cada título tem complexidade diferente e passou a usar uma escada por título (testes de codificação, pontos de qualidade × taxa de bits, seleção na envoltória convexa), o que dá qualidade melhor com menos bits para conteúdo simples, como desenho animado. Minha decisão para uma plataforma de conteúdo gerado por usuários: **escada fixa e barata no upload**, e **recodificar com escada otimizada só quando o vídeo se torna popular** (a economia de banda de um vídeo visto milhões de vezes paga a recodificação; para a cauda longa, não).

**3. Entrega: CDN, HLS/DASH e ABR.** O vídeo vai em segmentos curtos de arquivos estáticos, cada um com um nome estável: perfeito para cache HTTP em CDN. O manifesto mestre lista variantes de uma mesma mídia com taxas diferentes, e o cliente deve alternar entre elas conforme as condições da rede (é o que a especificação do HLS prevê). Segmentos curtos (2–6 s) adaptam mais rápido, porém multiplicam requisições e arquivos; segmentos longos (10 s) reduzem objetos, mas aumentam o tempo para reagir. Escolhi 4 s como meio-termo. Cache em camadas: a borda guarda o que é popular na região; uma camada regional de proteção concentra os *misses* para a origem não levar 200.000 req/s; para os títulos mais assistidos de um catálogo (modelo Netflix) o conteúdo é **pré-posicionado**: a Netflix instala servidores próprios dentro das redes de provedores e os preenche fora do horário de pico, a partir de modelos de popularidade, de modo que cada arquivo atravessa o enlace caro uma vez só. Para uma plataforma de cauda longa, o padrão é *pull-through* com camada regional, pré-aquecendo só o topo previsto.

**4. Pontos quentes e metadados.** Um vídeo viral concentra tráfego num único prefixo: a CDN absorve a leitura de segmentos, e o banco de metadados recebe consultas por `video_id`; proteja com cache distribuído particionado por `video_id` (LRU) e réplicas de leitura. Contagem de visualizações: evento do player → Kafka → agregador (janelas) → contadores; não incremente um contador no banco por reprodução (1.160 inícios/s em um vídeo viral é uma única linha quente). Aceite contagem aproximada e defasada.

## Trade-offs e gargalos

- **Escada fixa vs por título.** Por título economiza banda e melhora a qualidade, ao custo de várias codificações de teste por vídeo. Faz sentido para catálogo (Netflix); para milhões de uploads diários, só para o topo popular.
- **Segmento curto vs longo.** Curto: adaptação rápida e início rápido; longo: menos objetos e menos requisições. 4 s aqui; para ao vivo de baixa latência, bem menores, com custo maior de requisições.
- **Pull-through vs pré-posicionamento.** Pull-through é simples e atende a cauda; pré-posicionamento evita *miss* em lançamento previsível, mas exige previsão de popularidade e espaço em cada borda.
- **HLS vs DASH.** Ambos fazem o mesmo trabalho (manifesto + segmentos + ABR). Na prática, empacote em um formato comum de segmento e gere os dois manifestos; o custo é manter dois manifestos, não duplicar os segmentos.
- **Codecs.** Codecs mais eficientes (VP9/AV1) reduzem banda, mas custam muito mais CPU e têm suporte desigual nos aparelhos: use-os onde a banda economizada supera o custo de codificar (vídeos populares).
- **Consistência.** Metadados com consistência eventual; o `status` só vira `ready` depois do pacote completo (evita manifesto apontando para segmentos que ainda não existem).
- **Armazenamento.** 237 PB/ano exige camadas: originais para armazenamento frio após a codificação, derivados menos vistos para classe mais barata, e remoção de rendições que ninguém reproduz.
- **Segurança e direitos.** URLs assinadas e com validade para conteúdo privado; DRM e criptografia de segmentos para conteúdo licenciado, ao custo de complexidade de chaves e de compatibilidade de players.
- **Gargalos reais**: banda de saída (resolvida pela CDN), fila de codificação em pico de upload, requisições por segundo de objetos pequenos na origem, e cauda longa fria (alto *miss*).

## Erros comuns

- Servir os vídeos do mesmo servidor de aplicação ou direto do banco; ou mandar o upload passando pelo backend.
- Servir um único arquivo grande em vez de segmentos + manifesto (sem ABR, sem *seek* eficiente, sem cache por trecho).
- Não estimar banda e armazenamento; sem os números (830 Gbps, 237 PB/ano) a CDN e as camadas frias não se justificam.
- Transcodificar um vídeo inteiro num único trabalho, sem dividir em blocos nem tolerar falha parcial.
- Esquecer o estado intermediário: expor o vídeo antes de todos os formatos existirem, ou não ter fluxo de reprocesso para falhas.
- Atualizar um contador de visualizações por reprodução diretamente no banco.
- Upload sem retomada, ou sem limpar partes incompletas.
- Confiar no tipo e na extensão informados pelo cliente sem inspecionar o arquivo.
- Propor consistência forte para tudo, quando o requisito é disponibilidade na reprodução.

## Follow-ups do entrevistador

- **Como o upload retoma depois de cair a rede?** → O backend sabe quais partes foram confirmadas (número + ETag); o cliente consulta o que falta e envia só essas partes. O upload multipart não expira até ser concluído ou cancelado.
- **Quanto tempo leva do upload ao "pronto"?** → Soma do upload, da fila e da codificação em paralelo por blocos: com ~75 jobs por vídeo, em torno de 1–2 min para 5 min de vídeo (premissa). Publicar primeiro uma rendição baixa (ex.: 360p) e adicionar as outras depois deixa o vídeo assistível mais cedo.
- **Como lidar com o vídeo viral e com o lançamento de uma série?** → Viral: a CDN absorve; a camada regional protege a origem e o cache de metadados cobre o banco. Lançamento previsível: pré-posicionar na borda fora do pico.
- **Como o player decide a qualidade?** → Mede a vazão dos últimos segmentos e o nível de *buffer*; sobe com folga, desce com o buffer baixo; começa conservador para ter início rápido.
- **E transmissão ao vivo?** → Mesma entrega (segmentos + manifesto), mas ingestão contínua (RTMP/SRT), codificação em tempo real, janela deslizante de segmentos e manifesto sempre atualizado (a especificação do HLS prevê playlists que mudam durante a transmissão); segmentos menores e mais pressão em requisições.
- **Como reduzir o custo?** → Escada otimizada para populares, codec mais eficiente onde compensa, camadas de armazenamento, remoção de rendições frias e acordos de interconexão com provedores (cache dentro do provedor).
- **Como evitar que baixem vídeos privados?** → URLs assinadas e curtas por segmento/manifesto, chaves de DRM e verificação de autorização no serviço de manifesto.

## Ligações com o Atlas

- [Armazenamento de arquivos e metadados](../../assuntos/componentes-comuns-de-produto/02-armazenamento-de-arquivos-e-metadados.md): separar bytes (objetos) de metadados (banco) e o que guardar em cada um.
- [Upload direto e retomável](../../assuntos/componentes-comuns-de-produto/03-upload-direto-e-retomavel.md): URL pré-assinada, multipart e retomada por partes.
- [Processamento pós-upload](../../assuntos/componentes-comuns-de-produto/04-processamento-pos-upload.md): validação, transformação e estados do arquivo depois que ele chega.
- [Entrega e ciclo de vida de arquivos](../../assuntos/componentes-comuns-de-produto/05-entrega-e-ciclo-de-vida-de-arquivos.md): URLs assinadas, camadas de armazenamento e expiração.
- [CDN](../../assuntos/escalabilidade-e-performance/22-cdn.md): borda, camada de proteção da origem e o que cachear.
- [Cache HTTP](../../assuntos/escalabilidade-e-performance/21-cache-http.md): `Cache-Control`, validade de segmentos e invalidação de manifestos.
- [Workflows de longa duração e execução durável](../../assuntos/mensageria-e-processamento-assincrono/15-workflows-de-longa-duracao-e-execucao-duravel.md): o DAG de transcodificação que sobrevive a falhas de trabalhadores.
- [Custo de armazenamento e de dados](../../assuntos/custo-e-eficiencia/12-custo-de-armazenamento-e-de-dados.md): camadas frias e remoção de derivados pouco usados.

## Referências

**Sites/guias de referência**
- Hello Interview, breakdown de YouTube (streaming de vídeo) — https://www.hellointerview.com/learn/system-design/problem-breakdowns/youtube — embasa: requisitos (upload, streaming, disponibilidade sobre consistência, arquivos de dezenas de GB), estimativa de 1 M uploads/dia, upload multipart direto ao armazenamento de objetos com partes de 5–10 MB, transcodificação em DAG por segmentos, ABR, CDN e pontos quentes.
- IETF, RFC 8216, "HTTP Live Streaming" — https://www.rfc-editor.org/rfc/rfc8216 — embasa: playlist de mídia e mestra, variantes com `BANDWIDTH`, troca de variante pelo cliente, duração-alvo de segmento (valor típico de ~10 s), VOD vs playlists que mudam em transmissão ao vivo.
- Amazon Web Services, documentação "Uploading and copying objects using multipart upload in Amazon S3" — https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpuoverview.html — embasa: partes independentes e paralelas, retentativa só da parte com falha, pausa e retomada sem expiração, ETag por parte, regra de ciclo de vida para uploads incompletos.

**Blogs**
- Netflix, artigo "How Netflix works with ISPs around the globe to deliver a great viewing experience" — https://about.netflix.com/en/news/how-netflix-works-with-isps-around-the-globe-to-deliver-a-great-viewing-experience — embasa: servidores de cache dentro das redes dos provedores (Open Connect), preenchimento fora do pico, replicação regional e modelos de popularidade para posicionar arquivos.
- Jan Ozer, Streaming Learning Center, "How Netflix pioneered per-title video encoding optimization" — https://streaminglearningcenter.com/articles/how-netflix-pioneered-per-title-video-encoding-optimization.html — embasa: escada fixa vs escada por título, método de testes de codificação e envoltória convexa, ressalva de que o PSNR nem sempre reflete a qualidade percebida.
