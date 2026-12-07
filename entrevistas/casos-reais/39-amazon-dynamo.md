---
categoria: casos-reais
slug: amazon-dynamo
titulo: "Dynamo: KV sempre disponível da Amazon"
empresa: "Amazon"
ano: 2007
dificuldade: staff
frequencia: alta
atlas: [escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, sistemas-distribuidos-e-consistencia/03-relogios-logicos-e-causalidade, sistemas-distribuidos-e-consistencia/05-cap-e-pacelc, sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica, sistemas-distribuidos-e-consistencia/09-quoruns, sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider, sistemas-distribuidos-e-consistencia/11-protocolos-epidemicos-e-associacao-ao-grupo]
---

# Dynamo: KV sempre disponível da Amazon

## Contexto e escala

Dynamo é o armazenamento chave-valor interno que a Amazon descreveu no SOSP 2007 (DeCandia, Vogels e outros). Não é o serviço DynamoDB da AWS: o paper descreve um sistema interno, usado por alguns serviços centrais da Amazon (a página da Amazon Science trata o DynamoDB num artigo à parte). **Inferência:** o desenho influenciou bancos NoSQL posteriores; a fonte não faz essa afirmação.

Escala citada no paper: a plataforma roda em dezenas de milhares de servidores em vários data centers, onde "componentes falham continuamente". Num único dia, o serviço de carrinho de compras atendeu dezenas de milhões de requisições que resultaram em bem mais de 3 milhões de checkouts, e o serviço de sessões tratou centenas de milhares de sessões ativas ao mesmo tempo. O requisito de latência era expresso no percentil 99,9, não na média (exemplo de SLA do paper: resposta em 300 ms para 99,9% das requisições, com carga de pico de 500 req/s do cliente).

## O problema

A Amazon precisava de um armazenamento para serviços como carrinho, sessões, lista de mais vendidos e catálogo, com três exigências simultâneas: nunca recusar uma escrita (um cliente tem de conseguir adicionar item ao carrinho mesmo com disco falhando ou rede particionada), escalar horizontalmente de forma incremental e operar com pouca administração manual. O acesso é só por chave, sobre objetos pequenos (menos de 1 MB), sem transações entre itens e sem esquema relacional.

## Por que a solução óbvia falhou

**Solução óbvia: banco relacional replicado com consistência forte.** O paper diz que os sistemas replicados tradicionais priorizam consistência forte e, para garanti-la, recusam acesso ao dado quando não conseguem ter certeza de que está correto. Isso, na prática, é indisponibilidade durante falhas de servidor e de rede. Além disso, o modelo relacional e as tecnologias de replicação disponíveis eram limitados em escalar para fora, e o custo e a complexidade de operar um RDBMS para quem só precisa de `get`/`put` por chave eram desproporcionais.

O ponto de partida do projeto é uma escolha explícita de CAP: quando há partição, a Amazon prefere aceitar a escrita e resolver divergência depois a recusar o cliente. O paper dá o exemplo do carrinho, que deve aceitar adições e remoções mesmo durante falhas. **Inferência:** recusar a atualização custa venda, enquanto um item removido que reaparece custa um clique. O paper reconhece o preço: itens deletados podem ressurgir.

## Solução recomendada

O Dynamo combina técnicas conhecidas de sistemas distribuídos. Cada uma resolve um problema específico:

| Problema | Técnica |
|---|---|
| Particionar com crescimento incremental | Hash consistente com nós virtuais (cada máquina assume vários tokens no anel) |
| Alta disponibilidade para escrita | Réplicas em N nós seguintes no anel; quórum configurável (N, R, W) |
| Falha temporária | Sloppy quorum e hinted handoff |
| Versões divergentes | Vector clocks; reconciliação na leitura (read repair), pela aplicação ou por "última escrita vence" |
| Falha permanente e divergência residual | Anti-entropy com árvores de Merkle |
| Membros e falhas | Protocolo de gossip; entrada e saída de nós por comando explícito do administrador |

**Replicação e quórum.** Cada chave tem uma lista de preferência com os N nós responsáveis (N = 3 é o valor típico). A leitura espera R respostas e a escrita espera W; configuração comum em produção: (N, R, W) = (3, 2, 2). Quem quer máxima disponibilidade de escrita pode usar W = 1; quem quer um mecanismo de leitura rápida usa R = 1 e W = N (caso de catálogo de produtos).

**Sloppy quorum e hinted handoff.** Se um dos N nós está fora, a escrita vai ao próximo nó saudável do anel, com uma "dica" do dono original; quando o dono volta, a réplica é devolvida. É assim que a escrita não falha por falha temporária.

**Versionamento.** Cada `put` carrega o contexto (vector clock) da versão lida. Se duas versões não têm relação causal, o `get` devolve todas e a aplicação reconcilia. O carrinho, por exemplo, faz a união dos itens. Há ainda o modo "última escrita vence por timestamp", usado por exemplo para sessões.

```mermaid
sequenceDiagram
    participant C as Cliente
    participant A as Coordenador (nó A)
    participant B as Nó B
    participant D as Nó D (substituto)
    participant X as Nó C (fora do ar)

    Note over A,X: lista de preferência da chave: A, B, C
    C->>A: put(chave, valor, contexto)
    A->>A: grava com novo vector clock
    A->>B: replica
    A--xX: indisponível
    A->>D: replica com dica "dono: C"
    B-->>A: ok
    D-->>A: ok
    A-->>C: sucesso (W = 2 satisfeito)
    Note over D,X: depois, C volta
    D->>X: hinted handoff: devolve a réplica
    Note over C,B: leitura posterior: get lê R réplicas,<br/>devolve versões concorrentes e faz read repair
```

