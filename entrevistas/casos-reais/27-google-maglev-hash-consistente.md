---
categoria: casos-reais
slug: google-maglev-hash-consistente
titulo: "Como o Google Maglev balanceia carga em software com hashing consistente"
empresa: "Google"
ano: 2016
dificuldade: staff
frequencia: media
atlas: [escalabilidade-e-performance/13-balanceamento-de-carga, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, escalabilidade-e-performance/09-desempenho-de-rede-e-comunicacao, infraestrutura-e-runtime/21-proxies-e-proxy-reverso, escalabilidade-e-performance/11-escala-vertical-e-horizontal]
---

# Como o Google Maglev balanceia carga em software com hashing consistente

## Contexto e escala

O Maglev é o balanceador de carga de rede do Google, descrito no paper do NSDI 2016. Roda em servidores Linux comuns, sem hardware dedicado, e atua em camada 3/4: recebe pacotes destinados a um endereço virtual (VIP) e os entrega a um dos endpoints do serviço. Segundo o paper, está em produção desde 2008, atende "quase todo" o tráfego de entrada dos usuários do Google e também o balanceamento do Google Cloud Platform.

Cada máquina Maglev satura um link de 10 Gbps mesmo com pacotes pequenos. Com pacotes de 100 bytes em média, isso equivale a processar 9,06 milhões de pacotes por segundo (Mpps), conta que o paper mostra.

## O problema

Balanceadores de hardware dedicados tinham quatro limites, segundo o paper: escala presa à capacidade de uma unidade, disponibilidade de apenas 1+1 (pares), pouca flexibilidade para modificar e upgrade caro (comprar e instalar hardware). A alternativa é um sistema distribuído de software em máquinas comuns, mas isso cria dois desafios que o paper nomeia: cada máquina precisa de vazão alta (a capacidade total é N × T, e se T for baixo o sistema fica antieconômico) e o conjunto precisa manter a persistência de conexão: todos os pacotes de uma conexão TCP têm de ir ao mesmo endpoint, mesmo com máquinas Maglev entrando e saindo, backends caindo e roteadores redistribuindo tráfego.

## Por que a solução óbvia falhou

O paper discute duas opções ingênuas, cada uma com falha concreta:

1. **Só rastrear conexões em cada Maglev.** Uma tabela por máquina guarda o backend escolhido para cada conexão (chave: hash da 5-tupla). Funciona enquanto todos os pacotes da conexão chegam à mesma máquina. Mas o roteador distribui pacotes por ECMP (multicaminho de custo igual), e qualquer mudança no conjunto de Maglevs (atualização com reinício em sequência, que pode durar mais de uma hora, adição ou troca de máquinas) embaralha o tráfego em larga escala. A nova máquina não tem a entrada da conexão e, se o conjunto de backends também mudou, a conexão quebra. A tabela também tem tamanho finito: sob carga alta ou SYN flood ela pode encher.
2. **Compartilhar o estado das conexões entre todos os Maglevs** (por exemplo, em uma tabela hash distribuída). O paper rejeita porque prejudicaria o desempenho do encaminhamento: o estado nem é compartilhado entre as threads da mesma máquina, justamente para evitar contenção.

Os algoritmos clássicos de hash consistente (Karger) e hash rendezvous também não bastam: foram desenhados para minimizar perturbação em caches web com poucos servidores, e para o equilíbrio de carga que o Maglev exige precisariam de tabelas enormes (ver Resultados).

## Solução recomendada

O que o Google fez, em duas camadas de proteção da conexão e um fluxo de pacotes sem o kernel:

**Camada 1: tabela de conexões local.** Cada thread de processamento tem a sua tabela (hash da 5-tupla para backend) para evitar contenção. Se há entrada e o backend segue saudável, reaproveita. Se não, consulta a camada 2 e grava a escolha. Assim o algoritmo roda uma vez por conexão e a escolha não muda por corrida com atualizações de saúde.

