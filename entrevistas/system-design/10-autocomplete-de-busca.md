---
categoria: system-design
slug: autocomplete-de-busca
titulo: "Projete um autocomplete de busca (typeahead)"
dificuldade: pleno
frequencia: alta
atlas: [componentes-comuns-de-produto/06-fundamentos-de-busca-textual, componentes-comuns-de-produto/09-recursos-de-experiencia-de-busca, componentes-comuns-de-produto/08-sincronizacao-e-reindexacao-do-indice, escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache, escalabilidade-e-performance/21-cache-http, escalabilidade-e-performance/22-cdn, banco-de-dados/18-sharding, engenharia-de-dados-e-analitica/11-janelas-watermarks-e-dados-atrasados]
---

# Projete um autocomplete de busca (typeahead)

## Pergunta

Projete o recurso que, enquanto o usuário digita na caixa de busca de um site grande, mostra as 5 consultas mais prováveis que começam com o que já foi digitado (digitou `bol`, aparecem `bolsa`, `bolo de cenoura`, ...). A resposta precisa chegar antes da próxima tecla, para a lista acompanhar o texto sem "tremer". Cabe em 45 minutos porque mistura uma estrutura de dados (trie com top-k), um pipeline de dados (logs → pontuação → índice), cache em várias camadas e uma decisão de frescor versus custo.

## Esclarecimentos

Perguntas que valem fazer antes de desenhar, e as respostas que vou assumir:

**Requisitos funcionais**
- Dado um prefixo, devolver até **5 sugestões**, ordenadas por popularidade recente.
- Casamento apenas por **prefixo do início da consulta** (`bol` encontra `bolsa`, não `sacola de bolsa`); acento e caixa são ignorados na comparação (`acai` encontra `açaí`).
- Remover sugestões ofensivas, perigosas ou com dado pessoal.
- Consultas novas e populares devem aparecer sem esperar horas (quando virarem tendência).

**Requisitos não funcionais**
- Latência no servidor de **p99 abaixo de 20 ms**; a meta de ponta a ponta é abaixo de 100 ms, que é o limite a partir do qual o usuário percebe a lista atrasada.
- Disponibilidade alta (99,99%): se o autocomplete cair, a busca normal continua funcionando; é degradação, não falha.
- Frescor: uma consulta nova relevante pode levar até **2 horas** para aparecer; consulta em explosão (tendência) em poucos minutos.
- Leitura domina absolutamente; a escrita é feita em lote, fora do caminho de leitura.

**Fora de escopo**: correção ortográfica, busca no meio da frase com tolerância a erro de digitação, personalização por usuário (cito como extensão), resultados de produtos e entidades (o autocomplete de catálogo é outra variante, mais próxima de um índice de busca textual), multi-idioma além de português do Brasil.

## Estimativas

Premissas minhas: 50 milhões de usuários ativos por dia, 8 buscas por usuário por dia, consulta média de 20 caracteres.

