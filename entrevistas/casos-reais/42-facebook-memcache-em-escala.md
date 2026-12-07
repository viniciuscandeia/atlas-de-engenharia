---
categoria: casos-reais
slug: facebook-memcache-em-escala
titulo: "Escalando o memcache no Facebook"
empresa: "Facebook"
ano: 2013
dificuldade: staff
frequencia: alta
atlas: [escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/20-cache-distribuido, sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica, sistemas-distribuidos-e-consistencia/21-consistencia-de-dados-entre-regioes, banco-de-dados/23-cdc-captura-de-mudancas]
---

# Escalando o memcache no Facebook

## Contexto e escala

O Facebook, maior rede social da época, descreveu no NSDI 2013 (paper de Rajesh Nishtala e outros, 13 autores do Facebook) como usava o memcached, tabela hash em memória de servidor único, como bloco para construir um armazenamento chave-valor distribuído. Números do paper: "bilhões de requisições por segundo", "trilhões de itens" e mais de um bilhão de usuários. Uma página popular busca em média 521 itens distintos no cache (percentil 95: 1.740 itens), em lotes de 24 chaves por requisição em média (percentil 95: 95 chaves).

O perfil de carga que molda tudo: usuários consomem uma ordem de grandeza mais conteúdo do que criam, então a carga é dominada por leitura, e os dados vêm de fontes heterogêneas (bancos MySQL, HDFS, serviços de backend). O cache é do tipo look-aside sob demanda: o servidor web lê a chave, em caso de miss busca na fonte e preenche; na escrita, grava no banco e envia um **delete** ao cache (e não um update, porque o delete é idempotente).

A arquitetura cresce em três escalas, e o paper organiza as soluções por elas: um cluster (latência e carga), uma região com vários clusters de frontend (replicação) e várias regiões (consistência). Em cada região há um cluster de armazenamento com os bancos e vários clusters de frontend (web + memcached); uma região é a mestre e as demais têm réplicas somente de leitura do MySQL.

## O problema

Um cache look-aside simples funciona num servidor. O que quebra ao multiplicar por milhares de máquinas e por regiões:

1. **Latência e incast.** Uma página faz centenas de gets; como as chaves se distribuem por hash consistente entre centenas de servidores memcached, todo servidor web fala com todo servidor de cache em curto intervalo. Respostas chegando juntas saturam switches (incast) e um único servidor pode virar gargalo.
2. **Carga no banco por miss.** Chave quente com muita leitura e escrita é invalidada o tempo todo (thundering herd), e escritas concorrentes reordenadas podem deixar um valor velho no cache (stale set).
3. **Falhas.** Servidor de cache indisponível devolve misses ao banco, com risco de falha em cascata.
4. **Replicação entre clusters.** Cada cluster guarda cópias; é preciso invalidar todas, sem inundar a rede entre clusters e sem perder deletes.
5. **Consistência multi-região.** Réplicas de banco atrasam; uma invalidação que chega antes do dado replicado faz o cache ser repreenchido com valor velho.

O paper declara o critério de projeto: a probabilidade de ler dado velho transitório é tratada como um parâmetro a ser ajustado, "como a responsividade", em troca de proteger o armazenamento de carga excessiva. Consistência eventual com melhor esforço, priorizando desempenho e disponibilidade.

## Por que a solução óbvia falhou

**Comprar mais servidores web e de cache num cluster só.** O paper diz que escalar ingenuamente "não elimina todos os problemas": itens muito pedidos só ficam mais populares com mais servidores web, e o incast piora conforme cresce o número de servidores memcached. Daí a divisão em vários clusters de frontend, trocando replicação de dados por domínios de falha menores, rede tratável e menos incast.

**Reabsorver as chaves de um servidor que caiu rehashando entre os restantes.** O paper rejeita isso: o acesso às chaves é desigual (uma única chave pode responder por 20% das requisições de um servidor), e o servidor que herdar a chave quente pode sobrecarregar, gerando cascata. A alternativa adotada leva a carga a máquinas ociosas dedicadas (Gutter, abaixo).

**Os próprios clientes invalidarem todos os clusters.** O paper compara com o pipeline de invalidação por daemon: os servidores web seriam piores em agrupar deletes (mais pacotes) e, se houvesse erro sistêmico (deletes mal roteados por erro de configuração), a recuperação exigiria reinício gradual de toda a infraestrutura de memcache. Embutir o delete no SQL, gravado no log confiável do banco, permite reexecutar (replay) invalidações perdidas.

**Servir sempre dado fresco.** As ideias com semântica mais estrita "raramente saem da fase de projeto porque ficam proibitivamente caras" nesse volume de dados.

## Solução recomendada

O que o Facebook fez, por escala:

**Dentro do cluster.**