**Camada 2: hash consistente local ("Maglev hashing").** Para pacotes sem entrada na tabela (outra máquina atendia a conexão, tabela cheia), todos os Maglevs calculam a mesma resposta sem trocar estado. Cada backend gera uma lista de preferência de posições de uma tabela de busca de tamanho M (primo, M ≫ N): `permutation[i][j] = (offset + j × skip) mod M`, com `offset` e `skip` vindos de dois hashes do nome do backend. Os backends se revezam preenchendo sua próxima posição livre até a tabela encher. Resultado: cada backend ocupa ⌊M/N⌋ ou ⌈M/N⌉ posições, a diferença é de no máximo 1. A escolha final é `tabela[hash da 5-tupla mod M]`. Em prática o Google usa M > 100 × N, para garantir diferença de até 1% no espaço de hash entre backends, e 65.537 como tamanho padrão.

**Plano de pacotes.** O Maglev não usa a pilha TCP/IP do kernel. Um módulo de direcionamento calcula o hash da 5-tupla e distribui pacotes por filas de recepção, cada uma ligada a uma thread fixada em um núcleo. A thread casa o VIP, escolhe o backend, encapsula o pacote com GRE (a resposta volta direto ao cliente, sem passar pelo Maglev) e o devolve à placa de rede. O hash por 5-tupla no direcionamento reduz reordenação de pacotes dentro de uma conexão.

```mermaid
flowchart TD
    R[Roteador<br/>ECMP] --> N[Placa de rede<br/>sem kernel]
    N --> ST[Direcionamento:<br/>hash da 5-tupla]
    ST --> T1[Thread 1<br/>tabela de conexões própria]
    ST --> T2[Thread 2<br/>tabela de conexões própria]
    T1 --> Q{5-tupla na tabela<br/>e backend saudável?}
    Q -->|sim| E[Reusa backend]
    Q -->|não| H[Tabela Maglev hashing<br/>M posições]
    H --> G[Grava na tabela<br/>de conexões]
    E --> GRE[Encapsula em GRE<br/>e envia ao backend]
    G --> GRE
```

## Resultados

Dados do paper:

- **Vazão.** Uma máquina satura 10 Gbps com pacotes pequenos. A troca da pilha do kernel por acesso direto à placa (kernel bypass) aumentou a vazão por máquina em mais de cinco vezes. O limite superior medido, com a placa deixando de ser o gargalo, ficou ligeiramente acima de 15 Mpps, e o gargalo passa a ser o módulo de direcionamento.
- **Equilíbrio de carga.** Com 1.000 backends e tabela de 65.537 posições, o Maglev hashing distribui quase perfeitamente. Karger e rendezvous exigiriam superprovisionar os backends em 29,7% e 49,5%; com tabela de 655.373 posições, 10,3% e 12,3%. Como há uma tabela por VIP, o tamanho da tabela não pode crescer indefinidamente. O tempo de geração da tabela passa de 1,8 ms para 22,9 ms quando M sobe de 65.537 para 655.373.
- **Resiliência.** O paper mede a fração de posições da tabela que mudam quando backends falham: cresce com o número de falhas simultâneas e diminui com tabelas maiores. O Google aceita um pouco de perturbação porque as falhas simultâneas são raras e a tabela de conexões é a primeira defesa.
- **Operação.** A passagem de pares ativo-passivo para ECMP permitiu usar todas as máquinas e multiplicar a capacidade de um VIP pelo tamanho máximo do conjunto ECMP.

## Lição reaproveitável

**Padrão:** estado local mais determinismo compartilhado. Em vez de sincronizar estado entre nós (caro e contencioso), faça todos os nós calcularem a mesma função determinística sobre a mesma configuração: quem não tem o estado local chega à mesma resposta. Use o estado local como otimização e a função determinística como rede de segurança. E escolha o hash pelo objetivo: o Maglev troca um pouco de perturbação mínima por equilíbrio quase perfeito, porque superprovisionar backends custa mais do que redirecionar umas poucas conexões.

