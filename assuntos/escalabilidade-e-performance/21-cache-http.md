---
assunto: escalabilidade-e-performance
topico: cache-http
resumo: Como caches HTTP (navegador, proxy, borda) decidem armazenar, reutilizar, revalidar e servir resposta obsoleta, e como escolher diretivas, validadores e variação para conteúdo versionado, dinâmico público, personalizado e respostas de API sem vazar dado entre usuários.
quando_ler: ao definir cabeçalhos de cache de uma rota ou de um conjunto de arquivos estáticos, ao diagnosticar resposta velha ou taxa de acerto baixa em navegador, proxy ou borda, ao decidir se uma resposta personalizada ou de API pode passar por cache compartilhado, ou ao revisar configuração de cache herdada.
relacionados: [escalabilidade-e-performance/10-reducao-de-trabalho-no-caminho-da-requisicao, escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache, escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/22-cdn, apis-e-contratos, arquitetura-de-clientes, seguranca-por-design, observabilidade-e-operacao]
---
# Cache HTTP: semântica e controle

## Conceitos

**Cache HTTP** é qualquer componente que guarda respostas HTTP e as reutiliza para requisições futuras, obedecendo regras do protocolo, não regras do desenvolvedor da aplicação. A origem controla o comportamento apenas por **cabeçalhos da resposta**; ela não consegue apagar uma cópia já guardada em cache que não administra. Por isso a decisão de cabeçalho é, na prática, irreversível até a cópia expirar: o desenho precisa prever como o conteúdo muda **antes** de publicá-lo.

**Tipos de cache**

- **Privado**: serve um único usuário (o do navegador ou cliente HTTP). Pode guardar resposta personalizada.
- **Compartilhado**: serve vários usuários (proxy intermediário, proxy reverso, borda de distribuição). Só pode guardar resposta que seja segura para todos.
- **Gerenciado**: cache compartilhado que a organização implanta e configura (proxy reverso, rede de entrega de conteúdo). Pode ter regras próprias que sobrescrevem cabeçalhos; ver [22-cdn](./22-cdn.md). Caches de proxy fora do controle da organização (provedor de acesso, rede corporativa) seguem só o protocolo.

**Fresco e obsoleto.** Uma resposta guardada é *fresca* enquanto `tempo_de_vida_de_frescor > idade_atual`. Fresca: pode ser servida sem contato com a origem. Obsoleta (*stale*): só pode ser servida após **validação** bem-sucedida, ou se uma regra explícita permitir (ver extensões abaixo).

**Tempo de vida de frescor** (primeira regra aplicável vence):

1. `s-maxage` (só caches compartilhados);
2. `max-age`;
3. `Expires` menos `Date` (formato absoluto, frágil por depender de relógios; ignorado quando `max-age` existe; valor inválido, inclusive `0`, significa já expirado);
4. **Heurística**: se nada explícito existir, o cache pode estimar a vida a partir de `Last-Modified`, tipicamente 10% do intervalo entre o momento da resposta e a última modificação. Só vale para status heuristicamente cacheáveis (200, 203, 204, 206, 300, 301, 308, 404, 405, 410, 414, 501) ou resposta marcada `public`.

**Idade atual.** `idade_inicial = max(max(0, momento_da_resposta - Date), Age_recebido + atraso_da_resposta)`; `idade_atual = idade_inicial + tempo_residente_no_cache`. Consequência: uma resposta que passou por um cache compartilhado chega ao navegador com `Age` > 0, e o navegador só tem `max-age - Age` de frescor restante. Caches em cascata somam idade.

**Quando a resposta pode ser armazenada** (RFC 9111, §3): método entendido pelo cache (na prática só GET e HEAD); status final; ausência de `no-store`; em cache compartilhado, ausência de `private` e, se a requisição tinha `Authorization`, presença de `public`, `s-maxage` ou `must-revalidate`; e ao menos um sinal de que é cacheável (`public`, `private` para cache privado, `max-age`, `s-maxage`, `Expires` ou status heuristicamente cacheável). Cookie (`Set-Cookie`) **não** impede armazenamento.

**Diretivas de resposta** (obrigatórias para o cache)

