---
categoria: incidentes
slug: cache-servindo-dado-velho
titulo: "O cache está servindo dado velho: como investigar invalidação e TTL?"
dificuldade: pleno
frequencia: media
atlas: [escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache, escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache, escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/20-cache-distribuido, escalabilidade-e-performance/21-cache-http, observabilidade-e-operacao/20-debugging-em-producao]
---

# O cache está servindo dado velho: como investigar invalidação e TTL?

## Cenário

Uma loja online usa cache-aside com Redis na frente do banco, e um CDN na frente da API. Na segunda-feira, às 9h, o suporte recebe uma enxurrada de reclamações: o preço de uma promoção foi alterado no painel administrativo às 8h, mas o site continua mostrando o preço antigo; alguns usuários veem o preço novo e outros o antigo, e depois de atualizar a página o valor "volta". O banco está correto. O time de produto exige solução em minutos, porque o preço exibido diverge do preço cobrado no checkout. Você precisa achar **em qual camada** o dado velho mora, por que não foi invalidado e como evitar que repita.

## Perguntas a fazer

- **Qual dado está velho, para quem e há quanto tempo?** A diferença entre o horário da alteração e o horário em que o usuário vê o valor antigo dá a idade máxima observada, que se compara ao TTL configurado em cada camada.
- **Todos veem o mesmo valor velho ou depende do usuário/instância/região?** Valores diferentes entre requisições da mesma pessoa apontam para vários caches locais (um por instância) ou réplicas de cache fora de sincronia; todos veem o mesmo apontam para uma camada compartilhada (Redis, CDN).
- **Quantas camadas de cache existem entre o usuário e o banco?** Navegador, CDN, cache HTTP do gateway, cache em processo na aplicação, Redis, cache de consulta do banco, réplica de leitura com lag. O dado velho pode estar em qualquer uma.
- **Como o cache é invalidado hoje?** Só por TTL, por invalidação explícita no caminho de escrita, por evento/CDC, por versão na chave?
- **O que mudou?** Deploy, mudança de TTL, nova rota de escrita (job, importação, painel administrativo) que não passa pelo código que invalida, troca de cluster de Redis, failover.
- **Qual o grau de frescor que o negócio tolera para este dado?** Preço e estoque no checkout toleram segundos ou nada; catálogo e contadores toleram minutos.
- **A leitura pode estar vindo de uma réplica do banco atrasada** (lag de replicação) e não do cache?

## Mitigação imediata

1. **Limitar o dano ao usuário**: para dado financeiro, **forçar o checkout a ler da fonte de verdade** (preço do banco, não do cache) ou bloquear a compra quando preço do cache e do banco divergirem. O valor cobrado nunca deve depender de cache.
2. **Invalidar o que está errado, de forma cirúrgica**: `DEL` da chave do produto afetado no Redis (ou `UNLINK`), e *purge* por URL ou por tag no CDN. Prefira invalidar as chaves conhecidas a `FLUSHALL`, que esvazia tudo e leva a um *stampede* contra o banco.
3. **Se não souber quais chaves estão velhas e o conjunto é pequeno**, invalidar por prefixo com `SCAN` em lotes (nunca `KEYS *` em produção) e com ritmo controlado.
4. **Se o conjunto afetado é grande**, invalidar em ondas e/ou subir a *versão do namespace* das chaves (`catalogo:v8:produto:42` → `v9`): as leituras passam a ignorar as entradas antigas sem apagá-las, que expiram sozinhas.
5. **Reduzir o TTL temporariamente** da camada culpada (no CDN, `s-maxage` curto) para limitar a janela, aceitando carga maior no banco, depois de checar a capacidade dele.
6. **Comunicar** suporte e produto: quais itens, qual janela, qual o procedimento até a correção.

Aviso: `FLUSHALL` sob carga pode derrubar o banco; antes de limpar camada inteira, verifique se há proteção contra *stampede* (item de solução) e se o banco aguenta a taxa de acerto zero.

## Diagnóstico

A estratégia é **achar a camada**, medindo em cada uma o que o usuário recebe, de fora para dentro.