**Quando aplicar:** roteamento por chave em frota onde nós entram e saem (balanceadores L4, shards de cache, afinidade de sessão), sem estado compartilhado entre os nós de entrada.

**Quando não aplicar:** o balanceador precisa de decisão por conteúdo (L7, por caminho, cabeçalho), onde a 5-tupla não basta; frota pequena, em que round-robin ou ring hash simples bastam; e quando perturbação mínima vale mais que equilíbrio (cache com custo alto de miss). O Envoy documenta esse trade-off: o Maglev constrói a tabela e seleciona o host bem mais rápido que o ring hash, mas, ao remover hosts, move cerca de duas vezes mais chaves.

## Como usar numa entrevista

Cite em: "projete um balanceador de carga", "como o balanceador mantém conexões quando um servidor cai ou outro balanceador é adicionado", "hash consistente: o que fazer quando o equilíbrio é ruim" e "como escalar o próprio balanceador sem ponto único de falha".

Frase pronta: "Para não quebrar conexões, eu combinaria uma tabela de conexões local com hash consistente determinístico, como o Maglev do Google: todas as máquinas montam a mesma tabela de busca a partir da lista de backends, então se o roteador mandar o pacote para outra máquina ela escolhe o mesmo backend, sem compartilhar estado. O Google escolheu equilíbrio de carga acima de perturbação mínima, porque ring hash e rendezvous exigiriam superprovisionar de 10% a 50%."

Aprofundamentos prováveis: por que o tamanho da tabela é primo; o que acontece com conexões quando os conjuntos de Maglevs e de backends mudam juntos (o paper admite que algumas quebram); retorno direto do servidor (DSR).

## Ligações com o Atlas

- [Balanceamento de carga](../../assuntos/escalabilidade-e-performance/13-balanceamento-de-carga.md): algoritmos de distribuição e onde o balanceador entra na arquitetura.
- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): hash consistente, rendezvous e o trade-off entre equilíbrio e perturbação.
- [Desempenho de rede e comunicação](../../assuntos/escalabilidade-e-performance/09-desempenho-de-rede-e-comunicacao.md): custo da pilha do kernel e processamento de pacotes pequenos.
- [Proxies e proxy reverso](../../assuntos/infraestrutura-e-runtime/21-proxies-e-proxy-reverso.md): onde um balanceador L4 se encaixa ao lado dos proxies L7.
- [Escala vertical e horizontal](../../assuntos/escalabilidade-e-performance/11-escala-vertical-e-horizontal.md): trocar hardware dedicado por escala horizontal em máquinas comuns.
- Perguntas relacionadas: [Balanceador L4 vs L7](../conceituais/10-balanceador-l4-vs-l7.md), [Consistent hashing](../conceituais/18-consistent-hashing.md).

## Referências

**Artigos/papers**
- Danielle E. Eisenbud et al. (Google), *Maglev: A Fast and Reliable Software Network Load Balancer*, NSDI 2016 — https://storage.googleapis.com/gweb-research2023-media/pubtools/2904.pdf — embasa: escala, 9,06 Mpps, tabelas de conexão por thread, limites do ECMP, algoritmo Maglev hashing, resultados de vazão e de equilíbrio (fonte primária da empresa, texto completo lido)
- Google Research, página da publicação do Maglev — https://research.google/pubs/maglev-a-fast-and-reliable-software-network-load-balancer/ — embasa: resumo, autores, venue e a afirmação de uso desde 2008

**Sites/guias de referência**
- Envoy, *Supported load balancers* — https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/load_balancing/load_balancers — embasa: o comparativo Maglev × ring hash (construção e seleção mais rápidas, mais chaves movidas ao remover hosts)
- Wikipedia, *Rendezvous hashing* — https://en.wikipedia.org/wiki/Rendezvous_hashing — embasa: definição e propriedade de perturbação mínima do rendezvous hashing, comparado ao Maglev hashing no texto