| Diretiva | Efeito |
|---|---|
| `max-age=N` | Fresca por N segundos desde a geração. |
| `s-maxage=N` | Como `max-age`, só para compartilhados; sobrepõe `max-age`/`Expires`; implica `proxy-revalidate` e autoriza reutilizar resposta de requisição com `Authorization`. |
| `no-cache` | Pode guardar, **não pode reutilizar sem validar com a origem**. Não significa "não cachear". Forma qualificada (`no-cache="campo"`) restringe só os campos listados. |
| `no-store` | Não guardar nem reutilizar nenhuma parte. Não remove cópia já existente. Esforço do cache, não garantia de privacidade. |
| `private` | Só caches privados guardam. Forma qualificada restringe só os campos listados. |
| `public` | Pode ser guardada por qualquer cache, inclusive resposta a requisição com `Authorization`; sem frescor explícito, vira heuristicamente cacheável. |
| `must-revalidate` | Depois de obsoleta, não reutilizar sem validação bem-sucedida; sem conexão com a origem, devolver erro (504). Não força validar a cada uso: só após expirar. |
| `proxy-revalidate` | Igual a `must-revalidate`, só para compartilhados. |
| `must-understand` | Só armazenar se o cache entende o status; combinar com `no-store` como degradação segura. |
| `no-transform` | Intermediários não alteram o conteúdo. |
| `immutable` | A representação não muda durante o frescor; ver adiante. |
| `stale-while-revalidate=N` | Pode servir obsoleta por até N s depois de expirar, revalidando em segundo plano. |
| `stale-if-error=N` | Pode servir obsoleta por até N s se a origem falhar (500, 502, 503, 504). |

**Diretivas de requisição** (`max-age`, `max-stale`, `min-fresh`, `no-cache`, `no-store`, `only-if-cached`) são **consultivas**: o cache pode ignorá-las. Recarregar normal no navegador envia `max-age=0` com validadores condicionais; recarregar forçado envia `no-cache` e traz resposta completa. Não basear regra de negócio em diretiva de requisição.

**Validação condicional.** Cache obsoleto pergunta à origem se a cópia ainda vale, enviando o validador guardado:

- `ETag` → `If-None-Match`. Opaco, entre aspas; prefixo `W/` marca *fraco*.
- `Last-Modified` → `If-Modified-Since`. Granularidade de 1 s; implicitamente fraco.
- Se ambos chegam, `If-None-Match` prevalece e `If-Modified-Since` é ignorado.
- Origem responde `304 Not Modified` sem corpo (copia vale; o cache renova o tempo de vida com os cabeçalhos do 304) ou `200` com a nova representação.
- **Validador forte** muda sempre que os bytes mudam; serve para tudo, inclusive intervalo de bytes. **Validador fraco** indica equivalência semântica; basta para validação de cache. `If-None-Match` usa comparação fraca. Representação com codificação de conteúdo (ex.: compressão) precisa de ETag forte **distinto** do ETag da versão sem codificação.
- Um `304` deve repetir `ETag`, `Date`, `Vary`, `Cache-Control`, `Expires` e `Content-Location` que teriam ido num `200`; omitir `Cache-Control` ou `Vary` no 304 corrompe a política do cache.

**Variação (`Vary`) e chave de cache.** A chave primária é método + URI. `Vary: A, B` acrescenta os valores dos cabeçalhos de requisição A e B à chave: a cópia só atende requisição cujo A e B equivalem aos da requisição original. `Vary: *` nunca casa (cada requisição vai à origem). Cada valor distinto de cabeçalho listado cria uma variante separada e fragmenta a taxa de acerto. Não é preciso listar `Authorization`: respostas a requisições autenticadas já têm regra própria.

**Invalidação pelo protocolo.** Resposta 2xx ou 3xx a um método não seguro (POST, PUT, PATCH, DELETE) invalida a cópia do URI-alvo no cache que a viu. Só esse cache e só esse URI: não alcança outros usuários nem outros caches.

**Observabilidade.** O cabeçalho de resposta `Cache-Status` (cada cache acrescenta um item) informa `hit`, `fwd` (motivo do encaminhamento: `uri-miss`, `vary-miss`, `stale`, `request`, `method`, `bypass`, `miss`, `partial`), `fwd-status`, `ttl`, `stored`, `collapsed`, `key`. É a primeira ferramenta para depurar "por que não acertou".