- **Cliente com a complexidade, servidor simples.** Os memcached não conversam entre si; a lógica (serialização, roteamento, tratamento de erro, lotes) fica num cliente sem estado, em biblioteca ou no proxy **mcrouter**. Chamadas são organizadas num grafo de dependências (DAG) para buscar o máximo de itens em paralelo.
- **UDP para gets, TCP para sets/deletes.** Gets por UDP, direto do servidor web, sem conexão. Sob pico, 0,25% dos gets são descartados; o cliente trata como miss, mas não grava no cache depois de buscar no banco, para não agravar. Sets e deletes vão por TCP via mcrouter no mesmo host (que também agrega conexões). O paper mede até 20% de redução de latência com UDP.
- **Janela deslizante contra incast.** O cliente limita requisições pendentes, com janela que cresce devagar no sucesso e encolhe na perda, parecido com o controle de congestionamento do TCP, mas valendo para todos os destinos.
- **Lease** (token de 64 bits por chave, devolvido no miss): resolve stale set (a gravação é rejeitada se um delete invalidou o token) e herd (o servidor emite um token por chave a cada 10 segundos por padrão; os demais esperam alguns milissegundos e tentam de novo). Valores recém-deletados ficam por pouco tempo numa estrutura própria e podem ser servidos como stale a quem tolera.
- **Pools separados** por padrão de acesso e custo de miss (um pool "wildcard" padrão, um pequeno para chaves muito acessadas com miss barato, um grande para chaves raras com miss caro), porque chaves de baixa rotatividade valiosas eram despejadas por chaves de alta rotatividade já sem uso. **Replicação dentro do pool** quando a aplicação busca muitas chaves juntas, o conjunto cabe em um ou dois servidores e a taxa de requisições excede um servidor: replicar reparte o tráfego, dividir o espaço de chaves não.
- **Gutter:** cerca de 1% dos servidores do cluster, reservados. Sem resposta, o cliente tenta o pool Gutter; se der miss, busca no banco e grava lá com expiração curta (sem necessidade de invalidação).

**Dentro da região.** Vários clusters de frontend compartilham um cluster de armazenamento. O **mcsqueal**, daemon em cada banco, lê o log de commits, extrai os deletes (as chaves a invalidar vêm embutidas nos comandos SQL) e os envia em lotes a mcrouters dedicados em cada cluster de frontend, que desempacotam e roteiam. **Regional pools** deixam vários clusters compartilharem o mesmo conjunto de servidores para dados grandes e raramente acessados. **Cold cluster warmup** deixa um cluster novo ou vazio ler do cluster quente em vez do banco, usando delete com hold-off de 2 segundos para evitar inconsistência permanente.

**Entre regiões.** Escritas de uma região não mestre usam um **remote marker**: o servidor (1) cria o marcador `rk` na região, (2) grava no mestre embutindo `k` e `rk` a invalidar no SQL e (3) apaga `k` no cluster local. Num miss de `k`, se `rk` existe, a consulta vai ao mestre; senão, à réplica local. Troca-se latência em miss por menor chance de ler dado velho. Invalidações compartilham o mesmo canal da replicação do banco.

```mermaid
sequenceDiagram
    participant W as Web (região não mestre)
    participant C as memcache (cluster local)
    participant R as memcache regional (marcador rk)
    participant M as MySQL mestre
    participant S as mcsqueal + mcrouter
    participant L as MySQL réplica local

    W->>R: set marcador rk
    W->>M: UPDATE ... (SQL embute delete de k e rk)
    W->>C: delete k
    M-->>L: replicação (com atraso)
    M->>S: log de commit: deletes de k, rk
    S->>C: delete k (em lote, via mcrouter)
    S->>R: delete rk (quando a réplica alcançou)
    W->>C: get k
    C-->>W: miss + lease
    W->>R: rk existe?
    alt rk existe (réplica pode estar velha)
        W->>M: lê do mestre
    else rk não existe
        W->>L: lê da réplica local
    end
    W->>C: set k com lease
```

Observação sobre o diagrama: a ordem entre o envio dos deletes e a chegada à réplica é simplificada. O paper afirma que o delete pelo daemon evita a corrida em que a invalidação chega antes do dado replicado e que o daemon é implantado também nas réplicas para difundir os deletes nas regiões de réplica; a sequência exata é **inferência** de leitura do texto.

**Melhorias no servidor único.** Tabela hash com expansão automática, multithread, uma porta UDP por thread e, depois, trava de granularidade fina.

## Resultados

Só números do paper:

- Leases: pico de consultas ao banco em chaves propensas a herd (observadas por uma semana) caiu de 17 mil/s para 1,3 mil/s.
- Gutter: reduz em 99% a taxa de falhas visíveis ao cliente e converte 10% a 25% das falhas em hits por dia; se um servidor falha por completo, o hit rate do Gutter passa de 35% em menos de 4 minutos e costuma chegar perto de 50%.
- Invalidação: o agrupamento do mcsqueal deu 18 vezes mais deletes por pacote (mediana). Só 4% dos deletes emitidos invalidam algo de fato.
- Regional pool: a categoria de itens movida para pool regional ocuparia 25% do pool wildcard de cada cluster; a banda entre clusters é 40% menor, em média, que dentro de um cluster.
- Cold cluster warmup: o cluster volta à capacidade plena em algumas horas em vez de alguns dias.
- Servidor único: o travamento de granularidade fina elevou o pico de gets com hit de 600 mil para 1,8 milhão de itens/s (misses: 2,7 para 4,5 milhões); UDP superou TCP em 13% em gets simples e 8% em multigets de 10 chaves (testes de laboratório).

