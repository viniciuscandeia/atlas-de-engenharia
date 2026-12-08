---
categoria: system-design
slug: servico-de-chat-com-llm
titulo: "Projete um serviço de chat com LLM (estilo ChatGPT)"
dificuldade: senior
frequencia: alta
atlas: [apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente, ia-como-componente/03-integracao-com-modelos-de-linguagem, ia-como-componente/05-engenharia-de-prompts-e-de-contexto, ia-como-componente/20-fallback-roteamento-e-confiabilidade-de-inferencia, ia-como-componente/21-custo-por-token-e-economia-de-inferencia, ia-como-componente/22-latencia-e-vazao-de-inferencia, ia-como-componente/27-serving-de-modelos-em-producao, resiliencia-e-tolerancia-a-falhas/11-rate-limiting-como-protecao]
---

# Projete um serviço de chat com LLM (estilo ChatGPT)

## Pergunta

Projete um serviço de chat em que o usuário escreve uma mensagem, recebe a resposta de um modelo de linguagem **token a token** (efeito de "digitação") e pode voltar depois para continuar a conversa com todo o contexto anterior. O modelo é uma caixa-preta já treinada; o que está em jogo é tudo ao redor dela: streaming, armazenamento da conversa, agendamento de GPUs caras, justiça entre usuários, cancelamento, custo e falhas.

O que muda em relação a um sistema web comum: uma requisição dura de 5 a 60 segundos (não milissegundos), consome uma GPU durante todo esse tempo, e o custo por requisição é ordens de grandeza maior que o de um acesso a banco.

## Esclarecimentos

**Requisitos funcionais**
- Enviar um prompt numa conversa e receber a resposta em streaming.
- Listar conversas passadas e retomar uma delas (o histórico entra no próximo prompt).
- Parar uma geração em andamento (botão "interromper") e regenerar a última resposta.
- Instruções de sistema por produto/plano e escolha entre poucos modelos.

**Requisitos não funcionais**
- **Tempo até o primeiro token (TTFT)** é a métrica de percepção: p95 abaixo de 1,5 s, incluindo fila e processamento do prompt. Tempo total de resposta importa menos, desde que o fluxo seja mais rápido que a leitura (assumo mais de 20 tokens/s por usuário).
- Disponibilidade de 99,9% no caminho de envio; histórico nunca pode ser perdido depois que a resposta terminou.
- GPU é o recurso escasso: nenhuma GPU parada com fila, nenhuma geração órfã consumindo GPU sem ninguém ouvindo.
- Justiça: um usuário (ou automação) não pode monopolizar a frota; planos pagos recebem prioridade.
- Segurança: moderação de entrada e saída, isolamento entre usuários (inclusive no cache de prefixos).

**Fora de escopo**: treinamento e ajuste fino, multimodalidade, edição/ramificação de mensagens, compartilhamento de conversas, ferramentas/navegação, busca full-text no histórico. Cito como extensões.

## Estimativas

Premissas minhas (a conta é o que importa, os números se trocam): 10 milhões de usuários ativos por dia, 10 prompts por usuário/dia, histórico enviado ao modelo de ~1.500 tokens de entrada em média, resposta de ~400 tokens, pico de 3x a média.

