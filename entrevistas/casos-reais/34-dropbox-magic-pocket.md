---
categoria: casos-reais
slug: dropbox-magic-pocket
titulo: "Magic Pocket: o Dropbox sai da nuvem"
empresa: "Dropbox"
ano: 2016
dificuldade: staff
frequencia: alta
atlas: [componentes-comuns-de-produto/02-armazenamento-de-arquivos-e-metadados, banco-de-dados/18-sharding, banco-de-dados/17-replicacao-e-replicas-de-leitura, sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada, sistemas-distribuidos-e-consistencia/17-coordenacao-minima-e-monotonicidade, custo-e-eficiencia/12-custo-de-armazenamento-e-de-dados]
---

# Magic Pocket: o Dropbox sai da nuvem

## Contexto e escala

O Dropbox, serviço de sincronização e colaboração em arquivos, guarda dois tipos de dado: o conteúdo dos arquivos e os metadados (arquivos e usuários). Até 2015 o conteúdo ficava no Amazon S3 (armazenamento de objetos gerenciado) e os metadados e servidores web, em data centers próprios. Em março de 2016, no anúncio do projeto, a empresa informou: mais de 500 milhões de cadastros, mais de 500 PB de dados de usuários (eram cerca de 40 PB em 2012, mais de 12 vezes em 4 anos) e mais de 90% dos dados servidos pela infraestrutura própria, o Magic Pocket (MP).

O MP virou iniciativa grande no verão de 2013, entrou em "dark launch" (espelhando dados entre duas regiões) em agosto de 2014 e passou a servir arquivos exclusivamente de dentro de casa em 27/02/2015. A arquitetura foi descrita em maio de 2016, por James Cowling, num segundo post.

## O problema

Construir um armazenamento de blocos próprio, do zero, em escala de exabyte, com durabilidade praticamente infinita (a fonte brinca que perder dados por impacto de asteroide deveria ser mais provável do que por falha aleatória de disco), leitura de baixa latência mesmo para dados "frios" e uma equipe pequena (a maior parte do MP foi feita por menos de meia dúzia de pessoas, segundo o post). O workload tem forte localidade temporal: o arquivo é muito lido na primeira hora depois do upload (sincronização entre dispositivos) e raramente depois, mas quando alguém pede o arquivo de 1997, ele tem de vir rápido.

## Por que a solução óbvia falhou

A solução óbvia era continuar no S3. O anúncio dá dois motivos para sair: desempenho (customizar a pilha de ponta a ponta para o caso de uso do Dropbox, que é diferencial de produto) e custo unitário (com o volume e o perfil de uso próprios, hardware e software sob medida), sem publicar números de custo. A fonte também afirma que não havia no código aberto nada comprovado nessa escala, então tudo foi construído do zero.

Já dentro do projeto, o post de arquitetura descreve alternativas "óbvias" que o time recusou por complexidade:

- **Consenso distribuído (Paxos) e coordenação quorum-style em todo lugar:** o texto diz que reimplementar Paxos "é geralmente uma má ideia" e que o MP evita consenso e coordenação distribuída o máximo possível.
- **Uma tabela hash distribuída (ou trie) para o índice de blocos:** trocada por um cluster MySQL com sharding, que já era operado em milhares de nós no Dropbox.
- **Escrita por quorum no put** (gravar só em um subconjunto das réplicas, para reduzir cauda de latência): descartada, pois timeouts bem ajustados com retry em outro volume já davam latência de cauda baixa, com protocolo mais simples.

## Solução recomendada

O que o Dropbox fez de fato, em camadas.

**Modelo de dados.** Blocos imutáveis, criptografados e comprimidos, de até 4 MB, nomeados pelo SHA-256 do conteúdo. A mutabilidade fica acima, num sistema separado (FileJournal). Blocos são agregados em *buckets* de 1 GB (agrupados por horário de upload, sem relação de conteúdo); um bucket mora num *volume*, replicado ou com erasure coding, espalhado por máquinas físicas.

**Multi-zona.** Zonas nos EUA (oeste, centro, leste). Cada bloco é gravado de forma independente em pelo menos duas zonas; um daemon replica de forma assíncrona cada put para a outra zona em até 1 segundo, e esse atraso entra no modelo de durabilidade (por isso o dado é replicado amplamente dentro da zona de origem). Domínios administrativos separados evitam que erro de configuração ou congestionamento se propague entre zonas.