**Operação.** A escolha de cada nó coordenador de escrita é o nó que respondeu mais rápido à leitura anterior (aumenta a chance de read-your-writes e reduz variabilidade no percentil 99,9). Escritas podem passar por um buffer em memória, trocando durabilidade por latência.

## Resultados

Medidos no paper:

- Durante 24 h de observação do carrinho: 99,94% das requisições viram exatamente uma versão; 0,00057% viram duas, 0,00047% três e 0,00009% quatro. Divergência é rara; segundo o paper, ela cresce com o número de escritores concorrentes, não com falhas.
- Disponibilidade: aplicações receberam resposta com sucesso (sem timeout) em 99,9995% das requisições, e nenhum evento de perda de dados havia ocorrido até a data do paper.
- Latência no pico de dezembro de 2006: o percentil 99,9 ficou em torno de 200 ms, uma ordem de grandeza acima da média; o paper atribui isso a variação de carga, tamanho dos objetos e localidade de acesso.
- Buffer de escrita em memória reduziu o percentil 99,9 por um fator de 5 no pico, mesmo com buffer de mil objetos, ao custo de poder perder escritas se o servidor cair.

## Lição reaproveitável

Padrão: **disponibilidade primeiro, com divergência detectada por versionamento e resolvida onde há conhecimento de negócio**.

1. Escolha explicitamente o lado do CAP por caso de uso; o Dynamo expõe (N, R, W) como botões por instância.
2. Se a divergência é rara, é mais barato reconciliá-la na leitura do que impedi-la na escrita.
3. Quem sabe fundir é a aplicação (carrinho = união); "última escrita vence" é só para dados cujo descarte da versão antiga é aceitável.
4. Falhas transitórias não devem provocar rebalanceamento (por isso a entrada e a saída de nós são explícitas); falhas longas são tratadas por anti-entropy.

**Quando aplicar:** acesso por chave, objetos pequenos, escrita que não pode falhar, tolerância a leituras desatualizadas, conflitos com regra de fusão clara.

**Quando não aplicar:** invariantes entre itens (saldo, estoque, unicidade), transações, consultas por atributo, ou equipes que não querem escrever lógica de reconciliação. Vector clocks crescem com muitos coordenadores (o paper trunca o relógio) e "itens deletados reaparecem" é inaceitável em vários domínios. Com W + R > N você recupera uma sobreposição de quórum, mas o sloppy quorum e as falhas ainda permitem leituras antigas (**inferência**: o paper chama de "eventual", não de linearizável).

## Como usar numa entrevista

Cite em: "projete um key-value store distribuído", "carrinho de compras sempre disponível", "teorema CAP na prática", "como replicar sem líder", "como resolver conflitos de escrita concorrente" e "hash consistente com nós virtuais".

Frase pronta: "Para um carrinho eu escolheria disponibilidade: como no Dynamo, replico em N nós com quórum configurável, aceito a escrita com sloppy quorum e hinted handoff durante falhas, detecto divergência com vector clocks e a aplicação funde as versões, no carrinho com a união. A própria Amazon mediu que 99,94% das leituras viam uma única versão, então pagar a reconciliação só quando precisa compensa."

O entrevistador pode puxar: por que W + R > N não basta para consistência forte aqui (sloppy quorum); como evitar vector clocks gigantes; como o anti-entropy com árvores de Merkle compara réplicas sem trocar todos os dados; por que a entrada de nós é manual.

## Ligações com o Atlas

- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): o anel com nós virtuais.
- [Relógios lógicos e causalidade](../../assuntos/sistemas-distribuidos-e-consistencia/03-relogios-logicos-e-causalidade.md): vector clocks para detectar versões concorrentes.
- [CAP e PACELC](../../assuntos/sistemas-distribuidos-e-consistencia/05-cap-e-pacelc.md): a escolha de disponibilidade sob partição.
- [Consistência eventual na prática](../../assuntos/sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica.md): janela de inconsistência e read repair.
- [Quóruns](../../assuntos/sistemas-distribuidos-e-consistencia/09-quoruns.md): N, R, W e o sloppy quorum.
- [Conflitos em replicação multi-líder e sem líder](../../assuntos/sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider.md): reconciliação semântica e last-write-wins.
- [Protocolos epidêmicos e associação ao grupo](../../assuntos/sistemas-distribuidos-e-consistencia/11-protocolos-epidemicos-e-associacao-ao-grupo.md): gossip para membros e falhas.
- Perguntas relacionadas: [Key-value store](../system-design/15-key-value-store.md), [Consistent hashing](../conceituais/18-consistent-hashing.md), [Consistência eventual vs forte](../conceituais/02-consistencia-eventual-vs-forte.md).

## Referências

**Artigos/papers**
- Giuseppe DeCandia et al., *Dynamo: Amazon's Highly Available Key-value Store*, SOSP 2007 — https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf — embasa: todos os números e mecanismos (carrinho, SLA no percentil 99,9, (3,2,2), 99,94%, 99,9995%, fator 5 do buffer, hinted handoff, vector clocks, Merkle) (fonte primária da empresa)
- Amazon Science, página da publicação do Dynamo — https://www.amazon.science/publications/dynamo-amazons-highly-available-key-value-store — embasa: resumo oficial (abre mão de consistência em cenários de falha, versionamento e reconciliação assistida pela aplicação) e a distinção em relação ao DynamoDB (fonte primária da empresa)

**Blogs**
- Werner Vogels, *Eventually Consistent*, All Things Distributed, 2008 — https://www.allthingsdistributed.com/2008/12/eventually_consistent.html — embasa: definição de consistência eventual, janela de inconsistência, regra W + R > N e configurações típicas de N, R, W