- **Buscas**: 50 M × 8 = 400 M/dia / 86.400 ≈ **4.630 buscas/s** na média.
- **Requisições de sugestão**: se cada tecla gerasse uma chamada, seriam ~20 por busca. Com **debounce** de 150 ms no cliente (só dispara quando o usuário faz uma pausa), assumo ~5 por busca: 400 M × 5 = 2 bilhões/dia ≈ **23.000/s** na média, **~70.000/s no pico** (3x). Sem debounce seria o quádruplo: é a otimização mais barata do sistema.
- **Absorção na borda**: prefixos curtos são poucos (26 letras e 26² = 676 pares de letras), então cache do navegador e CDN absorvem boa parte. Assumo 60% de acerto, o que deixa **~28.000/s** no pico chegando aos servidores de sugestão (70.000 × 0,4).
- **Capacidade dos servidores**: com a lista pré-computada em memória, uma consulta é uma caminhada pelo prefixo mais a leitura de uma lista de 5; assumo 10.000 requisições/s por instância com folga. Pico de 28.000/s → 3 instâncias; ponho **6** (duas por zona de disponibilidade, N+1).
- **Corpus**: após filtros, **~50 milhões de consultas distintas** retidas, ~25 B de texto médio = **1,25 GB** de texto.
- **Trie**: uma trie ingênua teria um nó por caractere (até ~1,25 bilhão); comprimindo caminhos sem bifurcação (trie radix) ficam cerca de 2 nós por consulta, **~100 milhões de nós**. Com ~100 B por nó (5 ids de consulta de 4 B = 20 B, mais rótulo, filhos e ponteiros): **~10 GB**, mais 1,25 GB da tabela de textos. **~12 GB cabem na memória de uma máquina**, e cada servidor tem a cópia completa; por ora não precisa de shard.
- **Logs de busca**: 400 M × ~100 B = **40 GB/dia**; ~1,7 GB por hora de dados novos para o lote horário.
- **Atualização por busca (a alternativa que descarto)**: cada busca teria de atualizar a lista top-5 de todos os prefixos dela, até ~20 listas: 4.630 × 20 ≈ **93.000 atualizações/s** de escrita concorrente sobre as mesmas listas, com travas. Não compensa para um ganho de frescor que o usuário não percebe.
- **Resposta**: ~300 B (JSON com 5 textos); 70.000/s × 300 B ≈ 21 MB/s no pico. Rede não é gargalo.

## API

```http
GET /v1/sugestoes?q=bol&limite=5&idioma=pt-BR
→ 200 { "q": "bol",
        "sugestoes": [ { "texto": "bolsa" }, { "texto": "bolo de cenoura" }, { "texto": "bola de futebol" },
                       { "texto": "bolsa feminina" }, { "texto": "bolsa térmica" } ],
        "versao": "2026-12-07T10" }
Cache-Control: public, max-age=300, s-maxage=900     # navegador 5 min, CDN 15 min
→ 200 com lista vazia se não há sugestão · 400 se q > 50 caracteres ou vazio
```

A resposta é **igual para todos os usuários com o mesmo prefixo** (sem personalização), e é isso que permite cache compartilhado na CDN. O prefixo é normalizado (minúsculas, sem acento, espaços colapsados) antes de virar chave de cache, para `Bol`, `bol` e ` bol` serem a mesma entrada.

```http
# Administração e operação (internas)
POST   /v1/admin/bloqueios   { "texto": "...", "motivo": "denuncia" }   → entra na lista de bloqueio em segundos
DELETE /v1/admin/bloqueios/{id}
GET    /v1/admin/versao-do-indice                                         → versão carregada por instância
```

## Modelo de dados

Sem banco no caminho de leitura. Os dados vivem em três lugares com papéis diferentes:

```
-- Registro bruto (fora do caminho quente), no log de eventos e no armazenamento de objetos, em lotes horários
evento_busca      (ts, consulta_normalizada, usuario_hash, idioma, regiao)       -- ~100 B

-- Agregado calculado no lote (tabela no armazém de dados)
consulta          (consulta_id PK, texto_exibicao, chave_normalizada, score, usuarios_distintos, bloqueada, atualizada_em)

-- Artefato servido (somente leitura, versionado, no armazenamento de objetos)
indice_trie       (versao, particao, arquivo, checksum)   -- nó: rótulo, filhos, top-5 como lista de consulta_id
                                                           -- tabela de textos: consulta_id → texto (guardado uma vez)

-- Sobreposição de tendência (estado pequeno e volátil, no cache em memória compartilhado)
tendencia:{idioma} (conjunto ordenado: consulta → score recente)            -- alguns milhares de itens
bloqueio:{idioma}  (conjunto: consulta/padrão bloqueado)
```

Cada nó guarda **ids**, não o texto, das 5 melhores consultas do seu subtree; o texto fica uma vez na tabela de consultas. Sem isso, a mesma frase seria copiada em todos os nós de prefixo dela.

## Solução recomendada

