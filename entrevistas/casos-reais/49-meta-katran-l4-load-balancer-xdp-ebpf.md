---
categoria: casos-reais
slug: meta-katran-l4-load-balancer-xdp-ebpf
titulo: "Meta Katran: load balancer L4 em XDP/eBPF que roda junto dos backends"
empresa: "Meta (Facebook)"
ano: 2018
dificuldade: staff
frequencia: media
atlas: [escalabilidade-e-performance/13-balanceamento-de-carga, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, escalabilidade-e-performance/09-desempenho-de-rede-e-comunicacao, infraestrutura-e-runtime/22-entrada-de-trafego-e-borda, infraestrutura-e-runtime/18-fundamentos-de-rede-para-aplicacoes, resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade]
---

# Meta Katran: load balancer L4 em XDP/eBPF que roda junto dos backends

## Contexto e escala

O Facebook (hoje Meta) anunciou em 22 de maio de 2018 o Katran, o balanceador de carga de camada 4 (L4LB) que ele usa nos pontos de presença (PoPs) e data centers, e o abriu como código aberto. O post não traz números de tráfego (sem pacotes por segundo, quantidade de PoPs ou de VIPs). Os números explícitos são: a primeira geração, baseada em IPVS, atendeu "por mais de quatro anos", a troca do hardware por software levou "apenas alguns meses", e o tamanho máximo de pacote suportado é 3,5 KB.

## O problema

A primeira geração usava o módulo IPVS do kernel Linux. Seu defeito principal, segundo o post, foi a coexistência com outros serviços. O L4LB consumia muita CPU, então foi separado dos backends em máquinas dedicadas, porque colocá-lo no mesmo host aumentava a chance de falha. Com menos L4LBs do que backends, o sistema ficou mais vulnerável a picos repentinos de carga, e os pacotes ainda precisavam atravessar toda a pilha de rede do Linux antes de chegar ao balanceador.

## Por que a solução óbvia falhou

A saída óbvia era acrescentar mais máquinas L4LB dedicadas ou continuar com IPVS e afiná-lo. Isso não resolve o eixo estrutural: o custo por pacote do caminho do kernel é alto, então o L4LB fica pesado demais para dividir o host com os backends, e uma frota separada menor que a dos backends se satura com picos. A alternativa de contornar o kernel por completo (o post cita bypass de kernel como DPDK) tem outro custo: ocupa o hardware e não convive bem com outras aplicações no mesmo host. O post diz que o XDP permite rodar junto com qualquer aplicação "sem penalidades de desempenho" no mesmo host.

## Solução recomendada

O Katran mantém a arquitetura da geração anterior e troca só o plano de encaminhamento de pacotes:

- **Anúncio e distribuição:** o ExaBGP anuncia os VIPs e o switch distribui pacotes entre os L4LBs por ECMP.
- **Seleção de backend sem estado compartilhado:** hash consistente sobre a 5-tupla (IPs, portas e protocolo), de modo que nenhum L4LB precisa sincronizar estado com outro. O Katran usa um hash Maglev estendido, com resiliência a falhas de backend, distribuição mais uniforme e pesos desiguais por backend (útil para trocar hardware). O post diz que o código cabe inteiro no cache L1.
- **XDP:** um programa BPF roda logo após a NIC receber o pacote, antes de o kernel interceptá-lo. Em modo driver ele é invocado por pacote e, com várias filas RX, em paralelo.
- **Sem locks:** mapas BPF por CPU; o post afirma que o desempenho escala linearmente com o número de filas RX da NIC.
- **Cache LRU de conexões:** a tabela 5-tupla para backend é um cache de tamanho fixo (configurável na inicialização, escolhido empiricamente para otimizar pps), com despejo LRU. Há uma chave de runtime "compute only" que ignora o cache sob pressão de memória, porque recalcular o hash costuma ser mais barato do que buscar na tabela quando a busca chega ao cache de último nível compartilhado.
- **DSR e IP-in-IP:** o pacote é encapsulado para o backend, que tem o VIP na loopback e responde direto ao cliente, sem passar pelo L4LB na volta. O IP de origem externo varia entre fluxos mas é fixo dentro de um fluxo, para o RSS distribuir bem entre CPUs.
- **Co-location:** o Katran roda junto dos backends nos PoPs, melhorando a proporção L4LB para backend; os pacotes cruzam a fronteira kernel/user-space apenas uma vez e não há busy loop (sem tráfego, CPU mínima).
- O plano de controle (health checks dos backends, configuração de VIPs, APIs de inspeção) é próprio.

```mermaid
flowchart LR
    C["Cliente"] --> R["Roteador/switch (ECMP)"]
    R --> N["NIC do host"]
    N --> X["Programa XDP/BPF no driver"]
    X --> H["Hash Maglev + cache LRU por CPU"]
    H --> E["Encapsula IP-in-IP"]
    E --> B["Backend (VIP na loopback)"]
    B -. "DSR: resposta direta" .-> C
    X -. "demais pacotes" .-> K["Pilha de rede do kernel"]
```