## Regras

1. **DEVE** enviar `Cache-Control` explícito em toda resposta. Porque: sem ele, o cache aplica heurística baseada em `Last-Modified` e a resposta pode ficar velha por tempo que ninguém decidiu.
2. **DEVE** classificar cada recurso em uma de quatro classes antes de escolher cabeçalhos: (a) versionado por conteúdo, (b) mutável compartilhado, (c) personalizado, (d) sensível. Porque: cada classe tem política distinta e misturá-las é a origem dos erros graves (vazamento ou conteúdo preso).
3. **DEVE** servir recurso versionado por conteúdo (nome contém impressão digital do conteúdo ou versão) com `public, max-age=31536000, immutable`. Porque: a URL muda quando o conteúdo muda, então não há risco de obsolescência e o acerto é máximo.
4. **DEVE** versionar pelo **conteúdo** (hash) e não por data ou por contador manual. Porque: hash só muda quando o conteúdo muda, preserva o cache dos arquivos intactos entre publicações e elimina esquecimento.
5. **DEVE** usar `no-cache` (com validador) para conteúdo mutável que precisa estar sempre atual e não tem URL versionável (documento HTML raiz, manifestos, endpoints). Porque: custa uma ida à origem, mas devolve `304` sem corpo quando nada mudou.
6. **DEVE** marcar resposta específica de usuário com `private` (e, se precisa estar sempre atual, `no-cache, private`). Porque: `private` é o único mecanismo que proíbe cache compartilhado de guardar a cópia.
7. **DEVE** marcar com `no-store` respostas cujo vazamento em disco ou em cache intermediário seja inaceitável (dado financeiro, de saúde, token, credencial). Porque: é a única diretiva que proíbe guardar a cópia mesmo em cache privado.
8. **DEVE** garantir que a política de cache independa da identidade quando o cache for compartilhado: ou a resposta é idêntica para todos, ou carrega `private`/`no-store`. Porque: um cache compartilhado serve a mesma cópia a quem casar com a chave.
9. **DEVE** enviar `Vary` listando todo cabeçalho de requisição que altera a representação (ex.: idioma, formato, codificação). Porque: sem `Vary`, o cache serve a variante errada para quem tem outra preferência.
10. **DEVE** enviar `ETag` (forte, quando a representação for byte a byte determinística) e também `Last-Modified` quando existir data confiável. Porque: sem validador, o cache obsoleto rebaixa o objeto inteiro; ter ambos atende clientes e intermediários diferentes, com `If-None-Match` prevalecendo.
11. **DEVE** repetir `Cache-Control`, `ETag`, `Vary`, `Date` e `Expires` na resposta `304`. Porque: o cache atualiza a cópia guardada com os cabeçalhos do 304.
12. **DEVE** calcular o validador **antes** de gerar o corpo, quando o objetivo é economizar processamento. Porque: um `304` que só é decidido depois de renderizar a resposta economiza banda, não CPU nem consulta ao banco.
13. **DEVE** ter uma URL canônica por conteúdo: ordem estável de parâmetros de consulta, caixa uniforme, sem parâmetro de rastreio irrelevante na URL cacheável. Porque: cada URL distinta é uma entrada distinta; URLs equivalentes dividem a taxa de acerto.
14. **DEVE** normalizar, no cache compartilhado gerenciado, o valor dos cabeçalhos listados em `Vary` para um conjunto pequeno de categorias (ex.: codificação reduzida a duas opções). Porque: valores brutos são quase únicos por cliente e derrubam o acerto.
15. **DEVERIA** combinar `max-age` curto com `stale-while-revalidate` para conteúdo público que tolera defasagem. Porque: o usuário recebe resposta imediata e a revalidação sai do caminho crítico. Dimensione `max-age + stale-while-revalidate` como a defasagem **total** tolerável.
16. **DEVERIA** acrescentar `stale-if-error` a conteúdo público que tem alternativa aceitável velha. Porque: transforma falha curta da origem em resposta antiga em vez de erro.
17. **DEVERIA** usar `s-maxage` somente quando o TTL da borda deve diferir do TTL do navegador e quando se aceita que ele implica revalidar de forma estrita no compartilhado. Porque: `s-maxage` desativa a entrega de obsoleto em alguns caches gerenciados mesmo com `stale-while-revalidate`; se o tempo da borda é configurável fora do protocolo, prefira essa configuração.
18. **DEVERIA** emitir `Cache-Control: no-cache` como padrão do serviço e relaxar por rota. Porque: padrão seguro evita heurística em rota esquecida.
19. **DEVERIA** pedir e registrar `Cache-Status` (ou equivalente) em todos os caches administrados. Porque: sem esse sinal não se mede taxa de acerto por rota nem se diagnostica falha de chave.
20. **EVITAR** `max-age` longo em recurso mutável cujos dependentes se referenciam entre si (documento, folhas de estilo, scripts). Porque: cada recurso expira e é reaproveitado em momento diferente, e o usuário acaba com combinação inconsistente de versões. `must-revalidate` não resolve, pois só atua depois de expirar.
21. **EVITAR** `Vary: Cookie`, `Vary: User-Agent` e `Vary: *`. Porque: criam variante por usuário ou por cliente, destroem o acerto e, no caso do cookie, não isolam conteúdo personalizado (o correto é `private`). `Vary: *` é equivalente a não cachear: use `private` ou `no-cache`.
22. **EVITAR** colocar identificador de sessão, token ou dado pessoal na URL de recurso cacheável. Porque: URLs aparecem em registros e caches intermediários; além disso, uma URL por usuário anula o compartilhamento.
23. **EVITAR** o conjunto "tudo ao mesmo tempo" (`no-store, no-cache, max-age=0, must-revalidate, proxy-revalidate`, mais `Pragma` e `Expires` no passado). Porque: é remendo de proxies antigos; `no-store` anula validação e restauração rápida de página, e `Pragma` e `Warning` estão obsoletos. Escolha a diretiva que expressa a intenção.
24. **EVITAR** confiar em `no-store` ou em purga para remover cópia que já está em cache fora do seu controle. Porque: não se apaga cópia em cache alheio; o único remédio é URL nova, daí a regra de versionar.
25. **EVITAR** decidir cacheabilidade por extensão ou sufixo da URL. Porque: o cache pode ser enganado para guardar resposta dinâmica privada sob URL de aparência estática e servi-la a outro usuário; decida por tipo de conteúdo declarado e por política explícita na origem.