```mermaid
flowchart LR
    U[Navegador] --> CDN[CDN] --> GW[Gateway / API] --> L[Cache local<br/>em cada instância] --> R[(Redis)] --> DB[(Banco primário)]
    DB -. lag .-> REP[(Réplica de leitura)]
    GW -. leitura .-> REP
    W[Escrita: painel, job, importação] --> DB
    W -. invalida? .-> R
    W -. invalida? .-> CDN
    W -. invalida? .-> L
```

```bash
# 1. CDN / HTTP: o que o cabeçalho diz sobre idade e política
curl -sI https://loja.exemplo/api/produtos/42 | grep -iE 'cache-control|age|etag|last-modified|x-cache|via'
#    Age alto e cache-control com max-age/s-maxage longos: o dado velho está no navegador ou no CDN.

# 2. Contornar o CDN para chegar direto na origem e comparar
curl -s -H 'Cache-Control: no-cache' https://origem.interna/api/produtos/42

# 3. Redis: valor, TTL restante e se a chave existe
redis-cli GET produto:42
redis-cli TTL produto:42        # -1 = sem expiração (!), -2 = não existe
redis-cli OBJECT IDLETIME produto:42

# 4. Banco: fonte de verdade
psql -c "select preco, updated_at from produtos where id = 42"
```

O `TTL` retornando **-1** é um achado forte: a chave não tem expiração e só sai por invalidação explícita. Na documentação do Redis: o TTL só é limpo por comandos que apagam ou **sobrescrevem** a chave (como `SET`); alterar com `INCR`, `HSET` ou `LPUSH` o mantém. Ou seja, um `SET` sem TTL num caminho de escrita ou de aquecimento do cache **transforma uma chave com expiração em uma chave eterna**: erro clássico.

**Hipóteses em ordem de probabilidade, com o sinal que confirma cada uma:**

| # | Hipótese | Sinal / métrica que confirma |
|---|---|---|
| 1 | O caminho de escrita que alterou o dado **não invalida** o cache (painel, job, importação, outro serviço escrevendo direto no banco) | Valor no banco novo, valor no Redis antigo, `TTL` restante alto; auditoria de escritas mostra origem diferente do serviço dono do cache |
| 2 | TTL longo demais (ou `-1`) para o dado e nenhuma invalidação ativa | `TTL` restante em horas ou `-1`; configuração de TTL no código; idade do valor próxima ao TTL |
| 3 | Camada extra que ninguém lembrava (CDN, `Cache-Control` do gateway, cache HTTP do navegador, cache em processo) | `Age`/`X-Cache: HIT` na resposta; `Cache-Control: max-age` longo; diferença entre bater na origem direto e pelo CDN |
| 4 | Cache local por instância: invalidação chegou a algumas instâncias, não a todas | Resultado alterna entre requisições; comparar o valor retornado instância por instância; falta de canal de invalidação (pub/sub) |
| 5 | **Condição de corrida** entre leitura-e-preenchimento e invalidação: uma leitura buscou o valor antigo, a escrita invalidou, a leitura preencheu o cache com o valor antigo depois | Valor velho aparece logo após uma escrita, mesmo havendo invalidação correta; chaves velhas com TTL cheio (preenchidas depois da invalidação) |
| 6 | Leitura vindo de **réplica com lag** que repovoa o cache com dado velho | Lag de replicação alto; cache preenchido com valor que o primário já mudou; o cache "voltou" ao valor antigo depois de invalidar |
| 7 | Invalidação falhou em silêncio (timeout, exceção engolida, evento perdido, fila de invalidação travada) | Erros/falhas no log do ponto de invalidação; *consumer lag* no tópico de invalidações; métricas de invalidação zeradas |
| 8 | Chave construída diferente na escrita e na invalidação (normalização, versão, *tenant*, locale) | Invalidação "funciona" mas não toca a chave lida; listar chaves por padrão (com `SCAN`) mostra variantes |
| 9 | TTL perdido por sobrescrita com `SET` sem expiração | `TTL = -1` em chaves que deveriam expirar; `SET` sem `EX` no código de escrita ou de aquecimento do cache |