**Decisão**: um **índice trie radix em memória, construído offline por lote horário, com as 5 melhores consultas pré-calculadas em cada nó**, servido por instâncias idênticas e somente leitura, que carregam a versão nova em segundo plano e a **trocam atomicamente** (um único ponteiro). A pontuação usa **decaimento exponencial** da contagem por hora. Uma **sobreposição de tendência** gerada por processamento de fluxo (alguns milhares de consultas, no cache em memória) é mesclada no pedido para dar frescor em minutos. Bloqueios entram em tempo de execução. **Debounce, cache do navegador e CDN** retiram a maior parte do tráfego antes de chegar ao servidor.

```mermaid
flowchart LR
    U["Navegador<br/>debounce 150 ms, cancela pedido antigo,<br/>cache local"] --> CDN["CDN<br/>s-maxage 15 min,<br/>prefixos curtos quase todos aqui"]
    CDN --> LB["Balanceador"]
    LB --> S1["Servidor de sugestão<br/>trie radix em memória"]
    LB --> S2["Servidor de sugestão"]
    S1 --> TR[("Cache em memória<br/>tendência e bloqueios")]
    S2 --> TR
    SRCH["Serviço de busca"] -->|"evento por busca, amostrado e anonimizado"| K[["Log de eventos"]]
    K --> RAW[("Lotes horários<br/>armazenamento de objetos")]
    RAW --> AGG["Job de agregação e pontuação<br/>decaimento, filtros, usuários distintos"]
    AGG --> BUILD["Construtor da trie<br/>top-5 por nó, de baixo para cima"]
    BUILD --> SNAP[("Snapshots versionados<br/>armazenamento de objetos")]
    SNAP -->|"carrega em segundo plano<br/>troca atômica"| S1
    SNAP --> S2
    K --> STR["Job de fluxo<br/>janela deslizante de 10 min"]
    STR -->|"consultas em alta"| TR
    OPS["Operação e moderação"] -->|"bloqueio imediato"| TR
```

**Fluxo de leitura**
1. O usuário digita; o cliente espera 150 ms sem nova tecla, **cancela** qualquer requisição pendente e chama `GET /v1/sugestoes?q=…`. Respostas que chegam para um prefixo que já não é o atual são ignoradas.
2. O navegador consulta o próprio cache (5 min); se não tem, a CDN; se não tem, o servidor de sugestão.
3. O servidor normaliza o prefixo (limita a 50 caracteres), caminha na trie até o nó do prefixo e lê a lista top-5 já pronta: custo proporcional ao tamanho do prefixo, **não** ao número de consultas que começam com ele.
4. Mescla com a sobreposição de tendência (consultas em alta que casam com o prefixo), remove as da lista de bloqueio, mantém 5 e responde.
5. Se a trie ainda não carregou ou o cache de tendência cai, o servidor responde só com o que tem: autocomplete degradado, busca intacta.

**Fluxo de escrita (offline, a cada hora)**
1. O serviço de busca publica um evento por busca (amostrado se necessário, com identificador de usuário em hash). Os eventos viram arquivos horários.
2. O job agrega por consulta: `score = score × decaimento + contagem_da_hora`, com decaimento por hora de **0,9959** (meia-vida de 7 dias: 0,9959¹⁶⁸ ≈ 0,5). Uma única pontuação corrente por consulta, sem guardar histórico por hora. Exemplo: 100.000 buscas de quatro semanas atrás valem 100.000 × 0,5⁴ = 6.250 hoje.
3. Filtros: mínimo de **usuários distintos** (descarta consulta feita por uma só pessoa, que é ruído, bot ou vazamento de dado pessoal), lista de bloqueio, padrões de e-mail e telefone.
4. O construtor monta a trie e calcula o top-5 **de baixo para cima**: o top-5 de um nó é a fusão do top-5 de cada filho com a própria consulta do nó. Grava o snapshot versionado com checksum e mantém as últimas versões para reversão.
5. Cada servidor baixa a versão nova, valida o checksum, constrói em memória ao lado da antiga e troca o ponteiro com uma operação atômica; as leituras em curso terminam na versão velha, sem trava.