## Decisões

| Se o recurso é | Faça | Senão |
|---|---|---|
| Arquivo estático com impressão digital no nome | `public, max-age=31536000, immutable` + `ETag` | Sem versionamento possível: tratar como mutável (linha seguinte) |
| Documento ou endpoint público que muda, sem URL versionável, e precisa estar atual | `no-cache` + `ETag`/`Last-Modified`; a cópia vale, o custo é uma ida à origem | Se defasagem é aceitável: `max-age` curto + `stale-while-revalidate` |
| Conteúdo público com defasagem tolerável e alto tráfego | `public, max-age=N, stale-while-revalidate=M, stale-if-error=K` | Se tráfego é esparso, a janela de `stale-while-revalidate` quase nunca ajuda (precisa de requisição dentro dela): reduzir M ou aceitar espera |
| Resposta específica de usuário, que pode ficar no navegador | `private` (com `no-cache` se deve estar atual) + validador | Se dado é sensível: `no-store` |
| Resposta sensível (credencial, financeiro, saúde) | `no-store` | Não há alternativa: não cachear em lugar nenhum |
| Resposta varia por idioma, formato ou compressão | `Vary` com o cabeçalho e valor normalizado em poucas categorias | Se varia por usuário: `private`, não `Vary` |
| Resposta a requisição com `Authorization` | `private` ou `no-store` | Só se for **idêntica para todos** e exigir credencial apenas como porta: `public` ou `s-maxage`, avaliado caso a caso |
| Documento raiz que referencia arquivos versionados | `no-cache` + validador; a cada publicação referencia os arquivos novos | Mutável com TTL curto em borda e purga na publicação, aceitando espera do TTL |
| Resposta de API de leitura, pública, idempotente | `max-age` curto + validador (`ETag`) + `Vary` mínimo | Muda a cada requisição ou depende de identidade: `private`/`no-store` |
| Resposta de erro | 5xx: `no-store` para o navegador; na borda gerenciada, TTL explícito de poucos segundos com colapso, para proteger a origem em falha, sem substituir a cópia boa (`stale-if-error`). Para 404 de recurso inexistente, `max-age` curto explícito | Sem cabeçalho, 404 é heuristicamente cacheável: sempre explicite |
| Requisição de escrita (POST, PUT, PATCH, DELETE) | Não depender de cache; o protocolo invalida o URI-alvo só no cache que a viu | Se precisa propagar: versionar a URL ou purgar a borda (ver [17-invalidacao-e-consistencia-de-cache](./17-invalidacao-e-consistencia-de-cache.md)) |
| Muitos clientes revalidam o mesmo conteúdo imutável | `immutable` e `max-age` longo | `max-age` longo sem `immutable` ainda evita a revalidação, mas recarga normal a provoca |
| Quer TTL diferente no navegador e na borda | TTL do navegador em `max-age`; TTL da borda por configuração da borda | `s-maxage` somente se o cache compartilhado aceitar a semântica estrita |