**O dado de fonte pública que ilustra o outro lado do problema**: num relatório de disponibilidade do GitHub, o time reduziu o TTL de um cache de configurações de usuário de 12 horas para 2 horas para acelerar a entrega de um modelo; a carga de fim de semana mascarou o efeito, e na segunda-feira, somada a um pico de leitura, a frequência maior de atualização sobrecarregou o banco de autenticação. Mexer em TTL **muda a carga sobre a origem**: encurtar o TTL é um remédio com efeito colateral e precisa ser dimensionado.

## Causas raiz comuns

- **Invalidação fora do caminho de escrita**: só o serviço A invalida; o job, a importação, a correção manual e o serviço B escrevem no banco sem tocar o cache.
- **Dependência exclusiva de TTL** para dado que exige frescor: o TTL é um limite superior de defasagem, não uma garantia de correção.
- **Camadas empilhadas com TTLs que somam**: 60 s no CDN + 60 s no gateway + 300 s no Redis = até ~7 minutos de dado velho, e o time só lembra de uma delas.
- **Corrida entre leitura/preenchimento e invalidação** (*read-then-fill* depois do `DEL`), que recoloca dado antigo no cache com TTL cheio.
- **Cache local por instância** sem canal de invalidação, ou cache em processo que sobrevive a deploys parciais.
- **Preencher cache a partir de réplica atrasada.**
- **Chaves inconsistentes** (formato diferente entre quem escreve e quem invalida), ou invalidar a chave do item e esquecer as chaves derivadas (listas, agregados, páginas de busca que contêm o item).
- **TTL perdido por sobrescrita** (`SET` sem `EX`), tornando a chave imortal.
- **Cache negativo** (resposta "não existe" guardada) que continua valendo depois da criação do item.
- **Falha silenciosa na invalidação** (exceção engolida, evento perdido, fila com *lag*).
- **`Cache-Control` equivocado**: `no-cache` interpretado como "não armazenar" (na verdade, armazena e revalida), ou `max-age` longo em resposta de dados mutáveis, sem `ETag`.

## Solução recomendada

**Decisão**: classificar o dado por tolerância a defasagem e dar a cada classe uma política explícita, em vez de um TTL único. Para o dado do cenário (preço), a decisão que defendo é: **invalidação ativa por evento na escrita + TTL curto como rede de segurança + leitura da fonte de verdade no checkout**.

1. **Um único dono do cache de cada entidade.** Toda escrita da entidade passa pelo mesmo módulo (ou emite o mesmo evento), de modo que "gravar" e "invalidar" não possam se separar. Se várias fontes escrevem (jobs, importações), a invalidação sai de um ponto comum a todas: *outbox* e evento `produto.alterado`, ou captura de mudanças no banco (CDC) alimentando um consumidor que invalida Redis, caches locais (por *pub/sub*) e CDN (purge por chave/tag).
2. **Ordem correta na escrita**: gravar no banco, **confirmar o commit**, só então invalidar. Invalidar antes do commit deixa uma janela em que a leitura repovoa o cache com o valor antigo.
3. **Fechar a corrida de preenchimento**: usar *versão* (ou `updated_at`) no valor e só gravar no cache se a versão for ≥ a existente; ou adotar **delete-após-escrita com uma segunda invalidação atrasada** ("delayed double delete") como remendo; ou, melhor, trocar a invalidação por **chave versionada** (`produto:42:v17`), em que o novo valor tem outra chave e a antiga simplesmente deixa de ser lida.
4. **TTL como cinto e suspensório, nunca como mecanismo principal**: TTL curto (por exemplo 60 s para preço, com *jitter* de ±10–20% para espalhar expirações), **sempre presente** (conferir que nenhuma escrita remove o TTL; use `SET key val EX 60`, não `SET` seguido de nada), e TTL maior apenas para dado tolerante.
5. **Proteger a origem contra o efeito de TTL curto e invalidações em massa**: coalescer requisições para a mesma chave (apenas uma recarrega, as outras esperam), trava com expiração (`SET lock NX PX`), expiração probabilística antecipada ou *stale-while-revalidate* para dado que tolera segundos de defasagem. O artigo da Upstash descreve estas defesas contra *thundering herd*: lock, *coalescing*, *jitter*, expiração probabilística (XFetch) e *stale-while-revalidate* (este não indicado para saldo ou estoque no checkout).
6. **HTTP/CDN com política explícita**: dados de preço com `Cache-Control: max-age=0, s-maxage=30, stale-while-revalidate=30` (navegador revalida sempre, CDN guarda 30 s) e `ETag` para revalidação barata; conteúdo personalizado com `private`; dado sensível com `no-store`. Purge por chave/tag no evento de mudança. Segundo o MDN, `no-cache` guarda a resposta mas exige revalidação antes de reusar, e `no-store` não armazena.
7. **Fonte de verdade onde importa**: o checkout lê o preço do banco (ou valida o preço exibido contra o banco) e nunca confia no cache. Dado velho na vitrine é defeito de experiência; dado velho no valor cobrado é incidente financeiro.
8. **Regra para cache local por instância**: TTL de segundos (1–5 s) e invalidação por *pub/sub*, ou não usar cache local para dado que muda e precisa de frescor.

