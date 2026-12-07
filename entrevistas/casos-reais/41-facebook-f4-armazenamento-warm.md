---
categoria: casos-reais
slug: facebook-f4-armazenamento-warm
titulo: "f4: armazenamento de blobs mornos do Facebook"
empresa: "Facebook"
ano: 2014
dificuldade: staff
frequencia: media
atlas: [componentes-comuns-de-produto/02-armazenamento-de-arquivos-e-metadados, custo-e-eficiencia/12-custo-de-armazenamento-e-de-dados, ciclo-de-vida-dos-dados/08-arquivamento-de-dados, banco-de-dados/17-replicacao-e-replicas-de-leitura, resiliencia-e-tolerancia-a-falhas/02-modos-de-falha-em-sistemas-distribuidos]
---

# f4: armazenamento de blobs mornos do Facebook

## Contexto e escala

O Facebook guarda BLOBs (Binary Large OBjects): dados binários imutáveis, criados uma vez, lidos muitas vezes, nunca modificados e às vezes apagados (fotos, vídeos, documentos, anexos de chat, traces, heap dumps). Em fevereiro de 2014 eram mais de 400 bilhões de fotos.

O sistema original, o Haystack, existia havia mais de sete anos e foi desenhado para cargas limitadas por IO: reduz as leituras de disco por BLOB para quase sempre uma e **replica três vezes** os dados. O paper do Haystack (OSDI 2010) explica a origem: num filesystem POSIX, ler uma foto exigia vários acessos a disco só para metadados (nome para inode, leitura do inode, leitura do arquivo); o Haystack guarda o metadado em memória e faz no máximo uma operação de disco por leitura. O paper do f4 (OSDI 2014, Muralidhar et al.) descreve o sistema que passou a guardar os BLOBs "mornos": em produção havia mais de 19 meses e armazenava mais de 65 PB de dados lógicos.

## O problema

O custo de armazenamento virou dominante e a carga de leitura dos BLOBs mudou. O fator efetivo de replicação do Haystack é 3 réplicas × 1,2 do RAID-6 em cada nó = **3,6** (ou seja, 3,6 bytes físicos por byte lógico). Esse custo é justificável para dado novo e muito lido, mas "há um número grande e crescente de BLOBs com baixa taxa de requisição", e para eles a replicação tripla superdimensiona o armazenamento: paga-se por throughput que ninguém usa.

O paper mede o fenômeno com dados de produção (amostra de 0,1% das leituras em duas semanas):

- Há correlação forte entre idade e temperatura (taxa de requisição). Para os nove tipos analisados, conteúdo com menos de um dia recebe mais de 100 vezes a taxa de requisição de conteúdo com um ano; para oito tipos, a taxa cai uma ordem de grandeza em menos de uma semana.
- A taxa de deleção também cai com a idade: a maior parte das deleções é de BLOBs jovens.
- O fim do "quente": cerca de um mês para a maioria dos tipos, três meses para fotos, e fotos de perfil nunca saem do Haystack.
- Na faixa mais antiga medida, mais de 80% dos objetos de todos os tipos são mornos; no intervalo mais recente, mais de 89%.

## Por que a solução óbvia falhou

**Solução óbvia 1: continuar com 3 réplicas para tudo.** Funciona e dá tolerância a falhas, mas custa 3,6× o tamanho lógico para dados que raramente são lidos. O paper chama isso de limitação principal do Haystack: otimizado para IOPS, não para eficiência de armazenamento.

**Solução óbvia 2: mover tudo o que esfria para armazenamento frio.** O paper define frio como sistema que pode levar horas ou dias para devolver o dado, tempo inaceitável para requisições de usuário; o morno precisa continuar com baixa latência.

**Solução óbvia 3: aplicar codificação de apagamento (erasure coding) em todo o corpus.** O paper registra que a codificação de apagamento dá confiabilidade com menos bytes, ao custo de reconstrução mais lenta e de menor vazão máxima de leitura. **Inferência:** em dado quente isso estouraria o throughput exigido, por isso a separação por temperatura é parte da solução, não um detalhe.

## Solução recomendada

O que o Facebook fez: **separar o armazenamento por temperatura e dar ao dado morno um sistema próprio, mais barato, com tolerância a falhas por codificação e não por réplica cheia.**