## Aprofundamentos

**1. Estrutura de dados: por que pré-calcular o top-k.** Uma trie sozinha acha o nó do prefixo em O(p), mas ainda é preciso percorrer o subtree inteiro (`c` consultas) e ordenar: O(p + c + c log c). O prefixo `s` casa com milhões de consultas, então não serve. Guardar o top-5 em cada nó troca memória por tempo: a leitura vira O(p). Limitar o prefixo a 50 caracteres e `k` a 5 mantém o custo extra pequeno (20 B por nó, na conta acima). Um índice B-tree no banco, ordenado alfabeticamente e não por popularidade, também obrigaria a achar todas as correspondências e ordenar na hora.

**2. Frescor versus custo (por que lote horário e não tempo real).** Atualizar listas a cada busca (≈93.000 atualizações/s sobre listas compartilhadas) exige travas, e o topo das sugestões muda devagar: o usuário não percebe uma hora de atraso. O lote horário constrói tudo fora do caminho de leitura, é reproduzível (mesma entrada, mesma trie), permite reversão e deixa o servidor sem escrita. O orçamento de frescor soma: até 60 min esperando a janela horária + ~10 min de construção e carga + 15 min de `s-maxage` na CDN ≈ **85 min**, dentro de 2 h. Para o que não pode esperar (um evento noticiado agora), a **sobreposição de tendência**: um job de fluxo em janela deslizante de 10 minutos detecta consultas cuja taxa explodiu em relação à normal **e** vêm de muitos usuários distintos, publica uma lista pequena no cache em memória, e cada servidor a mescla no pedido. Passa pelos mesmos filtros: se não, vira vetor de spam.

**3. Cache em camadas e chaves quentes.** Camadas: cliente (debounce, cancelamento, descarte de respostas velhas) → navegador (`max-age` de 5 min) → CDN (`s-maxage` de 15 min) → servidor com a lista em memória. Os prefixos mais quentes são exatamente os mais curtos e são pouquíssimos (26 + 676), então a CDN resolve a chave quente por construção. Bloqueio urgente (sugestão denunciada): entra na lista de bloqueio em tempo de execução e propaga a todos os servidores em segundos; o prefixo correspondente é purgado da CDN; o item some definitivamente na próxima construção da trie.

**4. Crescimento: sharding e multi-região.** Enquanto a trie couber na memória de uma máquina (hoje ~12 GB), cada servidor mantém a **cópia completa**, e escalar é só adicionar instâncias: não há sincronização entre elas, todas carregam o mesmo snapshot. Se o índice passar de algumas dezenas de GB (muito mais consultas, vários idiomas), **particiono por faixa de prefixo** (não por primeira letra fixa, nem por hash do prefixo, que espalharia prefixos vizinhos e obrigaria consultar vários shards). As faixas são ajustadas pela carga real (uma faixa só para `s`, outra para `u` a `z`), o mapa de shards vive no armazenamento de objetos junto do snapshot e as réplicas de cada faixa carregam o mesmo arquivo. Idioma e região: uma trie por idioma/região, e o roteamento escolhe pela chave de cache.

## Trade-offs e gargalos