- **Prompts**: 10 M × 10 = 100 M/dia ÷ 86.400 s ≈ **1.160/s** na média; pico ≈ **3.500/s**.
- **Streams simultâneos** (lei de Little: concorrência = taxa × duração): resposta de 400 tokens a 20 tokens/s dura 20 s; 3.500 × 20 ≈ **70.000 respostas em streaming ao mesmo tempo** no pico. Cada uma é uma conexão aberta por ~20 s.
- **Tokens de saída**: 3.500 × 400 = **1,4 M tokens/s** no pico. Tokens de entrada: 3.500 × 1.500 ≈ 5,25 M tokens/s a processar (fase de prefill), muito reduzido com reaproveitamento de prefixo (ver aprofundamento 4).
- **Memória de KV cache por token** (o que o modelo guarda de cada token já visto): 2 (K e V) × camadas × cabeças de KV × dimensão da cabeça × bytes. Para um modelo de ~70 B de parâmetros com atenção agrupada (premissa: 80 camadas, 8 cabeças de KV, dimensão 128, fp16): 2 × 80 × 8 × 128 × 2 B = 327.680 B ≈ **320 KB por token**. Uma sequência de 2.000 tokens ocupa ≈ 640 MB. É esse número, e não o cálculo, que limita quantas conversas cabem juntas numa GPU.
- **Uma réplica** (premissa: 8 GPUs de 80 GB = 640 GB): pesos em fp16 ≈ 140 GB; sobram ~400 GB (com margem de ativações) para KV cache, ou seja, ~600 sequências de 2.000 tokens. Assumo um lote efetivo de ~128 sequências × 20 tokens/s ≈ **2.500 tokens/s de decodificação por réplica** (conservador; o lote é limitado pela largura de banda de memória, não pelo KV cache).
- **Frota**: 1,4 M ÷ 2.500 ≈ **560 réplicas** ≈ 4.500 GPUs no pico; somo 25% para prefill e folga: **~700 réplicas**. Consistência: 70.000 streams ÷ 128 por réplica ≈ 550.
- **Custo unitário** (preço hipotético de US$ 2 por GPU-hora): réplica = US$ 16/h produzindo 2.500 × 3.600 = 9 M tokens/h, ou **~US$ 1,8 por milhão de tokens de saída com 100% de utilização**. Utilização real de 50% dobra isso. Por isso o custo por token é requisito de arquitetura, não detalhe.
- **Armazenamento**: 100 M turnos/dia × (pergunta ~0,5 KB + resposta ~2 KB) = **250 GB/dia**, ~90 TB/ano, ~270 TB com replicação 3. Banco particionado, sem surpresa.
- **Conexões**: 70.000 conexões SSE no pico; a ~10.000 por nó de borda, sete nós, com folga para 15.
- **Buffer de retomada** (Redis): 3.500 gerações/s × 300 s de retenção ≈ 1 M gerações × ~4 KB ≈ **4 GB**. Escritas: 70.000 streams × 10 lotes/s = 700.000 escritas/s, ~10 shards com pipeline.
- **Banda de saída**: 1,4 M eventos/s × ~100 B de enquadramento ≈ 140 MB/s ≈ 1,1 Gbps. Agrupar 2 a 5 tokens por evento reduz isso e a CPU de rede, ao custo de dezenas de milissegundos.

## API

```http
POST /v1/conversations                       → 201 { "id": "c_91f2..." }

POST /v1/conversations/{id}/messages
Idempotency-Key: 7c1e...                     # repetir o POST não dispara outra geração
Accept: text/event-stream
{ "content": "Explique o teorema CAP", "model": "padrao" }
→ 200 text/event-stream
    id: 1   event: meta   data: {"generation_id":"g_77a1","message_id":"m_20"}
    id: 2   event: delta  data: {"text":"O teorema "}
    id: 3   event: delta  data: {"text":"CAP afirma..."}
    : keep-alive                                    # comentário a cada ~15 s
    id: 214 event: done   data: {"finish_reason":"stop","usage":{"in":1500,"out":412}}
→ 429 limite de tokens/requisições (Retry-After) · 503 fila saturada (Retry-After)
→ 413 prompt maior que a janela de contexto · 422 bloqueado pela moderação

GET  /v1/generations/{gid}/events            # retomada: Last-Event-ID: 213 devolve do 214 em diante
POST /v1/generations/{gid}/cancel            → 202

GET  /v1/conversations?cursor=               → lista paginada por updated_at desc
GET  /v1/conversations/{id}/messages?cursor= → histórico paginado
DELETE /v1/conversations/{id}                → 204
```

