---
categoria: conceituais
slug: estrategias-de-cache
titulo: "Quais as estratégias de cache (cache-aside, write-through, write-behind) e como invalidar o cache?"
dificuldade: pleno
frequencia: alta
atlas: [escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache, escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache, escalabilidade-e-performance/19-politicas-de-evicao-e-dimensionamento-de-cache, escalabilidade-e-performance/20-cache-distribuido, banco-de-dados/23-cdc-captura-de-mudancas, sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox]
---

# Quais as estratégias de cache (cache-aside, write-through, write-behind) e como invalidar o cache?

## Pergunta

Compare cache-aside, read-through, write-through e write-behind. Depois diga como você invalida o cache e o que faz para evitar dado velho e avalanche de requisições ao banco.

## Resposta em 30 segundos

Quatro estratégias, definidas por **quem fala com o banco e quando**:
- **Cache-aside** (carga preguiçosa): a aplicação lê do cache; no *miss*, lê do banco e preenche o cache. Na escrita, grava no banco e **apaga** a entrada do cache.
- **Read-through**: igual, mas é o cache que busca o dado no banco.
- **Write-through**: a escrita passa pelo cache, que grava no banco de forma síncrona; o cache nunca fica velho, e a escrita fica mais lenta.
- **Write-behind**: a escrita vai ao cache e é gravada no banco depois, de forma assíncrona; é rápida, mas **perde dados** se o cache cair antes de descarregar.

Meu padrão: **cache-aside com TTL, apagando a chave após o commit do banco**, mais coalescência de requisições para evitar a manada. Invalidação é difícil porque o cache é uma réplica eventual: não há como ser exato sem custo, então se escolhe a **janela de defasagem tolerável** e se usa TTL como rede de segurança.

## Solução recomendada

**1. As estratégias, com o que cada uma custa.**

| Estratégia | Leitura | Escrita | Vantagem | Desvantagem |
|---|---|---|---|---|
| Cache-aside | app: cache, senão banco e preenche | banco, depois apaga a chave | só guarda o que é pedido; queda do cache não derruba o app | *miss* custa 3 viagens; pode ficar velho; cache novo começa vazio |
| Read-through | cache carrega no *miss* | (combina com as abaixo) | código de leitura simples; troca de cache transparente | o cache vira dependência do caminho de leitura |
| Write-through | cache sempre atual | cache e banco, síncrono | leitura do que acabou de escrever é rápida, sem dado velho | escrita mais lenta; guarda dado nunca lido |
| Write-behind | cache | cache, banco depois | escrita muito rápida, absorve picos e agrupa gravações | perda de dados se o cache falhar antes de descarregar; mais complexo |

O *System Design Primer* e o whitepaper da AWS descrevem esses mesmos custos. Um detalhe do whitepaper vale citar: o **TTL** combina as vantagens. A carga preguiçosa tolera nó vazio mas fica velha; o write-through é fresco mas enche o cache de dado que ninguém lê; com TTL, a entrada expira e o cache se renova do banco, sem garantir ausência de dado velho, mas evitando que fique velho demais.

**2. Por que escolho cache-aside com `delete` na escrita.**
- Apagar em vez de atualizar na escrita é idempotente (o Facebook cita essa razão no artigo sobre memcache: a escrita grava no banco e depois envia `delete` ao cache) e evita a corrida de duas escritas gravando o cache fora de ordem; o cache é preenchido sob demanda.
- **A ordem importa** (Azure Architecture Center): **primeiro atualize o banco, depois apague a chave**. Se apagar antes, um leitor pode preencher o cache com o valor antigo do banco nesse intervalo.
- Cache-aside deixa o cache como otimização, não como fonte da verdade: se ele falha, o app segue (mais lento).

**3. As falhas que o entrevistador quer ouvir e a mitigação de cada uma.**

