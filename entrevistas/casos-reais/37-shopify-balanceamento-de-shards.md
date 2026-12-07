---
categoria: casos-reais
slug: shopify-balanceamento-de-shards
titulo: "Mover lojas entre shards sem downtime na Shopify"
empresa: "Shopify"
ano: 2021
dificuldade: senior
frequencia: media
atlas: [banco-de-dados/18-sharding, multi-tenancy/07-posicionamento-e-roteamento-de-tenants, banco-de-dados/23-cdc-captura-de-mudancas, concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves]
---

# Mover lojas entre shards sem downtime na Shopify

## Contexto e escala

A Shopify, plataforma de comércio eletrônico para milhões de lojistas, descreveu em 24 de setembro de 2021 (Paarth Madan) como rebalanceia sua frota de shards MySQL movendo lojas entre eles, online. A aplicação é organizada em **pods**: cada pod é uma instância isolada da Shopify com um shard MySQL e outros armazenamentos (Redis, Memcached), e abriga um subconjunto de lojas. Um balanceador de carga (NGINX com módulos de roteamento próprios) consulta uma **tabela de roteamento** (domínio para pod) e encaminha cada requisição ao pod certo. Como a loja (`shop_id`) é a entidade que identifica quase todos os modelos, `shop_id` é a chave de sharding. O post não informa o número de shards nem o tamanho dos bancos além do "terabyte-scale" do título.

## O problema

Lojas entram em shards arbitrários e crescem de formas diferentes; lojas pesadas podem acabar no mesmo shard. A fonte mostra um gráfico em que a diferença entre o shard menos usado e o mais usado era de quase 4 vezes. Isso gera dois riscos: shards sobrecarregados correm mais risco de falha e shards ociosos são desperdício. Há dois problemas a resolver: **quais lojas devem ficar em quais shards** e **como movê-las com o mínimo de indisponibilidade**. O movimento tem três restrições: disponibilidade (loja acessível durante a cópia), integridade (nenhuma perda ou corrupção, incluindo escritas feitas durante a cópia) e vazão (mover muitas lojas sem sobrecarregar a infraestrutura).

## Por que a solução óbvia falhou

Duas "óbvias" aparecem no texto:

- **Distribuir por número de lojas:** não funciona, porque o tamanho dos dados por loja varia muito. A estratégia anterior da Shopify classificava shards por padrão de uso (alto e baixo tráfego) a partir de histórico de utilização e movia, por exemplo, cada N-ésima loja de shards de alto tráfego para os de baixo; os movimentos eram simulados para validar a hipótese. A fonte diz que a estratégia foi eficaz, mas não é a única: pode-se otimizar por tamanho, GMV, tempo de mover, vendas relâmpago etc.
- **Parar a loja, copiar e religar:** a restrição de disponibilidade veda janela de parada, e copiar em terabyte leva tempo demais. A solução também não pode apenas copiar uma foto dos dados e trocar, porque a loja continua escrevendo durante a cópia. (O texto não descreve esse "congelar e copiar" como alternativa testada; é a leitura direta das restrições de disponibilidade e integridade.)

## Solução recomendada

O movimento de uma loja usa o **Ghostferry**, biblioteca de código aberto da própria Shopify que copia dados entre instâncias MySQL (surgiu na migração para a nuvem; a documentação do projeto diz que se inspira no gh-ost do GitHub, mas copia entre bancos diferentes e pode copiar só parte dos dados). São três fases.

**Fase 1: cópia em lotes e leitura do binlog, em paralelo.** O Ghostferry percorre as tabelas do shard de origem, seleciona as linhas com o `shop_id` da loja e grava no destino; cada lote vai numa transação própria. Para evitar corrupção por corrida, o `SELECT ... FOR UPDATE` trava as linhas lidas para escrita durante a transação. Ao mesmo tempo, ele lê o binlog (formato por linha) da origem, filtra só os eventos da loja e os aplica no destino. Pode copiar várias tabelas em threads concorrentes. A loja segue atendida pela origem durante toda essa fase.

**Fase 2: cutover.** Quando termina a cópia em lotes, resta a fila de eventos do binlog. Ela é considerada pequena quando a defasagem entre eventos gerados e aplicados é de segundos. Aí as escritas na origem precisam parar. Para garantir que nenhuma requisição ou job que altere a loja esteja rodando, a Shopify usa um **lock de múltiplos leitores e um escritor (MRSW) no nível da aplicação, apoiado em Redis**. Toda unidade de trabalho da loja segura a parte de leitor; o movedor espera os leitores soltarem e adquire a parte exclusiva. Jobs que não podem ser escopados a uma loja seguram um lock global equivalente. Se o movedor não conseguir o lock de escrita a tempo, o movimento **falha** (e a loja continua onde estava). Com as escritas paradas, o Ghostferry registra a última posição do binlog como coordenada de parada e processa a fila até ela.

**Fase 3: plano de controle, tráfego e limpeza.** A tabela de roteamento (num banco separado, sem sharding) passa a apontar a loja para o novo pod; só então o lock exclusivo é liberado, e as escritas retomam no destino. O único ponto de indisponibilidade é o cutover, desenhado para ser curto. Depois há verificação de que nenhuma consulta ainda chega à origem por um tempo e, só então, os dados obsoletos da origem são podados.

A fonte acrescenta verificação e correção: há verificadores antes, durante e depois da migração (corrupção, completude, autenticidade) e o algoritmo central do Ghostferry foi modelado em TLA+.