## Prevenção

- **Métrica de frescor**: gravar `cached_at` no valor e medir a idade no momento da leitura (histograma de "idade do dado servido" por tipo de entidade); alertar quando a idade passa do orçamento de defasagem.
- **Verificação por amostragem**: um job compara uma amostra de chaves do cache com o banco e alerta divergência (*cache audit*); o AWS Builders' Library recomenda também monitorar taxa de acerto/erro, tamanho, quantidade de requisições à dependência e CPU/memória do cluster de cache, e testar com o cache desligado.
- **Alertas** em: `TTL = -1` inesperado (varredura periódica em amostra), falhas de invalidação, *lag* do consumidor de invalidação, lag de replicação, taxa de acerto fora da faixa.
- **Testes**: teste de integração que altera o dado por **cada caminho de escrita** (painel, job, API) e afirma que a leitura seguinte vê o valor novo; teste de corrida (leitura concorrente com escrita); teste de carga com cache frio.
- **Revisão de código e padrões**: toda nova rota de escrita passa por checklist "invalida o cache?"; TTL e política de cada cache documentados num único lugar (inventário de caches por entidade, camada, TTL, método de invalidação, defasagem aceitável).
- **Mudança de TTL é mudança de capacidade**: calcular a taxa de *miss* esperada antes de reduzir TTL (a carga sobre a origem cresce com `chaves ÷ TTL`), liberar de forma gradual e fora do vale de tráfego, como mostra o caso público do GitHub.
- **Runbook**: como inspecionar cada camada, como invalidar com segurança (por chave, por tag, por versão de namespace), como evitar `FLUSHALL`.

## Erros comuns

- **Culpar "o cache" em geral** sem identificar a camada; testar só o Redis e esquecer CDN, navegador e cache local.
- **Resolver com `FLUSHALL`**, trazendo o problema seguinte: *stampede* e banco derrubado.
- **Usar TTL como solução de consistência**: "expira em 1 hora, está tudo bem" para um preço.
- **Reduzir TTL para 'corrigir' e derrubar a origem**.
- **Invalidar antes de gravar** (ou antes do commit), ou invalidar só depois de uma leitura concorrente já ter repovoado o cache.
- **Invalidar só a chave do item** e esquecer listas, agregados e buscas derivadas.
- **Esquecer que `SET` remove o TTL** e deixar chaves eternas.
- **Ler do primário ou da réplica para preencher o cache sem pensar em lag.**
- **Confiar no cache para valores que viram dinheiro** (preço, saldo, estoque no checkout).
- **Interpretar `no-cache` como "não cacheia"** e `no-store` como "revalida".
- **Corrigir o dado e não o mecanismo**, deixando a próxima divergência pronta.

## Follow-ups do entrevistador