- **Corrida de preenchimento velho (*stale set*).** Leitor A lê o banco (valor v1) e fica lento; escritor atualiza o banco para v2 e apaga a chave; A então grava v1 no cache. Resultado: v1 no cache até o TTL. Mitigações: TTL curto o bastante para limitar o dano; **leases** (a técnica do Facebook: o cache entrega ao leitor, no *miss*, um token; um `delete` invalida o token, e o `set` com token invalidado é recusado); ou versionar o valor e só aceitar escrita mais nova.
- **Manada (*thundering herd* / *stampede*).** Chave quente expira e milhares de requisições vão ao banco ao mesmo tempo. Mitigações: **coalescência** (uma só requisição por chave em voo; as demais esperam), *leases* (o Facebook reporta que, para um conjunto de chaves suscetível, em uma semana de dados para um conjunto de chaves suscetível, o pico de consultas ao banco foi de 17 mil por segundo sem leases e de 1,3 mil por segundo com elas), **TTL com variação aleatória** (*jitter*) para não expirar tudo junto (escolha de projeto comum, não é afirmação sobre um produto), e **TTL suave/duro**: com o TTL suave vencido, uma requisição renova enquanto as outras recebem o valor velho, até o TTL duro (padrão descrito no artigo da AWS sobre cache).
- **Cache frio e dependência do cache.** O serviço passa a depender do cache para suportar a carga; um cache vazio (implantação, falha, novo nó) joga todo o tráfego no banco. O artigo da AWS descreve isso como comportamento modal. Mitigações: limitar a taxa ao banco, descartar carga (*load shedding*), servir dado velho, aquecer o cache e **testar a carga com o cache desligado**.
- **Penetração (chave inexistente).** Consultas por chaves que não existem sempre passam pelo cache. **Cache negativo**: guarde a ausência com TTL próprio e curto.
- **Cache local versus compartilhado.** Cache em memória do processo é o mais rápido, mas cada servidor tem uma versão e começa frio; o cache externo (Redis, Memcached) compartilha valores e não esfria a cada implantação, ao custo de outra frota para operar. O artigo da AWS sugere um externo com um local de fallback.

**4. Como invalidar: do mais simples ao mais exato.**
1. **TTL puro**: defasagem máxima = TTL. Simples, e é a rede de segurança de tudo abaixo. Escolha o TTL pela tolerância do negócio e pela taxa de mudança do dado.
2. **Apagar na escrita pela aplicação**: defasagem curta, mas só cobre escritas que passam por esse código (um script ou outro serviço que altera o banco deixa a chave velha).
3. **Invalidação por eventos do banco**: um processo lê o log de transações e apaga as chaves afetadas, sem depender da aplicação. É o caminho do Facebook (um daemon, `mcsqueal`, inspeciona os comandos SQL que o banco confirma, extrai as chaves a invalidar e envia os `delete` ao cache; como a fila é um log confiável, dá para reprocessar). O mesmo vale para captura de mudanças (CDC).
4. **Chave versionada**: a versão faz parte da chave (`usuario:42:v7`); ao mudar, muda a chave e a antiga some por expiração. Evita corrida de apagar versus preencher, ao custo de gerenciar a versão.
5. **Write-through** onde a leitura do recém-gravado precisa ser sempre atual.

```mermaid
sequenceDiagram
    participant A as Aplicação
    participant C as Cache
    participant B as Banco
    A->>C: GET usuario:42
    C-->>A: miss
    A->>B: SELECT usuario 42
    B-->>A: linha
    A->>C: SET usuario:42 (TTL com jitter)
    Note over A,B: escrita
    A->>B: UPDATE usuario 42 (commit)
    A->>C: DEL usuario:42
```

Esqueleto TypeScript do padrão recomendado, com coalescência por processo:

```ts
const emVoo = new Map<string, Promise<Usuario>>();

async function lerUsuario(id: string): Promise<Usuario> {
  const chave = `usuario:${id}`;
  const quente = await cache.get<Usuario>(chave);
  if (quente) return quente;
  const pendente = emVoo.get(chave);
  if (pendente) return pendente;                 // coalescência: uma ida ao banco por chave
  const busca = db.buscarUsuario(id)
    .then(async (u) => {
      const ttl = 300 + Math.floor(Math.random() * 60); // jitter
      await cache.set(chave, u, ttl);
      return u;
    })
    .finally(() => emVoo.delete(chave));
  emVoo.set(chave, busca);
  return busca;
}

async function atualizarUsuario(id: string, dados: Partial<Usuario>): Promise<void> {
  await db.atualizarUsuario(id, dados);          // 1) banco (commit)
  await cache.del(`usuario:${id}`);              // 2) só depois, apaga
}
```