**Dentro da zona.**
- *Frontends*: recebem requisições e orquestram put/get.
- *Block Index*: mapeia `hash → cell, bucket, checksum`; é um MySQL com sharding atrás de uma camada RPC.
- *Cells*: clusters lógicos independentes de cerca de 50 PB brutos; para crescer, sobe-se uma nova cell.
- *OSDs*: caixas de disco "burras" (mais de 1 PB por máquina, mais de 8 PB por rack) que guardam blocos e não conhecem a topologia nem participam de protocolos distribuídos.
- *Replication Table*: MySQL pequeno, cabe em memória, com `bucket → volume` e `volume → OSDs, open, type, generation`.
- *Master*: um único por cell, o "zelador": monitora OSDs, dispara reparo, cria buckets, coleta lixo. Não está no plano de dados (se cair, a cell continua lendo e aceita escritas até acabarem os buckets abertos) e seu estado é todo reconstruível a partir da Replication Table. A centralização limita a cell a cerca de 100 PB (CPU e memória do Master); a fonte trata isso como aceitável porque cells múltiplas também isolam falhas.
- *Volume Managers*: movem e aplicam erasure coding nos volumes, na mesma máquina dos OSDs.

**Volumes abertos e fechados.** Só alguns volumes ficam "abertos" para escrita; os fechados são imutáveis e podem ser movidos livremente. Isso separa tráfego ao vivo de operações de fundo e permite protocolos de consistência simples. Dados recentes ficam replicados; depois os buckets são agregados e codificados com erasure coding para eficiência de armazenamento.

**Reparo.** O Master espera um OSD ficar 15 minutos fora (tempo de reiniciar sem reparo à toa, curto para reduzir a janela de vulnerabilidade), fecha os volumes do OSD, monta um plano de reconstrução que espalha leitura e escrita por centenas de OSDs (cada OSD guarda milhares de volumes) e manda os Volume Managers copiarem. O commit é: incrementar o *generation number* nos novos OSDs e atualizar a Replication Table. Se o Master morrer antes, o volume fica no local antigo e é reparado de novo por outro Master. O número de geração impede ambiguidade mesmo se o OSD "morto" voltar.

```mermaid
sequenceDiagram
    participant C as Cliente
    participant F as Frontend
    participant BI as Block Index (MySQL shardado)
    participant RT as Replication Table (MySQL)
    participant O as OSDs do volume aberto
    participant X as Replicação entre zonas

    C->>F: put(bloco, hash SHA-256)
    F->>BI: bloco já existe?
    BI-->>F: não
    F->>RT: volume aberto escolhido -> quais OSDs?
    RT-->>F: OSDs
    F->>O: store (cada OSD faz fsync antes de responder)
    alt algum OSD falhou
        F->>F: retry em outro volume (talvez outra cell)
    else todos confirmaram
        F->>BI: grava hash -> cell, bucket, checksum
        F-->>C: ok
        F-)X: replica assíncrona p/ outra zona (até 1 s)
    end
    Note over RT: Master (1 por cell) fora do caminho: fecha volumes, repara com generation++ e commita na Replication Table
```

## Resultados

Medidos, conforme as fontes:

- Mais de 90% dos dados de usuários servidos do MP em 7 de outubro de 2015, quase um mês antes da meta (30 de outubro), "sem grandes interrupções de serviço ou perda de dados" (afirmação do Dropbox).
- Crescimento de 40 PB (2012) para mais de 500 PB (2016); pico de transferência da rede de mais de meio terabit por segundo durante a migração.
- Durabilidade anual e disponibilidade de **projeto** (não medidas): mais de 99,9999999999% e mais de 99,99%.
- A fonte não publica economia em dinheiro nem latências.

Observação sobre escala: o anúncio fala em 500 PB e o post de arquitetura fala em passar de protótipos de dezenas de PB a "multi-exabyte" em cerca de 6 meses. Os dois textos usam termos diferentes; use 500 PB como o número medido da época e exabyte como a meta do projeto.

## Lição reaproveitável