- **Trie em memória vs chave-valor por prefixo (Redis ou similar).** Guardar cada prefixo como chave com a lista de 5 é simples e dispensa servidor especializado; basta para escala moderada. Duplica os textos entre prefixos, depende de uma rede de ida e volta por pedido e a atualização das listas continua sendo o problema. Escolhi trie em memória porque o índice é pequeno, somente leitura e sem dependência de rede; cairia para chave-valor se a equipe não pudesse operar um serviço novo.
- **Trie vs motor de busca textual (índice invertido com n-gramas de borda).** Motores de busca oferecem campo "buscar enquanto digita" com prefixos indexados por n-gramas de borda e sub-campos de combinação de palavras, e permitem casar palavras em qualquer posição, ordenar por relevância textual e tolerar erro. Para **sugerir consultas populares** (e não documentos), a trie é mais barata e mais rápida; para **autocomplete de catálogo** (produtos, pessoas, endereços), com filtros e permissão, o motor de busca é a escolha natural, porque a lista vem do conteúdo e não do histórico de busca. O custo é o tamanho do índice, que cresce com os n-gramas.
- **Lote horário vs tempo real.** Lote é simples, barato e reproduzível, ao custo de frescor; a sobreposição de tendência cobre o caso que importa. Tempo real completo só se o produto pagar por isso (notícias, eventos ao vivo).
- **Sem personalização vs com.** Resposta igual para todos permite CDN e cache compartilhado (é o que sustenta os 60% de acerto na borda). Personalizar (histórico do usuário) obriga a mesclar no servidor ou no cliente uma pequena lista privada de buscas recentes por cima da lista pública, sem quebrar o cache compartilhado.
- **Frescor da CDN vs bloqueio.** Cache de 15 min atrasa a remoção de uma sugestão problemática; compenso com purga explícita dos prefixos afetados e com a lista de bloqueio no servidor.
- **Privacidade.** Consulta digitada pode conter dado pessoal. Mitigo guardando o usuário em hash, exigindo mínimo de usuários distintos, filtrando padrões (e-mail, telefone, documento) e não oferecendo sugestões de consultas raras.
- **Gargalos reais**: o job de construção (precisa terminar bem antes da hora seguinte; monitorar duração e idade do snapshot servido), a carga simultânea da trie nova em todas as instâncias (escalonar para não saturar o armazenamento de objetos) e a cauda de latência por coleta de lixo se a trie for feita com milhões de objetos pequenos (representar em arrays compactos).

## Erros comuns

- Consultar o banco com `LIKE 'bol%'` a cada tecla.
- Montar a lista de sugestão percorrendo o subtree da trie na hora, sem pré-calcular o top-k.
- Atualizar a trie a cada busca no caminho de leitura, com travas.
- Não usar debounce, cancelamento de requisição e descarte de resposta atrasada no cliente (o tráfego sobe quatro vezes e a lista pisca com resultados fora de ordem).
- Ranking por contagem acumulada de sempre, sem decaimento: consulta de dez anos atrás domina.
- Esquecer filtragem de conteúdo ofensivo, dado pessoal e manipulação por bot (um autocomplete ruim vira notícia).
- Fazer shard por primeira letra fixa sem olhar a distribuição real (`s` e `a` pesam muito mais que `x`).
- Tratar falha do autocomplete como falha da busca, em vez de degradar com elegância.
- Esquecer normalização (acento, caixa, espaços), que multiplica as chaves de cache sem necessidade.
- Prometer tempo real sem apresentar o custo.

## Follow-ups do entrevistador

- **Por que não atualizar a trie a cada busca?** → Seriam ~93.000 atualizações por segundo sobre listas compartilhadas, com travas, para um ganho de frescor que o usuário não percebe; o lote horário com troca atômica dá leitura sem trava e reversão.
- **Como uma consulta em alta (notícia de última hora) aparece em minutos?** → Job de fluxo em janela de 10 minutos identifica explosão de taxa com muitos usuários distintos e publica uma lista curta no cache em memória, que o servidor mescla ao resultado da trie.
- **Como remover uma sugestão ofensiva agora?** → Entra na lista de bloqueio em tempo de execução (segundos, todos os servidores), o prefixo é purgado da CDN e a próxima construção da trie já a exclui.
- **O que fazer quando a trie não cabe em uma máquina?** → Particionar por faixas de prefixo balanceadas pela carga, com mapa de shards versionado e réplicas carregando o mesmo snapshot; um agregador roteia pelo prefixo.
- **Como lidar com um prefixo muito quente (a primeira letra de uma consulta viral)?** → São 26 prefixos de uma letra e 676 de duas: CDN e cache do navegador absorvem quase tudo, e cada instância tem cópia local, então não há chave quente única.
- **E se um servidor carrega um snapshot corrompido?** → Checksum na carga, a troca só acontece depois de validar; o servidor mantém a versão anterior e o alerta de "versão servida" mostra instâncias atrasadas; reversão é trocar o ponteiro para a versão anterior.
- **Como personalizar sem perder o cache?** → Resposta pública cacheada mais uma lista pequena de buscas recentes do usuário, guardada no cliente e mesclada na tela.
- **Como evitar que bots manipulem o ranking?** → Mínimo de usuários distintos por consulta, limite por usuário e identificador de sessão na contagem, e filtro de padrões antes do cálculo de pontuação.