## Exemplo

Catálogo com 10.000 consultas por segundo e 95% de acertos no cache. O banco recebe 10.000 × 0,05 = **500 consultas por segundo**. Se o hit ratio cair para 80% (TTL curto demais, ou cache reiniciado), vai a 10.000 × 0,20 = **2.000 por segundo**, quatro vezes mais: é por isso que a taxa de acerto é um alerta, e não só um número de painel.

Latência média: com cache de 1 ms e banco de 20 ms, a 95% de acertos a média é 0,95 × 1 + 0,05 × (1 + 20 + 1) = 0,95 + 1,10 ≈ **2,05 ms** (o *miss* custa as três viagens: cache, banco, gravação no cache). A 80%, sobe para 0,8 + 0,2 × 22 = **5,2 ms**.

Preço de produto: o dono de pedidos altera o preço no banco às 10:00:00 e apaga a chave. Uma réplica de leitura atrasada em 200 ms ainda pode devolver o preço antigo ao leitor que preencher o cache logo depois; o TTL de 60 s limita o erro a um minuto, e o checkout confere o preço no banco, que é a fonte da verdade.

## Quando usar e quando evitar

- **Cache-aside com TTL**: o padrão para leituras repetidas de dados que toleram segundos de defasagem (catálogo, perfil, configuração).
- **Write-through**: leitura-após-escrita sensível, ou dado lido logo depois de gravado (ex.: sessão, perfil recém-editado).
- **Write-behind**: só quando perder as últimas escritas é aceitável (contadores, telemetria, *likes*), com filas duráveis ou log para reduzir o risco.
- **Evite cache** em dado sensível ou específico do usuário em cache compartilhado sem chave que inclua o dono; em dado quase sempre diferente a cada leitura (taxa de acerto baixa, o custo de checar e preencher supera o ganho); e em dado que exige leitura estritamente atual (saldo para decisão).
- **Evite** TTL fixo igual para tudo; dimensione por tipo de dado e revise: o artigo da AWS avisa contra valores arbitrários de tamanho e TTL que nunca são revistos.

## Pegadinhas

- **"Só há duas coisas difíceis: invalidação de cache e nomear coisas."** A graça da frase é que é verdade: não existe invalidação exata e gratuita; existe uma janela de defasagem escolhida.
- **Atualizar o cache na escrita em vez de apagar** cria a corrida de duas escritas gravando em ordem trocada e pode deixar valor velho **sem prazo**, se não houver TTL.
- **Apagar o cache antes do banco** reabre a janela de preencher o valor velho (Azure).
- **Cache-aside não garante consistência**: um processo externo muda o banco e o cache fica velho até a chave ser carregada de novo (Azure). Por isso o TTL existe.
- **Write-behind é uma fila, não um cache**: a durabilidade do dado passa a depender do cache e do descarregador; o *Primer* lista a perda de dados e a complexidade.
- **Cache esconde problema de capacidade**: se o banco só aguenta com 95% de acertos, uma falha do cache é uma falha do banco.
- **Expiração sincronizada**: milhões de chaves com o mesmo TTL expiram juntas e geram pico; varie o TTL.
- **Cache negativo esquecido**: a chave inexistente é consultada para sempre no banco.
- **Chave sem escopo** (tenant, usuário, idioma) mistura dados de públicos diferentes: vazamento.
- **Serializar o objeto inteiro com formato sem versão**: durante uma implantação, versões velhas e novas do código convivem e leem o formato uma da outra (a AWS recomenda versionar o formato).

## Follow-ups do entrevistador