**Cache de respostas de API: quando e como.** Cachear quando a leitura é segura e idempotente, o dado muda menos que é lido e há tolerância definida à defasagem; escolher TTL pela defasagem aceita pelo negócio, não pelo custo da consulta. Requisitos práticos: URL canônica (parâmetros de filtro e paginação na URL, em ordem estável), `ETag` calculado sem renderizar o corpo (versão da linha, data de atualização, hash do conjunto), `Vary` mínimo e normalizado, `Cache-Control` explícito também nas respostas de erro e de lista vazia, e cabeçalho de identificação do cache. Respostas dependentes do usuário (filtradas por permissão) são `private`. Para atualização controlada por escrita (leitura após escrita), o cliente que escreveu deve ignorar a cópia: use URL nova, validação forçada ou resposta de escrita que traga o novo estado. O desenho do contrato e o uso de condicionais para concorrência otimista ficam em [apis-e-contratos](../apis-e-contratos/).

> Nota (posição minoritária): parte da literatura e de implementações antigas recomenda `max-age=0, must-revalidate` para "sempre validar". A posição dominante atual é `no-cache`, que expressa o mesmo, sem a ambiguidade de `max-age=0` em navegadores antigos.

> Nota (posição minoritária): guias antigos afirmam que caches compartilhados não guardam resposta a requisição autenticada nem tráfego cifrado. A especificação vigente permite guardar resposta autenticada com `public`/`s-maxage`/`must-revalidate`, e caches gerenciados terminam o canal seguro. Projete como se a cópia pudesse ser guardada.

> Nota (posição minoritária): `immutable` é descrito como otimização opcional, e alguns navegadores já evitam revalidar subrecurso em recarga normal. Mantenha a diretiva: ela é o único sinal portátil e não prejudica clientes que a ignoram.

> Nota (posição minoritária): a entrega de obsoleto com revalidação **assíncrona** não é implementada de modo uniforme por todos os caches compartilhados; alguns bloqueiam na primeira requisição após a expiração. Confirme o comportamento do cache administrado antes de contar com `stale-while-revalidate` para esconder latência.

## Checklist

**Ao planejar**

- [ ] Cada recurso ou rota está classificado em versionado, mutável compartilhado, personalizado ou sensível?
- [ ] Existe política padrão explícita (`no-cache`) e exceções declaradas por rota?
- [ ] O nome dos arquivos estáticos leva a impressão digital do conteúdo e o documento raiz é revalidado?
- [ ] Está definida a defasagem máxima tolerável por rota e `max-age + stale-while-revalidate` não a excede?
- [ ] Todo conteúdo que varia por requisição tem `Vary` e o conjunto de variantes é pequeno?
- [ ] Os cabeçalhos de requisição em `Vary` são normalizados no cache compartilhado?
- [ ] Respostas personalizadas e sensíveis têm `private` ou `no-store`, e não dependem de `Vary` para se isolar?
- [ ] O validador (`ETag`) é calculável sem renderizar o corpo?
- [ ] Há plano de mudança para recurso que não pode ser purgado (URL nova)?
- [ ] O que acontece quando a origem cai (obsoleto aceitável ou erro) está decidido e declarado com `stale-if-error`?

**Ao revisar**