## Ligações com o Atlas

- [Fundamentos de busca textual](../../assuntos/componentes-comuns-de-produto/06-fundamentos-de-busca-textual.md): prefixos, n-gramas e índices invertidos, alternativa à trie.
- [Recursos de experiência de busca](../../assuntos/componentes-comuns-de-produto/09-recursos-de-experiencia-de-busca.md): sugestões, correção e debounce na interface de busca.
- [Sincronização e reindexação do índice](../../assuntos/componentes-comuns-de-produto/08-sincronizacao-e-reindexacao-do-indice.md): reconstruir o índice em lote e trocar a versão sem parar a leitura.
- [Fundamentos e camadas de cache](../../assuntos/escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache.md): camadas de cache entre o navegador e o servidor.
- [Cache HTTP](../../assuntos/escalabilidade-e-performance/21-cache-http.md): `max-age` e `s-maxage` da resposta de sugestão.
- [CDN](../../assuntos/escalabilidade-e-performance/22-cdn.md): absorção de prefixos curtos e purga de sugestão bloqueada.
- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): partição por faixa e equilíbrio de carga entre shards.
- [Janelas, watermarks e dados atrasados](../../assuntos/engenharia-de-dados-e-analitica/11-janelas-watermarks-e-dados-atrasados.md): janela deslizante do job de tendência.

## Referências

**Blogs**
- Facebook Engineering, "The Life of a Typeahead Query" — https://engineering.fb.com/2010/05/17/web/the-life-of-a-typeahead-query/ — embasa: limite de ~100 ms para a lista não "tremer", cache no navegador, agregador que consulta serviços de folha com casamento por prefixo em paralelo e mescla, "respostas tardias são respostas erradas".

**Sites/guias de referência**
- Alex Xu, *System Design Interview*, cap. 13 "Design a Search Autocomplete System" (notas de leitura do Toronto Study Group) — https://torontostudygroup.github.io/study-notes/notes/system-design-interview/ch13 — embasa: trie com top-k por nó, custo da versão ingênua, serviço de coleta de dados e serviço de consulta, reconstrução periódica em vez de atualização por busca, partição por faixa de prefixo.
- AlgoMaster, "Design Search Autocomplete System" — https://algomaster.io/learn/system-design-interviews/design-search-autocomplete-system — embasa: debounce e estimativas por requisição, trie radix e tamanho, pontuação com decaimento, troca atômica da trie, mínimo de usuários distintos, tendência por janela deslizante, `max-age` e `s-maxage`, partição por faixa de prefixo.
- Danniel (danniel1205), "Auto-complete service" (notas de system design) — https://github.com/danniel1205/tech-notes/blob/master/system-design/topics/auto-complete-service/readme.md — embasa: custo O(L) + O(N) + O(K log K) da busca sem pré-cálculo, top-k por nó com tamanho de prefixo limitado, alternativa com conjuntos ordenados em Redis, debounce no cliente.
- Elastic, documentação do campo `search_as_you_type` — https://www.elastic.co/docs/reference/elasticsearch/mapping-reference/search-as-you-type — embasa: alternativa por motor de busca (sub-campos de combinação de palavras e n-gramas de borda, casamento de prefixo e infixo).