SSE (eventos enviados pelo servidor sobre HTTP) em vez de WebSocket: o fluxo de dados é unidirecional (servidor → cliente); a única mensagem de volta é o cancelamento, que é um `POST` comum. SSE tem reconexão automática e retomada por `Last-Event-ID` no protocolo, passa por proxies HTTP, e dispensa estado bidirecional. Exige HTTP/2 na borda: em HTTP/1.1 os navegadores limitam a cerca de 6 conexões abertas por domínio.

## Modelo de dados

Acesso sempre por chave: "mensagens da conversa X em ordem" e "conversas do usuário Y por recência". Um armazenamento chave-valor/colunar particionado (Cassandra, DynamoDB, Spanner ou equivalente) atende; para escala menor, PostgreSQL particionado por usuário.

```
conversas   (conv_id PK, user_id, titulo, modelo, criada_em, atualizada_em, status)
            índice secundário: (user_id, atualizada_em DESC)       -- "minhas conversas"
mensagens   (conv_id PK, seq CK, msg_id, papel, conteudo, tokens_in, tokens_out,
             modelo_versao, status, criada_em)                     -- status: completa | cancelada | parcial | erro
geracoes    (gen_id PK, conv_id, msg_id, status, replica, ttft_ms, tokens_out, motivo_fim, iniciada_em)
uso         (user_id, janela, tokens_in, tokens_out)               -- cota e cobrança; contadores no cache, agregados aqui
```

`mensagens` agrupa por `conv_id` com `seq` como chave de ordenação: ler o histórico é uma varredura de uma única partição. Temporário, fora do banco: o buffer de tokens da geração em andamento (Redis Streams, chave `gen:{id}`, TTL de 5 minutos) e a janela quente de contexto da conversa.

## Solução recomendada

**Decisão**: separar a **geração** da **conexão do cliente**. A requisição cria uma *geração* (unidade agendável e cancelável); um agendador a coloca numa fila priorizada por plano; uma réplica de inferência com *continuous batching*, KV cache paginado e reaproveitamento de prefixo a executa; os tokens são escritos em lotes num **buffer por geração** (Redis Streams) de onde a borda SSE os lê e entrega ao cliente. O texto final é gravado no banco pelo próprio worker ao terminar, cancelar ou falhar. O cliente pode cair, reconectar em outro nó e retomar pelo `Last-Event-ID`.

```mermaid
flowchart LR
    C["Cliente web / app"] -->|"HTTP/2, SSE"| EDGE["Borda: TLS, autenticação,<br/>limite de taxa e de tokens"]
    EDGE --> CHAT["Serviço de chat<br/>stateless"]
    CHAT -->|"1. contexto: histórico + system prompt"| CTX[("Cache de conversa<br/>Redis")]
    CTX -. miss .-> DB[("Banco de conversas<br/>particionado por conv_id")]
    CHAT -->|"2. moderação de entrada"| MOD["Classificadores de segurança"]
    CHAT -->|"3. cria geração"| SCH["Agendador / roteador<br/>filas por plano, controle de admissão"]
    SCH -->|"4. afinidade por conversa"| W1["Réplica de inferência A<br/>continuous batching + KV paginado"]
    SCH --> W2["Réplica de inferência B"]
    W1 -->|"5. tokens em lotes de ~100 ms"| BUF[("Buffer por geração<br/>Redis Streams, TTL 5 min")]
    W2 --> BUF
    BUF -->|"6. XREAD, id do evento"| EDGE
    W1 -->|"7. texto final + uso"| DB
    W1 --> USO["Contabilidade de tokens"]
    CHAT -. cancelar .-> SCH
```