## Lição reaproveitável

Padrão: **cache como componente de um sistema distribuído, com proteção explícita do banco e consistência tratada como parâmetro**.

1. Ponha a complexidade no cliente sem estado e mantenha o servidor de cache simples.
2. Trate cada modo de falha do cache como ameaça ao banco: lease contra herd, Gutter contra falha de nó, pools contra interferência, janela contra incast.
3. Prefira **delete** a update no cache (idempotente, convergente) e propague invalidações a partir do log de commits do banco, não da aplicação: o log é durável e permite replay.
4. Decida quanta defasagem tolera e pague só por isso: marcador remoto custa latência no miss em troca de menos leitura velha.

**Quando aplicar:** carga dominada por leitura, miss caro, vários clusters ou regiões, dado que tolera defasagem de milissegundos a segundos.

**Quando não aplicar:** dado que exige leitura estritamente atual (saldo, estoque), ou escala pequena em que um cache simples com TTL basta. Várias peças (Gutter, mcsqueal, marcadores) só se justificam pelo volume do Facebook; o paper afirma que "simplicidade é vital" nas lições finais, e isso vale como cautela contra copiar o desenho inteiro (a leitura de que não vale copiar tudo é **inferência**).

## Como usar numa entrevista

Cite em: "projete um cache distribuído", "como evitar que miss derrube o banco", "invalidação de cache entre data centers", "projete o feed/timeline de rede social" e "consistência multi-região com réplicas atrasadas".

Frase pronta: "No Facebook, o cache é look-aside com delete na escrita, e a invalidação sai do log de commits do banco via daemon, em lotes, então perde-se pouco e dá para reexecutar. Para chave quente uso lease, que no paper derrubou o pico de consultas ao banco de 17 mil para 1,3 mil por segundo. Para falha de nó uso um pequeno pool Gutter, em vez de rehashar e passar a chave quente a outro servidor."

Aprofundamentos que o entrevistador pode puxar: por que delete e não update; o que acontece se o delete se perder; como evitar leitura da própria escrita velha numa região de réplica (remote marker); como aquecer um cluster novo.

## Ligações com o Atlas

- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): como as chaves se espalham pelos servidores e por que a chave quente quebra o rehash.
- [Invalidação e consistência de cache](../../assuntos/escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache.md): delete versus update e corridas entre leitura e escrita.
- [Stampede e modos de falha de cache](../../assuntos/escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache.md): thundering herd, lease e proteção do banco.
- [Cache distribuído](../../assuntos/escalabilidade-e-performance/20-cache-distribuido.md): cache em cluster, proxy e topologia.
- [Consistência eventual na prática](../../assuntos/sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica.md): defasagem como parâmetro de projeto.
- [Consistência de dados entre regiões](../../assuntos/sistemas-distribuidos-e-consistencia/21-consistencia-de-dados-entre-regioes.md): réplica atrasada e leitura da própria escrita.
- [CDC: captura de mudanças](../../assuntos/banco-de-dados/23-cdc-captura-de-mudancas.md): derivar invalidações do log de commits do banco.
- Perguntas relacionadas: [Cache distribuído](../system-design/13-cache-distribuido.md), [Cache stampede após expiração](../incidentes/04-cache-stampede-apos-expiracao.md), [Cache servindo dado velho](../incidentes/16-cache-servindo-dado-velho.md).

## Referências

**Artigos/papers**
- Rajesh Nishtala et al., *Scaling Memcache at Facebook*, NSDI 2013 — https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf — embasa: toda a arquitetura (look-aside, UDP/TCP, janela, leases, pools, Gutter, mcsqueal, regional pools, cold warmup, remote markers) e todos os números de resultados (fonte primária da empresa)

**Blogs**
- Engineering at Meta, *Introducing mcrouter: A memcached protocol router for scaling memcached deployments*, 15/09/2014 — https://engineering.fb.com/2014/09/15/web/introducing-mcrouter-a-memcached-protocol-router-for-scaling-memcached-deployments/ — embasa: papel do mcrouter (agregação de conexões, roteamento por prefixo, pools replicados, failover, warm-up de cache frio) e pico próximo de 5 bilhões de requisições por segundo (fonte primária da empresa)

**Sites/guias de referência**
- USENIX, página da sessão do NSDI '13 — https://www.usenix.org/conference/nsdi13/technical-sessions/presentation/nishtala — embasa: referência de publicação do paper (conferência e autores)
- Facebook, wiki do projeto mcrouter — https://github.com/facebook/mcrouter/wiki — embasa: lista de recursos do proxy (pools replicados e fragmentados, failover com monitoramento de saúde, warm-up de cache frio, fluxo confiável de deletes)