- [ ] Nenhuma resposta sem `Cache-Control` explícito (heurística de `Last-Modified` não deve ser o plano).
- [ ] Nenhuma resposta com dado de usuário sem `private`/`no-store` em rota atrás de cache compartilhado.
- [ ] Nenhum `Vary: Cookie`, `Vary: User-Agent` ou `Vary: *`.
- [ ] `max-age` longo só em URL versionada por conteúdo.
- [ ] `304` repete `ETag`, `Cache-Control`, `Vary`, `Date`.
- [ ] `ETag` muda quando o conteúdo muda e é distinto por codificação de conteúdo.
- [ ] Respostas 4xx/5xx têm política explícita; 5xx não é guardado no navegador e, na borda, só por segundos e sem substituir a cópia boa.
- [ ] Respostas `Cache-Status` ou equivalente mostram `hit` onde esperado e o motivo de `fwd` quando não.
- [ ] Taxa de acerto e proporção de revalidações que terminam em `304` são medidas por rota.
- [ ] Teste automático verifica os cabeçalhos de cada classe (ver [../testes-e-qualidade/](../testes-e-qualidade/)).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Resposta sem `Cache-Control`; usuários veem versão antiga por dias | Definir `Cache-Control` explícito; padrão `no-cache`; remover dependência de heurística |
| Página do usuário A aparece para usuário B atrás de cache compartilhado | `private`/`no-store` na resposta personalizada; auditar `public`, `s-maxage` e regras da borda que sobrescrevem cabeçalhos; nunca usar `Vary: Cookie` como isolamento |
| Cabeçalho `Set-Cookie` presente e se supõe que a resposta não é guardada | Cookie não impede cache: declarar `private`/`no-store` quando houver cookie de sessão |
| Layout quebrado ou script que falha após publicação; HTML novo com CSS ou script velho | Remover `max-age` longo de recurso mutável; versionar por hash; referenciar de um documento raiz revalidado |
| Taxa de acerto baixa e muitas variantes no cache | Reduzir/normalizar `Vary` (codificação, idioma); retirar `User-Agent` e cookie; canonicalizar URLs |
| Todo carregamento faz requisição condicional e recebe `304` | Falta tempo de vida: acrescentar `max-age` (e `immutable` se versionado); `no-cache` só onde necessário |
| `304` não reduz carga na origem | Validador é calculado depois de renderizar; passar a calcular antes (versão, data de atualização, hash incremental) |
| `ETag` igual para versão comprimida e não comprimida, ou muda a cada requisição (inclui horário ou instância do servidor) | ETag forte distinto por codificação; derivar do conteúdo ou da versão, nunca de dado por instância |
| Várias instâncias produzem `ETag` ou `Last-Modified` diferentes para o mesmo conteúdo | Derivar o validador do conteúdo/versão, não de inode ou horário local |
| `no-store` em tudo "por segurança"; sem validação, restauração de página lenta, origem sobrecarregada | Reservar `no-store` à classe sensível; usar `no-cache, private` para personalizado comum |
| Conjunto `no-store, no-cache, max-age=0, must-revalidate, proxy-revalidate` copiado | Substituir pela diretiva que expressa a intenção (`no-cache` ou `no-store`) |
| Resposta de API com identificador de usuário na URL ou parâmetro de ordem variável; acerto ~0 | URL canônica; identidade por credencial na requisição; `private` se depende do usuário |
| Cache em rota autenticada com `public` para "ganhar desempenho" | Só se o corpo for idêntico para todos; senão `private` |
| Decisão de cacheabilidade por sufixo da URL (`.css`, `.png`) em borda | Respeitar tipo de conteúdo e `Cache-Control` da origem; recusar cachear resposta com cookie de sessão ou dado do usuário |
| Purga manual a cada publicação porque o TTL da borda é longo em documento mutável | Versionar o que referencia; documento raiz `no-cache`; TTL de borda curto |
| `stale-while-revalidate` configurado, mas o primeiro usuário após expirar ainda espera | Checar se o cache implementa revalidação assíncrona e se `must-revalidate`, `no-cache` ou `s-maxage` o bloqueiam |
| Erro 5xx da origem fica guardado e dura minutos | `no-store` na resposta de erro para o navegador, TTL de erro explícito e curto na borda, e `stale-if-error` na resposta boa |
| `Pragma: no-cache` ou `<meta http-equiv>` como controle de cache | Usar `Cache-Control` no cabeçalho HTTP; `Pragma` na resposta é indefinido e proxies ignoram meta |
| Requisição `Cache-Control: no-cache` do cliente tratada como obrigação | Diretiva de requisição é consultiva; proteção da origem deve vir de limite de taxa e de colapso de requisição, não do cliente |