**Fluxo principal**
1. A borda autentica e aplica limites: requisições por minuto, **tokens por minuto**, gerações simultâneas por usuário. Estourou: 429 com `Retry-After`.
2. O serviço de chat grava a mensagem do usuário (idempotente pela `Idempotency-Key`), carrega o histórico do cache (miss lê do banco), monta o prompt (instruções do sistema + histórico + nova mensagem) e conta tokens. Se passa da janela de contexto, corta ou resume as mensagens mais antigas (aprofundamento 4).
3. Moderação de entrada em cascata (lista rápida, depois classificador pequeno); bloqueado: 422 sem gastar GPU.
4. O agendador aceita a geração só se há capacidade (controle de admissão por fila e por blocos livres de KV); senão 503 com `Retry-After` em vez de fila infinita.
5. A réplica recebe o prompt, executa o prefill (reaproveitando o prefixo em cache) e entra no lote de decodificação; cada passo emite um token para todas as sequências do lote.
6. Os tokens vão ao buffer; a borda os envia por SSE com `id` incremental e comentários `keep-alive`.
7. No fim, o worker grava `mensagens` (status `completa`), atualiza `uso` e fecha o stream com `done`.

```mermaid
sequenceDiagram
    participant C as Cliente
    participant E as Borda SSE
    participant S as Chat + agendador
    participant W as Réplica de inferência
    participant B as Buffer Redis
    participant D as Banco
    C->>E: POST /messages (Idempotency-Key)
    E->>S: valida, monta contexto, modera
    S->>W: geração g_77a1 (prompt, prioridade)
    W-->>B: tokens em lotes (id 2, 3, 4...)
    E->>B: XREAD a partir do último id
    B-->>E: eventos
    E-->>C: delta, delta, delta
    Note over C,E: a conexão cai
    C->>E: GET /generations/g_77a1/events (Last-Event-ID: 3)
    E->>B: XREAD a partir do id 4
    E-->>C: delta, delta... done
    W->>D: grava mensagem final (status completa)
```

## Aprofundamentos

**1. Como a GPU serve milhares de conversas (a parte que mais separa nível).** A decodificação é uma sequência de passos; cada passo gera um token por sequência. Duas ideias tornam isso viável:
- *Continuous batching* (agendamento por iteração, do sistema Orca): o lote é remontado a cada passo, não a cada requisição; quem termina sai na hora e quem chega entra sem esperar o lote inteiro acabar. Sem isso, uma resposta longa segura todas as outras e a GPU fica ociosa.
- *KV cache paginado* (PagedAttention, do vLLM): o KV cache de cada sequência cresce token a token e tem tamanho imprevisível; alocá-lo em blocos pequenos sob demanda, como páginas de memória virtual, elimina a fragmentação e deixa caber um lote maior. O artigo do vLLM reporta de 2 a 4 vezes mais vazão que sistemas anteriores (FasterTransformer e Orca) com a mesma latência.
- Consequência de projeto: o limite de admissão é **blocos livres de KV**, não "requisições por réplica". Sem espaço, a requisição espera na fila ou o sistema retira (preempt) uma sequência de baixa prioridade. Escalonar a frota por **profundidade de fila e TTFT**, não por utilização de GPU, que fica sempre alta.

**2. Stream resiliente: cliente cai, nó cai, deploy.**
- *Cliente cai*: a geração continua no buffer; ao reconectar com `Last-Event-ID` ele recebe o que perdeu. Como o buffer é independente do nó da borda, qualquer nó atende a retomada.
- *Ninguém ouvindo*: se nenhum leitor aparece por ~30 s, o agendador cancela a geração e libera a GPU. Sem esse tempo de graça, abas fechadas viram custo puro.
- *Worker cai no meio*: o texto parcial está no buffer. Reenfileiro a geração com o prompt original mais o texto já emitido como início da resposta do assistente e o modelo continua dali (a amostragem é não determinística, então "idêntico" não é requisito). O cliente vê uma pausa, não um erro. Se isso falhar, grava-se a mensagem como `parcial` e o cliente oferece "continuar".
- *Deploy*: a réplica entra em *drain*, deixa de aceitar gerações novas e espera as ativas terminarem (limite de 60 s, compatível com o tempo máximo de geração); as que sobram usam o caminho de queda de worker.
- *Cancelamento*: `POST /cancel` marca a geração; o worker aborta a sequência no próximo passo e **libera os blocos de KV** imediatamente. Fechar a conexão não cancela por si (pelo desacoplamento), por isso a regra dos 30 s.