- **Qual a diferença entre cache-aside e read-through?** → Quem carrega no *miss*: na primeira é a aplicação, na segunda é o próprio cache. Funcionalmente parecidas; read-through concentra a lógica, mas torna o cache parte do caminho de leitura.
- **Como evitar a avalanche quando uma chave quente expira?** → Coalescência de requisições (uma só vai ao banco), *lease* ou lock curto, TTL suave com renovação em segundo plano, TTL com jitter, e limite de taxa ao banco.
- **Como manter o cache consistente entre vários serviços que escrevem no mesmo banco?** → Invalidação a partir do log de transações ou CDC, não do código de cada serviço; TTL como rede de segurança.
- **Quando write-through é melhor que cache-aside?** → Quando o leitor logo após a escrita não pode ver dado velho e a escrita tolera latência extra; custo: guarda dado que talvez nunca seja lido, o que o TTL atenua.
- **Como escolher TTL?** → Pela tolerância à defasagem do negócio e pela frequência de mudança do dado; mede-se a taxa de acerto e a idade servida, e se ajusta por tipo de dado.
- **O que fazer se o cache cair?** → Cache-aside permite continuar lendo do banco; proteja o banco com limite de taxa, descarte de carga e dado velho servido onde possível; aqueça o cache antes de religar o tráfego.
- **Cache local ou distribuído?** → Local para dado pequeno, muito lido e que tolera divergência entre servidores; distribuído para valores compartilhados e menos carga no banco por servidor novo; combinar os dois é comum.
- **Como evitar guardar valor velho depois de uma corrida leitura/escrita?** → *Leases* ou versionamento do valor, mais TTL; sem isso, aceita-se o erro limitado pelo TTL.

## Ligações com o Atlas

- [Padrões de leitura e escrita em cache](../../assuntos/escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache.md): cache-aside, read-through, write-through, write-behind e write-around.
- [Invalidação e consistência de cache](../../assuntos/escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache.md): TTL, invalidação por evento e janelas de defasagem.
- [Stampede e modos de falha de cache](../../assuntos/escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache.md): manada, cache frio, penetração e coalescência.
- [Fundamentos e camadas de cache](../../assuntos/escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache.md): onde cada camada de cache entra e o que ganha.
- [Políticas de evição e dimensionamento de cache](../../assuntos/escalabilidade-e-performance/19-politicas-de-evicao-e-dimensionamento-de-cache.md): LRU e como dimensionar tamanho e TTL.
- [Cache distribuído](../../assuntos/escalabilidade-e-performance/20-cache-distribuido.md): hash consistente e trade-offs de cache compartilhado.
- [CDC: captura de mudanças](../../assuntos/banco-de-dados/23-cdc-captura-de-mudancas.md): invalidar o cache a partir do log de transações.
- [Escrita dupla e outbox](../../assuntos/sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md): por que gravar no banco e no cache em passos separados pode divergir.

## Referências

**Livros**
- Martin Kleppmann, *Designing Data-Intensive Applications* — https://dataintensive.net/ — embasa: referência de leitura sobre replicação e consistência, base do raciocínio de que o cache é uma réplica eventual (a página consultada só descreve o livro).

**Artigos/papers**
- Rajesh Nishtala et al., "Scaling Memcache at Facebook" (NSDI 2013) — https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf — embasa: cache de consulta sob demanda, apagar em vez de atualizar na escrita, *leases* contra preenchimento velho e manada, invalidação a partir do log de commits (`mcsqueal`).

**Blogs**
- Amazon Builders' Library, "Caching challenges and strategies" — https://builder.aws.com/content/3K9TeXp6strMiJ4vhakpRD7BQWO/caching-challenges-and-strategies — embasa: cache inline versus lateral, TTL suave e duro, cache negativo, comportamento modal e cache frio, cache local versus externo, coalescência de requisições.

**Sites/guias de referência**
- Azure Architecture Center, "Cache-Aside pattern" — https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside — embasa: fluxo do cache-aside, ordem banco-depois-cache, ausência de garantia de consistência, ciclo de vida e despejo.
- AWS, "Caching strategies for Memcached" (carga preguiçosa, write-through, TTL) — https://docs.aws.amazon.com/whitepapers/latest/database-caching-strategies-using-redis/caching-patterns.html — embasa: vantagens e desvantagens de carga preguiçosa e write-through e o uso de TTL para combiná-los.
- Donne Martin, *System Design Primer* (seção "Cache") — https://github.com/donnemartin/system-design-primer — embasa: cache-aside, write-through, write-behind e suas desvantagens.