## Exemplo agnóstico

**1. Política por classe (pseudoconfiguração)**

```
política "estatico_versionado":   # /assets/app.3f9a1c.js
  Cache-Control: public, max-age=31536000, immutable
  ETag: forte, por codificação de conteúdo

política "documento_raiz":        # /, /manifesto
  Cache-Control: no-cache
  ETag: hash(versão_publicada)    # calculado sem renderizar
  # referencia só URLs de "estatico_versionado" com hash atual

política "publico_tolerante":     # /catalogo/itens?categoria=a&pagina=1
  Cache-Control: public, max-age=60, stale-while-revalidate=300, stale-if-error=3600
  ETag: hash(versão_do_conjunto)
  Vary: Accept-Encoding           # normalizado para {comprimido, nao_comprimido}

política "personalizado":         # /minha-conta
  Cache-Control: private, no-cache
  ETag: hash(versão_do_registro_do_usuario)

política "sensivel":              # /extrato, /token
  Cache-Control: no-store

política "padrao":                # qualquer rota não classificada
  Cache-Control: no-cache
```

**2. Servidor de origem: resposta condicional**

```
função responder(req, recurso):
  validador = recurso.etag()                      # barato: versão ou hash incremental
  se req.tem("If-None-Match") e fraco_igual(req.If_None_Match, validador):
      retornar 304 com cabeçalhos [ETag, Cache-Control, Vary, Date]   # sem corpo
  corpo = renderizar(recurso)                     # custo caro só aqui
  retornar 200 com cabeçalhos [ETag=validador, Cache-Control=política(recurso), Vary=...] + corpo
```

**3. Decisão do cache ao receber requisição (simplificada)**

```
função atender(req):
  chave = (req.metodo, req.uri)
  cópia = armazenamento.buscar(chave, onde variante.casa(req, cópia.Vary))
  se não cópia:                       encaminhar(req); fim             # fwd=uri-miss ou vary-miss
  d = cópia.diretivas
  # s_maxage e proxy_revalidate só contam em cache compartilhado
  pode_servir_obsoleto = não (d.must_revalidate ou d.proxy_revalidate ou d.s_maxage ou d.no_cache)
  se não d.no_cache e cópia.idade_atual < cópia.vida_de_frescor:       # no_cache revalida sempre
       servir(cópia, Age=cópia.idade_atual)                           # hit
  senão se cópia.idade_atual < vida + stale_while_revalidate e pode_servir_obsoleto:
       servir(cópia); revalidar_em_segundo_plano(cópia)
  senão:
       r = validar(req, cópia)         # If-None-Match
       se r é 304: renovar(cópia, r.cabeçalhos); servir(cópia)
       senão se r é 5xx, erro de rede ou prazo vencido:
            se pode_servir_obsoleto e idade < vida + stale_if_error: servir(cópia)
            senão: servir(r ou 504)    # a cópia boa fica; o erro só é guardado à parte, com TTL de segundos
       senão: armazenar(r) se r permite; servir(r)
```

**4. Linha do tempo de uma resposta com `max-age=60, stale-while-revalidate=300`**

```
t=0     origem gera; cache guarda; idade=0
t=1..59 acerto direto
t=60    expira; passa a obsoleta
t=61    chega requisição: cache serve a obsoleta e valida em segundo plano
t=361   fim da janela: a próxima requisição bloqueia e é atendida pela origem
```

**5. Chave e variantes**

```
GET /catalogo   Vary: Accept-Encoding, Accept-Language
  requisição A (gzip, pt) -> variante 1
  requisição B (gzip, en) -> variante 2
  requisição C (identity, pt) -> variante 3
Total de variantes = |codificações normalizadas| x |idiomas normalizados|
Bruto (valores livres) => variantes por cliente => acerto ~0
```

## Referências

**Livros**