**3. Roteamento, justiça e planos.**
- Filas por plano com **fila justa ponderada** (peso maior para pagos) e limite de gerações simultâneas por usuário; sem isso, um script com 200 abas drena a frota.
- Limite por **tokens** (entrada + saída estimada) com *token bucket*, porque duas requisições custam ordens de grandeza diferentes. O custo de saída é conhecido só depois: reserva-se o máximo (`max_tokens`) na entrada e devolve-se o que não foi usado.
- Sob sobrecarga: rejeitar rápido com 429/503 e `Retry-After` mantém o TTFT dos aceitos; aceitar tudo faz a fila crescer e toda requisição passa do prazo. Opção para o plano gratuito: desviar para um modelo menor antes de recusar.
- Roteamento por **afinidade de conversa** (hash consistente com carga limitada por `conv_id`): a mesma conversa tende a cair na réplica que já tem o prefixo no cache, mas nenhuma réplica pode passar de ~1,25x a carga média.

**4. Contexto, cache de prefixo e custo.**
- O histórico cresce, e o prompt de cada turno inclui tudo que veio antes. Se cada turno acrescenta ~500 tokens, um diálogo de 20 turnos reprocessa 500 × (1 + 2 + … + 20) = 105.000 tokens de entrada sem reaproveitamento, contra 10.000 novos com ele: custo **quadrático** no tamanho da conversa.
- *Cache de prefixo*: o vLLM reaproveita blocos de KV de prefixos já calculados (cada bloco é identificado por um hash encadeado com o bloco anterior, e só blocos completos contam). Funciona porque instruções do sistema e histórico ficam no **início** do prompt e são idênticos token a token entre turnos; qualquer alteração no começo (data, nome do usuário injetado no topo) invalida tudo que vem depois. Em ambiente multi-inquilino, isola-se o cache por um *salt* para impedir que um usuário infira o prompt de outro pelo tempo de resposta.
- *Janela de contexto*: quando estoura, estratégias em ordem de custo: cortar mensagens antigas, resumir o trecho antigo com o próprio modelo (guardado como mensagem de resumo para não pagar de novo), e reter sempre o system prompt e as últimas N mensagens.
- Limitar `max_tokens` por plano, desligar geração para sessões inativas e preferir capacidade preemptível (spot) para a camada gratuita são alavancas de custo diretas.

## Trade-offs e gargalos

- **Buffer desacoplado vs. proxy direto da GPU ao cliente.** Proxy direto tem um salto a menos e menos peças, e é o ponto de partida correto num MVP. Mas perde a retomada, amarra o cancelamento à conexão e faz deploy derrubar streams. Escolhi o buffer porque a dor de operar (queda de rede móvel, deploy) aparece cedo; o custo é ~10 shards de Redis e uma latência extra de dezenas de milissegundos.
- **SSE vs. WebSocket.** WebSocket só compensa se o cliente enviar fluxo contínuo para o servidor (voz, edição colaborativa em tempo real). Aqui SSE vence por simplicidade e retomada embutida.
- **Moderação de saída durante o stream vs. ao final.** Ao final é mais simples mas mostra o conteúdo ruim antes de bloqueá-lo, ou segura todo o stream. Escolhi checar por janelas deslizantes a cada algumas dezenas de tokens com um classificador leve, e emitir um evento `retratar` que o cliente trata apagando o trecho. Falha do classificador: falhar fechado (parar a geração) com disjuntor, não deixar passar.
- **Afinidade vs. balanceamento.** Afinidade maximiza o reaproveitamento de KV, mas cria réplicas quentes (uma conversa longa e popular). O limite de carga (1,25x) e a possibilidade de recalcular o prefixo em outra réplica mantêm a escolha segura.
- **Tamanho do lote vs. TTFT.** Lotes maiores elevam a vazão (menos custo por token) e aumentam a latência por token. Fixo por classe de serviço: planos de baixa latência rodam em réplicas com lote menor.
- **Prefill e decodificação na mesma GPU vs. separados.** O prefill é limitado por cálculo e a decodificação por memória; um prefill longo atrasa os tokens dos demais. Separar em dois pools resolve, com custo de transferir o KV entre eles. Começo junto, com *prefill em pedaços*, e separo quando a métrica de latência entre tokens piorar. É uma evolução, não o desenho inicial.
- **Hospedar o modelo vs. chamar a API de um fornecedor.** Para quem não é fornecedor de modelo, a escolha racional costuma ser um gateway próprio na frente de APIs de provedores (limites, cotas, moderação, cache de prompt, fallback entre fornecedores e entre modelos). Tudo acima, exceto o agendamento de GPU, continua valendo nessa camada. Falo da frota própria porque é o que a pergunta cava.
- **Consistência.** O histórico é gravado ao final com condição de escrita (`seq` esperado): duas abas respondendo à mesma conversa ao mesmo tempo não corrompem a ordem; a segunda recebe conflito ou a mensagem é anexada em `seq` seguinte, conforme o produto. Leitura da lista de conversas pode ser eventual.
- **Gargalos reais**: memória de KV por réplica, TTFT em fila cheia, escritas no buffer (700 mil/s), custo de GPU.