Padrão: **coordenação centralizada tolerante a falha no plano de controle, componentes "burros" no plano de dados, estado em banco comum e imutabilidade para simplificar consistência.**

1. Dados imutáveis endereçados por conteúdo tornam replicação, mover e reparar baratos de provar corretos.
2. Um coordenador único é aceitável quando está fora do caminho quente, seu estado é reconstruível (soft state) e o limite de tamanho é conhecido e coberto por particionamento em unidades independentes (cells).
3. Commit de mudança de posição com *generation number* resolve o "nó fantasma" que volta.
4. Prefira banco operado e conhecido (MySQL com sharding) a um armazenamento novo quando o time é pequeno.

**Quando aplicar:** armazenamento de blobs/arquivos em escala em que o custo por byte e o controle de hardware justificam um time dedicado; cargas com localidade temporal forte (replicar o recente, codificar o antigo).

**Quando não aplicar:** a maioria das empresas. A própria fonte diz que só construiu porque nada aberto provado servia e porque o volume dava economia de escala; abaixo disso, armazenamento de objetos gerenciado vence em custo total. **Inferência:** o limite de ~100 PB por Master mostra o preço da centralização: se o plano de controle precisar crescer sem fatiar, o desenho muda.

## Como usar numa entrevista

Cite em: "projete um armazenamento de arquivos/objetos" (Dropbox, Drive), "como garantir durabilidade de 11 noves", "replicação versus erasure coding", "quando evitar consenso" e "build vs buy de infraestrutura".

Frase pronta: "Eu guardaria blocos imutáveis de até 4 MB endereçados por hash, agrupados em buckets de 1 GB, replicados enquanto quentes e com erasure coding depois, como o Dropbox no Magic Pocket. O índice de blocos é um MySQL com sharding, e a coordenação fica num Master por cluster, fora do plano de dados e com estado reconstruível, em vez de Paxos em tudo. Reparo commita com número de geração para que um nó que volte não cause ambiguidade."

Aprofundamentos prováveis: por que 15 minutos antes de reparar; o que acontece se o Master cair no meio de um reparo; custo de leitura em volume codificado quando um disco falha; como deduplicar blocos (put checa o índice antes).

## Ligações com o Atlas

- [Armazenamento de arquivos e metadados](../../assuntos/componentes-comuns-de-produto/02-armazenamento-de-arquivos-e-metadados.md): separação entre conteúdo em blocos e metadados, que o Dropbox leva ao extremo.
- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): o Block Index é um MySQL com sharding por hash do bloco.
- [Replicação e réplicas de leitura](../../assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md): replicação síncrona dentro da zona e assíncrona entre zonas.
- [Consenso e máquina de estados replicada](../../assuntos/sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada.md): o que o MP evitou ao trocar consenso por Master central.
- [Coordenação mínima e monotonicidade](../../assuntos/sistemas-distribuidos-e-consistencia/17-coordenacao-minima-e-monotonicidade.md): imutabilidade e número de geração como forma de coordenar pouco.
- [Custo de armazenamento e de dados](../../assuntos/custo-e-eficiencia/12-custo-de-armazenamento-e-de-dados.md): replicação para o dado quente, codificação para o frio.
- Perguntas relacionadas: [Armazenamento de arquivos](../system-design/09-armazenamento-de-arquivos.md), [Sharding vs replicação](../conceituais/05-sharding-vs-replicacao.md).

## Referências

**Artigos/papers**
- Wikipedia, *Erasure code* — https://en.wikipedia.org/wiki/Erasure_code — embasa: definição de erasure coding (recuperar a mensagem a partir de um subconjunto dos n símbolos) e seu uso como prática padrão em armazenamento

**Blogs**
- James Cowling (Dropbox), *Inside the Magic Pocket*, 2016 — https://dropbox.tech/infrastructure/inside-the-magic-pocket — embasa: modelo de dados, componentes, put/get/reparo, limites de cell e Master, escolha por MySQL e por evitar Paxos (fonte primária da empresa)
- Akhil Gupta (Dropbox), *Scaling to exabytes and beyond*, 2016 — https://dropbox.tech/infrastructure/magic-pocket-infrastructure — embasa: saída do S3, motivos, linha do tempo, 500 PB, 90% em 7/10/2015 e metas de durabilidade (fonte primária da empresa)