- Ilya Grigorik, *High Performance Browser Networking*, cap. "Optimizing Application Delivery" (seção "Caching Resources on the Client") — https://hpbn.co/optimizing-application-delivery/ — embasa: definir tempo de vida e método de validação para cada recurso; economia de transferências redundantes; "a requisição mais rápida é a que não acontece".
- David Gourley, Brian Totty et al., *HTTP: The Definitive Guide*, cap. 7 "Caches" (não aberto: citado por conhecimento consolidado; o acesso ao texto pelo editor retornou 403) — embasa: modelo de acerto, erro, revalidação e taxa de acerto; deve ser lido junto com as RFC abaixo, que têm precedência sobre o livro por serem mais recentes.

**Artigos/papers**

- IETF, RFC 9111 — HTTP Caching — https://www.rfc-editor.org/rfc/rfc9111.html — embasa: condições de armazenamento, reutilização, frescor, idade, heurística, validação, invalidação por método não seguro, diretivas de requisição e resposta, `Authorization` em cache compartilhado, `Set-Cookie`, considerações de segurança.
- IETF, RFC 9110 — HTTP Semantics (§8.8, §9.2.3, §12.5.5, §13, §15.1, §15.4.5) — https://www.rfc-editor.org/rfc/rfc9110.html — embasa: validadores fortes e fracos, comparação de ETag, precedência de `If-None-Match`, `Vary`, lista de status heuristicamente cacheáveis, cabeçalhos obrigatórios no 304.
- IETF, RFC 5861 — HTTP Cache-Control Extensions for Stale Content — https://www.rfc-editor.org/rfc/rfc5861.html — embasa: `stale-while-revalidate` e `stale-if-error`, janelas e limites.
- IETF, RFC 8246 — HTTP Immutable Responses — https://www.rfc-editor.org/rfc/rfc8246.html — embasa: `immutable`, uso com URLs versionadas, recarga e riscos de envenenamento.
- IETF, RFC 9211 — The Cache-Status HTTP Response Header Field — https://www.rfc-editor.org/rfc/rfc9211.html — embasa: parâmetros e motivos de encaminhamento para diagnóstico de cache.

**Blogs**

- Mark Nottingham, *Caching Tutorial for Web Authors and Webmasters* — https://www.mnot.net/cache_docs/ — embasa: validadores, URL única por conteúdo, limite de cookie, conteúdo gerado por script, impossibilidade de forçar expiração (tutorial antigo; as RFC vigentes prevalecem em HTTPS e autenticação).
- Jake Archibald, *Caching best practices & max-age gotchas* — https://jakearchibald.com/2016/caching-best-practices/ — embasa: padrões de conteúdo imutável e de conteúdo sempre revalidado, risco de `max-age` em recursos interdependentes, `must-revalidate` só atua após expirar.
- Fastly, *Best practices for using the Vary header* — https://www.fastly.com/blog/best-practices-for-using-the-vary-header/ — embasa: `Vary` como parte da chave, normalização de codificação, cabeçalhos de alta cardinalidade (agente de usuário, referenciador, cookie), `Vary: *`.

**Sites/guias de referência**

- MDN Web Docs, *HTTP caching* — https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching — embasa: caches privado e compartilhado, cache gerenciado, heurística, versionamento por impressão digital, valores recomendados por classe, `no-cache` como padrão, autenticação e `public`, recarga normal e forçada, colapso de requisições, armadilhas.
- web.dev, *Prevent unnecessary network requests with the HTTP Cache* — https://web.dev/articles/http-cache — embasa: política por tipo de recurso (versionado, revalidado, privado, não armazenado) e ETag como validador preferido.
- Cloudflare, *Revalidation* (documentação de cache) — https://developers.cloudflare.com/cache/concepts/revalidation/ — embasa: revalidação assíncrona em cache gerenciado, bloqueio de entrega de obsoleto por `must-revalidate`, `no-cache` e `s-maxage`, comparação fraca de ETag.
- Documentação da AWS, *Control how long CloudFront caches errors* — https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/custom-error-pages-expiration.html — embasa: borda gerenciada que guarda respostas de erro por tempo próprio e configurável (10 s por padrão), e o risco de prazo curto demais repassar mais requisições à origem em falha.