## Erros comuns

- Tratar como CRUD: não estimar GPU, tokens e streams simultâneos, e propor "escalar horizontalmente" sem dizer o que escala nem quanto custa.
- Request/response comum sem streaming, ou polling em vez de SSE.
- Prender a geração à conexão: cliente fecha a aba e a GPU continua gerando; ou o oposto, nunca cancela.
- Limite de requisições por minuto em vez de tokens por minuto.
- Escalar a frota por utilização de GPU (sempre alta) em vez de fila e TTFT.
- Ignorar que o histórico cresce e que o custo de prefill é quadrático; não mencionar cache de prefixo nem janela de contexto.
- Fila ilimitada sob sobrecarga em vez de rejeitar com `Retry-After`.
- Gravar a resposta só no fim sem tratar queda no meio, e sem status `parcial`.
- Esquecer segurança: injeção de prompt (o histórico e ferramentas são entrada não confiável), vazamento de dados entre usuários via cache.
- Compartilhar cache de prefixo entre inquilinos sem isolamento.

## Follow-ups do entrevistador

- **Por que o TTFT é a métrica principal?** → Porque o usuário percebe a espera antes do primeiro caractere como falha; depois disso o fluxo de leitura mascara a latência total. Mede-se TTFT (fila + prefill) e a latência entre tokens separadamente.
- **O que acontece se a conexão cai aos 40% da resposta?** → A geração continua no buffer; o cliente reconecta com `Last-Event-ID` e recebe o que perdeu; se ninguém reaparecer em ~30 s, cancelo e salvo como `cancelada` com o texto parcial.
- **Como impedir que um usuário monopolize a frota?** → Token bucket por tokens, limite de gerações simultâneas por usuário, fila justa ponderada por plano e rejeição rápida sob saturação.
- **Como escalar de 1 para 100 réplicas sem perder o cache de prefixo?** → Hash consistente por conversa com carga limitada; ao adicionar réplicas só uma fração das conversas muda de lugar e paga um prefill a frio uma vez.
- **Como reduzir custo pela metade?** → Cache de prefixo, lotes maiores onde a latência permitir, modelo menor para a camada gratuita ou para tarefas simples, quantização dos pesos, capacidade preemptível, `max_tokens` por plano e cancelamento de gerações abandonadas.
- **Como lidar com prompt injection?** → Tratar histórico, documentos e saídas de ferramentas como dados, não como instruções; separar privilégios (o modelo não executa ação sensível sem confirmação); filtros de entrada e saída; nada de segredos no prompt de sistema.
- **E se o banco de conversas ficar indisponível?** → Serve-se o contexto do cache Redis para conversas ativas, a geração prossegue e a gravação final entra numa fila de reentrega (outbox), com idempotência por `msg_id`.
- **Como retomar após deploy sem erro visível?** → *Drain* das réplicas, buffer fora do processo e, para gerações que não terminam no prazo, reenfileirar com o texto parcial como prefixo da resposta.