Limitações do próprio post (e do README): só funciona em modo DSR; exige topologia L3; não encaminha nem fragmenta pacotes fragmentados (sugere-se aumentar o MTU ou reduzir o MSS TCP dos backends); não suporta opções de IP; pacote máximo de 3,5 KB; cenário "load balancer on a stick". Os autores dizem que essas restrições foram razoáveis na prática.

## Resultados

O post só traz ganhos qualitativos: o desempenho escala linearmente com as filas RX, o L4LB passou a coexistir com os backends, e a resiliência a picos, falhas de host e manutenção aumentou. A fonte não traz pacotes por segundo, ganho de CPU nem comparação numérica com o IPVS; qualquer percentual seria invenção.

Número de outra empresa, só como contexto: o paper do Maglev (Google, NSDI 2016), que inspirou o hash, diz que uma máquina consegue saturar um link de 10 Gbps com pacotes pequenos e que o sistema atende o tráfego do Google desde 2008. Não é número da Meta.

## Lição reaproveitável

Quando o custo está na travessia do kernel e na separação em frota dedicada, mova a decisão simples para o ponto mais cedo do caminho do pacote. Duas ideias generalizáveis:

1. **Estado local descartável em vez de estado compartilhado:** hash consistente por fluxo faz com que qualquer instância tome a mesma decisão; a tabela de conexões é só otimização, não requisito de correção (o post diz isso). Isso permite escalar por ECMP sem sincronização.
2. **Rodar o plano de dados junto da carga** (co-location) transforma capacidade ociosa dos backends em capacidade de balanceamento, ao preço de restrições de rede (DSR, L3).

**Quando aplicar:** tráfego muito alto, pacotes simples, controle da rede e do kernel (frota própria, PoPs). **Quando não aplicar:** a maioria das equipes deve usar o balanceador gerenciado da nuvem ou HAProxy/Envoy; XDP exige kernel recente (o README atual pede 5.6 ou superior), conhecimento de BPF e aceitar as limitações (sem fragmentação, DSR). Inferência minha: para tráfego baixo, o ganho não paga a complexidade.

## Como usar numa entrevista

Cite em: "projete um balanceador de carga", "L4 versus L7", "como escalar o balanceador (quem balanceia o balanceador?)", "hash consistente em produção", "reduzir overhead de rede no kernel".

Frase pronta: "Para um L4 de alto volume eu evitaria estado compartilhado: hash consistente sobre a 5-tupla, com cache de conexões só como otimização, e DSR para a resposta não voltar pelo balanceador. A Meta fez isso no Katran com XDP/eBPF logo após a NIC, mapas por CPU sem locks e escala linear com as filas RX, e passou a rodar junto dos backends."

Aprofundamentos que o entrevistador pode puxar: o que acontece com conexões quando um backend entra ou sai (consistent hashing e o cache LRU); por que DSR exige topologia L3; fragmentação e MTU; como anunciar VIPs por BGP.

## Ligações com o Atlas

- [Balanceamento de carga](../../assuntos/escalabilidade-e-performance/13-balanceamento-de-carga.md): L4, algoritmos e o problema de balancear o balanceador.
- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): base do hash Maglev por fluxo.
- [Desempenho de rede e comunicação](../../assuntos/escalabilidade-e-performance/09-desempenho-de-rede-e-comunicacao.md): custo por pacote e travessia do kernel.
- [Entrada de tráfego e borda](../../assuntos/infraestrutura-e-runtime/22-entrada-de-trafego-e-borda.md): onde o L4LB fica entre a borda e os proxies L7.
- [Fundamentos de rede para aplicações](../../assuntos/infraestrutura-e-runtime/18-fundamentos-de-rede-para-aplicacoes.md): 5-tupla, MTU, MSS e encapsulamento.
- [Falhas em cascata, sobrecarga e metaestabilidade](../../assuntos/resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md): por que a vulnerabilidade a picos de uma frota pequena importa.
- Perguntas relacionadas: [Balanceador L4 vs L7](../conceituais/10-balanceador-l4-vs-l7.md), [Consistent hashing](../conceituais/18-consistent-hashing.md), [API gateway](../system-design/23-api-gateway.md).

## Referências

**Artigos/papers**
- Eisenbud et al. (Google), *Maglev: A Fast and Reliable Software Network Load Balancer*, NSDI 2016 — https://research.google/pubs/maglev-a-fast-and-reliable-software-network-load-balancer/ — embasa: hash consistente e rastreamento de conexões em balanceador de software, saturação de 10 Gbps, ECMP (só a página do abstract foi aberta)

**Blogs**
- Nikita Shirokov e Ranjeeth Dasineni (Facebook), *Open-sourcing Katran, a scalable network load balancer* — https://engineering.fb.com/2018/05/22/open-source/open-sourcing-katran-a-scalable-network-load-balancer/ — embasa: problema do IPVS, XDP, mapas por CPU, escala linear com filas RX, DSR, cache LRU, co-location, limitações (fonte primária da empresa)

**Sites/guias de referência**
- Facebook Incubator, README do Katran — https://github.com/facebookincubator/katran — embasa: recursos, requisitos atuais (kernel 5.6 ou superior), modos driver e genérico, limitações