- **Qual a diferença entre cache-aside e write-through quanto a dado velho?** → No cache-aside a aplicação lê, preenche e invalida: a janela de dado velho vem da corrida entre preencher e invalidar e do TTL. No write-through a escrita atualiza cache e banco juntos; reduz a janela, mas exige consistência entre os dois e custa latência na escrita.
- **Por que não simplesmente atualizar o valor no cache em vez de apagar?** → Atualizar pode ser sobrescrito fora de ordem por uma escrita concorrente mais antiga; apagar é mais simples e seguro, e o próximo *miss* carrega o valor atual. Se atualizar, use versão para recusar escritas obsoletas.
- **Como evitar que um `DEL` seguido de uma leitura concorrente repovoe o valor antigo?** → Chave versionada, ou preenchimento condicionado à versão, ou invalidação dupla com atraso. A melhor é a chave versionada, que torna a entrada antiga irrelevante.
- **Como invalidar um CDN com milhões de URLs?** → Purge por tag/chave substituta (um evento invalida o grupo), ou URLs versionadas com `immutable` para ativos estáticos; para dados de API, `s-maxage` curto com revalidação.
- **Cache local por instância: como mantê-lo coerente?** → TTL de segundos mais invalidação por *pub/sub*; aceitar defasagem curta e conhecida, ou evitar cache local para dado volátil.
- **Quais os limites de `stale-while-revalidate`?** → Bom para listagens, feeds e contadores; inadequado para saldo, estoque e preço no checkout, onde a leitura deve vir da fonte de verdade.
- **Como você mede 'dado velho' em produção?** → Guardo o horário de preenchimento junto ao valor e registro a idade ao servir; uma amostra periódica compara o cache com o banco.
- **TTL aleatório (jitter) resolve dado velho?** → Não: *jitter* espalha as expirações e evita *stampede*; não torna o dado mais fresco.

## Ligações com o Atlas

- [Fundamentos e camadas de cache](../../assuntos/escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache.md): cache em várias camadas e o que cada uma guarda.
- [Padrões de leitura e escrita em cache](../../assuntos/escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache.md): cache-aside, write-through e write-behind e suas janelas de inconsistência.
- [Invalidação e consistência de cache](../../assuntos/escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache.md): TTL, invalidação por evento, versionamento e corridas.
- [Stampede e modos de falha de cache](../../assuntos/escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache.md): efeito de TTL curto e de invalidação em massa sobre a origem.
- [Cache distribuído](../../assuntos/escalabilidade-e-performance/20-cache-distribuido.md): Redis e outros, replicação, failover e coerência entre nós.
- [Cache HTTP](../../assuntos/escalabilidade-e-performance/21-cache-http.md): `Cache-Control`, validadores e CDN.
- [Debugging em produção](../../assuntos/observabilidade-e-operacao/20-debugging-em-producao.md): comparar o que cada camada devolve sem alterar o sistema.

## Referências

**Blogs**
- Upstash, "Thundering Herd Problem / Cache Stampede" — https://upstash.com/kb/thundering-herd-problem-cache-stampede — embasa: lock com `SET NX PX`, coalescing, jitter de TTL, expiração probabilística (XFetch), stale-while-revalidate e quando não usar.
- GitHub Blog, "Addressing GitHub's recent availability issues" (fevereiro, parte 2) — https://blog.github.com/news-insights/company-news/addressing-githubs-recent-availability-issues-2/ — embasa: caso real em que reduzir o TTL de um cache de configurações de usuário de 12 h para 2 h, somado a pico de leitura, sobrecarregou o banco de autenticação.

**Artigos/papers**
- AWS Builder Center (Builders' Library), "Caching challenges and strategies" — https://builder.aws.com/content/3K9TeXp6strMiJ4vhakpRD7BQWO/caching-challenges-and-strategies — embasa: inconsistência entre instâncias, cache frio, soft/hard TTL, cache negativo, métricas de cache, teste com cache desligado.

**Sites/guias de referência**
- MDN, `Cache-Control` — https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control — embasa: `max-age`, `s-maxage`, `stale-while-revalidate`, `stale-if-error`, `no-cache` versus `no-store`, `Age`.
- Redis, comando `EXPIRE` — https://redis.io/docs/latest/commands/expire/ — embasa: TTL é limpo por `SET`/`DEL`, `TTL` retorna -1 sem expiração, expiração passiva e ativa.
- Redis, "Client-side caching introduction" — https://redis.io/docs/latest/develop/clients/client-side-caching/ — embasa: invalidação por *tracking* e a necessidade de todo cache ter um esquema de atualização quando o dado muda.