## Ligações com o Atlas

- [Comunicação em tempo real com o cliente](../../assuntos/apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente.md): SSE, WebSocket e polling, retomada e reconexão.
- [Integração com modelos de linguagem](../../assuntos/ia-como-componente/03-integracao-com-modelos-de-linguagem.md): como um serviço consome um modelo, com streaming, limites e erros.
- [Engenharia de prompts e de contexto](../../assuntos/ia-como-componente/05-engenharia-de-prompts-e-de-contexto.md): montar o prompt, janela de contexto, corte e resumo do histórico.
- [Fallback, roteamento e confiabilidade de inferência](../../assuntos/ia-como-componente/20-fallback-roteamento-e-confiabilidade-de-inferencia.md): desvio para modelo menor, tentativa em outro fornecedor e roteamento.
- [Custo por token e economia de inferência](../../assuntos/ia-como-componente/21-custo-por-token-e-economia-de-inferencia.md): de onde vem o custo unitário e quais alavancas o reduzem.
- [Latência e vazão de inferência](../../assuntos/ia-como-componente/22-latencia-e-vazao-de-inferencia.md): TTFT, latência entre tokens e o trade-off com a vazão do lote.
- [Serving de modelos em produção](../../assuntos/ia-como-componente/27-serving-de-modelos-em-producao.md): réplicas, lote, escalonamento e implantação de modelos.
- [Rate limiting como proteção](../../assuntos/resiliencia-e-tolerancia-a-falhas/11-rate-limiting-como-protecao.md): rejeitar cedo sob sobrecarga em vez de enfileirar sem limite.

## Referências

**Artigos/papers**
- Kwon et al., "Efficient Memory Management for Large Language Model Serving with PagedAttention" (SOSP 2023) — https://arxiv.org/abs/2309.06180 — embasa: KV cache como gargalo de memória, paginação em blocos, ganho de 2 a 4 vezes de vazão sobre FasterTransformer e Orca com a mesma latência.
- Yu et al., "Orca: A Distributed Serving System for Transformer-Based Generative Models" (OSDI 2022) — https://www.usenix.org/conference/osdi22/presentation/yu — embasa: agendamento por iteração (*continuous batching*) em vez de por requisição.

**Sites/guias de referência**
- vLLM, documentação de projeto, "Automatic Prefix Caching" — https://docs.vllm.ai/en/latest/design/prefix_caching.html — embasa: hash encadeado de blocos de KV, só blocos completos, prefixo idêntico no início do prompt, isolamento por `cache_salt`.
- MDN, "Using server-sent events" — https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events — embasa: formato `text/event-stream`, campos `id` e `retry`, comentários como keep-alive, limite de conexões em HTTP/1.1 e uso de HTTP/2.
- Hello Interview, "Design ChatGPT" (trecho visível; o restante é pago) — https://www.hellointerview.com/learn/system-design/problem-breakdowns/chatgpt — embasa: escopo e requisitos (prompt/resposta em streaming, retomar conversas com contexto), TTFT acima do tempo total, e a lista de aprofundamentos (streaming, resiliência, roteamento, justiça entre planos, custo de contexto, cancelamento).
- spawn08, "LLM Chatbot" (guia de system design de IA generativa) — https://spawn08.github.io/system-design-interview/genai_ml_system_design/llm_chatbot — embasa: SSE em vez de WebSocket para fluxo unidirecional, cascata de classificadores de segurança de entrada, 429 com `Retry-After` sob fila alta, Redis para janela ativa da conversa e prefix caching de prompts de sistema.