**Arquitetura geral.** Criações entram no Haystack (quente). Um *router tier* esconde de clientes qual sistema guarda o BLOB, o que permite migrar volumes de um sistema para outro de forma transparente. Um *transformer tier* faz transformações caras (redimensionar e cortar fotos) fora dos nós de armazenamento, para que cada camada escale sozinha. Uma pilha de cache (CDN e caches) reduz a carga: reduz a taxa de requisição aos BLOBs para cerca de 30% do que seria, e para cerca de 55% nos BLOBs com mais de 3 meses.

**Volumes.** BLOBs são agrupados em volumes lógicos, que ficam bloqueados (só leitura e delete) ao atingir cerca de 100 GB. Só volumes bloqueados migram para o f4, o que dispensa escritas no f4.

**Células do f4.** Cada célula vive num data center e usa hardware homogêneo (no desenho atual, 14 racks de 15 hosts, 30 discos de 4 TB por host). Os dados de um volume são codificados com **Reed-Solomon (10, 4)**: a cada 10 blocos de dados, 4 de paridade; tolera a perda de até 4 blocos por faixa, com os blocos distribuídos em racks diferentes. Fator dentro da célula: 14/10 = **1,4**. Os arquivos de índice, minúsculos, continuam triplamente replicados.

**Resiliência a data center por XOR.** Cada volume é pareado com um "buddy" em outra região, e o XOR dos dois é guardado numa terceira. Perdida uma região, o dado é reconstruído a partir do XOR e do buddy. Fator: (1,4 × 2 + 1,4) / 2 = **2,1**. Antes disso, a primeira versão em produção usava duas células em data centers diferentes, com fator 1,4 × 2 = **2,8**.

**Simplificações possíveis por ser dado morno.** Leituras e deleções: o f4 é só leitura; a deleção lógica é feita apagando a chave de criptografia do BLOB, e o espaço físico não é recuperado (a deleção é rara). Um nó de *rebuilder* sem armazenamento, com muita CPU, reconstrói blocos em segundo plano e se limita para não prejudicar requisições de usuário.

```mermaid
flowchart TB
    U[Usuário] --> CDN[CDN e pilha de cache<br/>reduz requisições a ~30%]
    CDN --> R[Router tier<br/>esconde onde está o BLOB]
    R --> T[Transformer tier<br/>resize e corte]
    R -- BLOBs novos e quentes<br/>3 réplicas x RAID-6 = 3,6 --> H[(Haystack)]
    R -- volumes bloqueados<br/>após ~1 a 3 meses --> F4
    subgraph F4[f4 warm]
        direction LR
        A[Célula A<br/>RS 10,4 = 1,4] --- B[Célula B<br/>RS 10,4 = 1,4]
        B --- X[Célula C<br/>XOR de A e B]
    end
    H -. migração de volume cheio .-> F4
```

## Resultados

Medidos no paper:

- Fator efetivo de replicação de 3,6 (Haystack) para 2,8 e depois 2,1 no f4. O abstract fala em "2,8 ou 2,1" porque o 2,1 estava em implantação parcial.
- Economia: em 65 PB de dados lógicos, mais de 39 PB poupados a 2,8, mais de 87 PB que serão poupados a 2,1 e mais de 53 PB poupados "hoje" com o 2,1 parcialmente implantado. Nesse cálculo entram 6,8% de espaço ocupado por dados apagados que o f4 não recupera.
- Latência de leitura local: mediana de 14 ms no Haystack e 17 ms no f4; no f4, menos de 30 ms para 80% das leituras e 80 ms para 99%.
- Carga: pico semanal de 3,5 IOPS/TB no nível do rack, 4,1 no nível da máquina e 8,5 no nível do disco, contra o limite de 20 IOPS/TB dimensionado para o f4 (discos de 4 TB entregam no máximo 80 IOPS com latência aceitável).
- Falhas: taxa anual de falha de disco de cerca de 1%; um exercício deliberado que reconstruiu o equivalente a dois hosts (240 TB) em segundo plano durante 3 dias elevou o p99 para 500 ms. Num episódio de lote de discos defeituosos com calor elevado, a taxa anualizada de falha subiu de cerca de 1% para mais de 60% por semanas, sem perda de dados porque os blocos buddy e XOR estavam em outras células.

## Lição reaproveitável

Padrão: **medir a temperatura dos dados e dar a cada faixa um sistema com o custo certo**.