```mermaid
sequenceDiagram
    participant LB as Ingress + tabela de roteamento
    participant P1 as Pod 1 (origem)
    participant GF as Ghostferry
    participant P2 as Pod 2 (destino)
    participant L as Lock MRSW (Redis)

    LB->>P1: tráfego da loja segue na origem
    par Fase 1
        GF->>P1: SELECT por shop_id FOR UPDATE (lotes)
        GF->>P2: INSERT em transação por lote
    and
        P1-->>GF: eventos do binlog (só da loja)
        GF->>P2: aplica eventos
    end
    Note over GF: fila de binlog pequena (segundos)
    GF->>L: pede escritor (espera leitores saírem)
    L-->>GF: lock exclusivo (se não vier a tempo, o movimento falha)
    P1-->>GF: eventos até a coordenada final do binlog
    GF->>P2: aplica até a coordenada de parada
    GF->>LB: roteamento: loja -> Pod 2
    GF->>L: libera lock
    LB->>P2: escritas e leituras passam ao destino
    Note over P1: verifica ausência de consultas e depois poda dados obsoletos
```

## Resultados

- A fonte **não publica tempos de movimento, volume de lojas movidas nem duração do cutover**; ela diz apenas que o cutover é "curto" e que o movimento ocorre "com virtualmente zero downtime".
- Número medido, de **simulação** (não de movimentos reais): com a lista de lojas a mover proposta, a faixa entre o shard menos usado e o mais usado cairia de quase 4 vezes para perto de 2 vezes, com menos shards sub e superutilizados.
- Declaração de qualidade: suíte de verificadores e modelo TLA+ do algoritmo.

## Lição reaproveitável

Padrão: **cópia de dados quente (snapshot em lotes + replay do log de mudanças) seguida de um cutover curto e exclusivo, com a troca atômica do ponteiro de roteamento no plano de controle.** O dado é movido sem o usuário ver; a única janela é o intervalo do lock exclusivo.

**Quando aplicar:** multi-tenancy com sharding por tenant, em que o tenant é a unidade natural e o roteamento é uma tabela editável (não uma função de hash fixa); rebalanceamento de carga, isolamento de tenant barulhento, mudança de região.

**Quando não aplicar:** se o sharding é por hash fixo (hash consistente), mover tenant individual não é possível sem remapear chaves (**inferência**: é o contraste com a tabela de roteamento da Shopify). Também não serve se a aplicação não consegue garantir exclusividade de escrita por tenant: sem o lock de aplicação, a coordenada de parada do binlog não basta. E dados que referenciam entidades de outro tenant exigem tratar o vínculo antes.

## Como usar numa entrevista

Cite em: "como rebalancear shards", "projete um SaaS multi-tenant", "mover um cliente grande para outro banco sem parar", "CDC para migração" e "como evitar perda de escrita no cutover".

Frase pronta: "Eu manteria uma tabela de roteamento tenant para shard, copiaria o tenant em lotes e repetiria o binlog filtrado no destino, como o Ghostferry da Shopify faz. Quando a fila de replay chega a poucos segundos, tomo um lock exclusivo de escrita no nível da aplicação, aplico até a posição final do binlog, troco a rota e libero o lock. Se o lock não vier a tempo, aborto e o tenant continua na origem."

Aprofundamentos: como garantir que nenhum job escreva durante o lock; verificação de consistência após a cópia; limpeza do dado obsoleto; escolha de quais tenants mover (por tamanho, tráfego, GMV).

## Ligações com o Atlas

- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): `shop_id` como chave de sharding e o problema do desbalanceamento.
- [Posicionamento e roteamento de tenants](../../assuntos/multi-tenancy/07-posicionamento-e-roteamento-de-tenants.md): a tabela de roteamento como plano de controle.
- [CDC: captura de mudanças](../../assuntos/banco-de-dados/23-cdc-captura-de-mudancas.md): o replay do binlog que mantém o destino em dia.
- [Locks distribuídos, leases e fencing tokens](../../assuntos/concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens.md): o lock MRSW em Redis e o que ele garante e não garante.
- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): a alternativa de roteamento fixo, em contraste com a tabela editável.
- Pergunta relacionada: [Sharding vs replicação](../conceituais/05-sharding-vs-replicacao.md).

## Referências

**Blogs**
- Paarth Madan (Shopify), *Shard Balancing: Moving Shops Confidently with Zero-Downtime at Terabyte-scale*, 2021 — https://shopify.engineering/mysql-database-shard-balancing-terabyte-scale — embasa: pods, tabela de roteamento, as três fases, lock MRSW, cutover, verificadores, TLA+ e os gráficos de utilização (fonte primária da empresa)

**Sites/guias de referência**
- Shopify, *Ghostferry* (README do repositório) — https://raw.githubusercontent.com/Shopify/ghostferry/main/README.md — embasa: o que é o Ghostferry, a inspiração no gh-ost, a diferença (cópia parcial entre bancos) e o modelo TLA+ do algoritmo, com a ressalva de que o modelo não é prova do código
- Shopify Engineering, *A Pods Architecture To Allow Shopify To Scale* — https://shopify.engineering/a-pods-architecture-to-allow-shopify-to-scale — embasa: por que o shard virou um pod isolado (2015 sharding, 2016 pods, recursos compartilhados falando com um pod por vez) (fonte primária da empresa)