1. Meça a distribuição de acesso por idade antes de otimizar; descubra onde está o ponto de corte quente/morno.
2. Dado que esfria e deixa de mudar admite um desenho mais simples: somente leitura, codificação de apagamento no lugar de réplicas inteiras, menos IOPS provisionados.
3. Separe camadas (cache, transformação, roteador, quente, morno) para trocar partes sem cliente notar.
4. Compartilhe tolerância a falhas por domínio: erasure coding para disco, host e rack; XOR para data center.

**Quando aplicar:** objetos imutáveis, curva de acesso fortemente decrescente com a idade, volume grande o bastante para que a economia pague a complexidade (petabytes).

**Quando não aplicar:** acesso uniforme (sem temperatura), objetos pequenos e mutáveis, escala em que o custo do disco extra é menor que o custo de operar dois sistemas. Em nuvem, é o que serviços de armazenamento de objetos oferecem como classes de armazenamento e ciclo de vida (**inferência**: a fonte não trata de nuvem pública); comprar a classe pronta costuma ser melhor que construir. Também há um custo: a reconstrução de um bloco lê vários blocos e consome IO e rede.

## Como usar numa entrevista

Cite em: "projete um armazenamento de fotos/arquivos", "como reduzir o custo de armazenamento", "replicação vs erasure coding", "camadas quente/morno/frio" e "tolerância a falhas em vários níveis (disco, rack, data center)".

Frase pronta: "Eu mediria a taxa de acesso por idade e separaria o dado em quente e morno. O Facebook mostrou que dados com mais de um mês recebem uma fração das leituras, então manteve o novo em replicação tripla (fator 3,6) e passou o morno a Reed-Solomon (10,4) com XOR entre regiões, fator 2,1, poupando mais de 53 PB sobre 65 PB lógicos com mediana de leitura de 17 ms."

O entrevistador pode puxar: por que não erasure coding também no quente (reconstrução lenta e menor vazão); o que acontece quando um disco falha (rebuilder reconstrói em segundo plano); como o f4 apaga dado sem reescrever volume (apaga a chave de criptografia); o que o XOR entre regiões protege e o que não protege (um data center de três).

## Ligações com o Atlas

- [Armazenamento de arquivos e metadados](../../assuntos/componentes-comuns-de-produto/02-armazenamento-de-arquivos-e-metadados.md): volumes, índice de BLOBs e objetos imutáveis.
- [Custo de armazenamento e de dados](../../assuntos/custo-e-eficiencia/12-custo-de-armazenamento-e-de-dados.md): fator de replicação como custo e classes por temperatura.
- [Arquivamento de dados](../../assuntos/ciclo-de-vida-dos-dados/08-arquivamento-de-dados.md): mover dado que esfria para camada mais barata.
- [Replicação e réplicas de leitura](../../assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md): replicação tripla como ponto de partida.
- [Modos de falha em sistemas distribuídos](../../assuntos/resiliencia-e-tolerancia-a-falhas/02-modos-de-falha-em-sistemas-distribuidos.md): falhas de disco, host, rack e data center, e falhas correlacionadas.
- Perguntas relacionadas: [Armazenamento de arquivos](../system-design/09-armazenamento-de-arquivos.md).

## Referências

**Artigos/papers**
- Subramanian Muralidhar et al., *f4: Facebook's Warm BLOB Storage System*, OSDI 2014 — https://www.usenix.org/system/files/conference/osdi14/osdi14-paper-muralidhar.pdf — embasa: todos os números e o desenho (3,6, 2,8, 2,1, Reed-Solomon (10,4), XOR, 65 PB, temperatura, latências, falhas) (fonte primária da empresa)
- Doug Beaver et al., *Finding a Needle in Haystack: Facebook's Photo Storage*, OSDI 2010 — https://www.usenix.org/legacy/event/osdi10/tech/full_papers/Beaver.pdf — embasa: por que o Haystack guarda metadados em memória e limita a leitura a uma operação de disco (fonte primária da empresa)

**Sites/guias de referência**
- Apache Hadoop, *HDFS Erasure Coding*, documentação oficial — https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-hdfs/HDFSErasureCoding.html — embasa: replicação 3x tem 200% de overhead contra no máximo 50% de erasure coding típico, custo de reconstrução (CPU, rede) e indicação para dados mornos e frios (o f4 foi construído sobre HDFS, segundo o paper)
