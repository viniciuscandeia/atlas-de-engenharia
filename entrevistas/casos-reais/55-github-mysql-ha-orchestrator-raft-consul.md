---
categoria: casos-reais
slug: github-mysql-ha-orchestrator-raft-consul
titulo: "GitHub: failover de MySQL em 10-13s com orchestrator/raft, Consul e proxy HAProxy"
empresa: "GitHub"
ano: 2018
dificuldade: senior
frequencia: alta
atlas: [resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover, sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada, banco-de-dados/17-replicacao-e-replicas-de-leitura, infraestrutura-e-runtime/19-dns, infraestrutura-e-runtime/21-proxies-e-proxy-reverso, infraestrutura-e-runtime/23-descoberta-de-servicos, concorrencia-e-estado/13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao]
---

# GitHub: failover de MySQL em 10-13s com orchestrator/raft, Consul e proxy HAProxy

## Contexto e escala

O GitHub, plataforma de hospedagem de código, publicou em junho de 2018 (Shlomi Noach, atualizado em 2020) como sustenta a alta disponibilidade dos clusters MySQL que guardam os metadados da plataforma. A fonte não traz números de escala (nós, QPS, tamanho dos dados); traz a topologia: vários data centers, um primário por cluster com réplicas, uma camada de proxy (GLB, baseada em HAProxy) e uma ferramenta de failover (orchestrator).

## O problema

O desenho anterior já funcionava e produziu failovers bem-sucedidos, mas tinha limites que a fonte lista. O orchestrator detectava a falha e promovia uma réplica; clientes achavam o primário por um nome DNS (como `mysql-writer-1.github.net`) que resolvia para um IP virtual (VIP). Metas do novo desenho: independência de data center, tolerância à queda de um DC inteiro, fim dos fluxos que dependem de cooperação, menos tempo de indisponibilidade e failover sem perda de dados sempre que possível.

## Por que a solução óbvia falhou

**VIP + DNS.** VIPs são cooperativos: o primário antigo precisa liberar o VIP e o novo precisa reivindicá-lo via ARP. Se o antigo (possivelmente travado ou isolado) não liberar, dois hosts reivindicam o mesmo VIP: split-brain. Conexões já abertas não têm garantia de cair do primário antigo. VIPs são presos à localização física, então promover um primário em outro DC exige mudar DNS, e o cache de DNS soma tempo de outage. Ainda, `pt-heartbeat` (medição de atraso de replicação) e Pseudo-GTID (marcadores para reposicionar réplicas) precisavam ser iniciados no novo primário e parados no antigo, mais tempo e mais pontos de falha. A raiz do problema é **depender da cooperação do nó que acabou de falhar**.

## Solução recomendada

O que o GitHub fez de fato: tirar VIP e DNS do caminho e trocá-los por uma camada de proxy cuja configuração é reescrita por quem decide o failover.

- **Quem decide:** o orchestrator, em modo raft (consenso por maioria), com um ou dois nós por DC. Apenas o líder raft executa o failover. Como o líder precisa de maioria, um DC isolado da rede não consegue eleger líder; o failover é conduzido de fora dele. Nenhum DC sozinho forma maioria, mas quaisquer n-1 DCs formam.
- **Onde se publica o primário:** o Consul, usado como armazém chave-valor altamente disponível, guarda FQDN, porta, IPv4 e IPv6 do primário de cada cluster. Cada DC tem um Consul independente, sem replicação entre eles; cada nó orchestrator escreve a identidade do novo primário no Consul local (nós de um mesmo DC escrevem valores idênticos).
- **Quem roteia:** os clientes continuam usando o mesmo nome, que resolve para um IP anycast e chega ao cluster GLB/HAProxy do DC local. O HAProxy tem um pool de escrita por cluster com exatamente um backend: o primário. O `consul-template`, em cada nó GLB, observa o Consul, regenera a configuração e recarrega o HAProxy. Todos os GLBs de todos os DCs têm pools idênticos.
- **Salvaguardas:** `hard-stop-after` bem curto no HAProxy derruba conexões ao primário antigo no reload; o Consul só é necessário durante o failover (se cair, o GLB mantém o último estado); o GLB valida que o backend promovido é de fato um primário (entradas vazias são ignoradas, não-primários recusados).
- **Menos passos no failover:** o orchestrator passou a cuidar de Pseudo-GTID, de tornar o promovido gravável e limpar seu estado de replicação, e de pôr o antigo em `read_only` quando possível; o `pt-heartbeat` roda sempre em todos os servidores. Com candidato ideal, o orchestrator o marca gravável e o anuncia antes de reorganizar a árvore de replicação (tipicamente "mais alguns segundos").
- **Perda de dados:** replicação semi-síncrona com timeout de 500 ms nas réplicas do DC local; failover sem perda é esperado na morte do primário, mas não garantido, e não é esperado na queda de um DC inteiro.

```mermaid
sequenceDiagram
    participant O as orchestrator/raft (líder)
    participant P as Primário (falho)
    participant R as Réplica candidata
    participant C as Consul (de cada DC)
    participant T as consul-template
    participant H as GLB/HAProxy
    participant A as Aplicação
    O->>P: detecta falha (visão holística)
    O->>R: promove, marca gravável
    O->>O: raft propaga a mudança aos pares
    O->>C: cada nó grava o novo primário no Consul local
    C-->>T: valor mudou
    T->>H: regenera config e recarrega (hard-stop-after curto)
    A->>H: mesmo nome writer, anycast
    H->>R: escritas vão ao novo primário
```

## Resultados

Segundo a fonte: detecção de falha confiável (relata nenhum falso positivo nem failover prematuro), failovers independentes de DC, normalmente sem perda de dados, suporte a isolamento de DC e fim da dependência de cooperação. Tempo total de indisponibilidade de 10 a 13 segundos na maioria dos casos, até 20 segundos em casos menos frequentes e até 25 segundos em casos extremos. A mitigação de split-brain é descrita como parcial.

Limitações declaradas: o proxy esconde a identidade do cliente do primário (ele só vê conexões do proxy); num DC isolado, aplicações dentro dele ainda podem escrever num primário local, o que gera inconsistência na reconexão (um mecanismo STONITH dentro do DC isolado estava em desenvolvimento, com possível janela breve de split-brain); Consul fora do ar durante o failover e isolamento parcial de DC não estavam cobertos.

## Lição reaproveitável

Padrão: **o failover não pode depender da cooperação do nó que falhou, e a decisão precisa de quórum**. Na prática: (1) decisor com consenso por maioria, para que o lado isolado da rede não promova ninguém; (2) publicar "quem é o primário" num armazém de configuração e deixar um proxy reescrever seu roteamento, em vez de mover IP; (3) derrubar conexões ao antigo por tempo curto.

**Quando aplicar:** banco com um único escritor e réplicas, múltiplos DCs, necessidade de failover automático na ordem de segundos. A ideia de trocar "mover endereço" por "atualizar roteamento num proxy" serve também para outros serviços com líder único.

**Quando não aplicar:** onde minutos de manutenção manual são aceitáveis (a complexidade de raft, Consul e proxy não se paga), ou quando o banco já traz failover gerenciado e consensual embutido (serviços gerenciados na nuvem, bancos com consenso nativo; **inferência**, não consta na fonte). O desenho tampouco elimina o risco de perda de escritas: o tempo de 10-13 s e a ausência de perda dependem de semi-sync e do cenário.

## Como usar numa entrevista

Cite em: "como fazer failover automático de banco sem split-brain", "como clientes descobrem o novo primário", "VIP vs DNS vs proxy", "por que quórum/raft na decisão de failover" e "projete um sistema de alta disponibilidade multi-datacenter".

Frase pronta: "Failover que depende do primário antigo cooperar, seja soltar VIP ou atualizar DNS, é um convite a split-brain. O GitHub tirou isso do caminho: um orchestrator com raft decide por maioria, grava o novo primário no Consul e o proxy HAProxy recarrega a configuração; a indisponibilidade típica ficou em 10 a 13 segundos."

Aprofundamentos prováveis: o que acontece num DC isolado (a fonte admite o risco residual); quanto de dado se perde com replicação assíncrona versus semi-síncrona; como evitar flapping (a fonte não trata); por que o orchestrator tem banco próprio por nó em vez de armazém compartilhado (cada nó roda sua própria descoberta, segundo a doc do orchestrator).

## Ligações com o Atlas

- [Detecção de falhas e failover](../../assuntos/resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover.md): detecção, promoção e o perigo de split-brain.
- [Consenso e máquina de estados replicada](../../assuntos/sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada.md): por que a maioria impede dois líderes (Raft).
- [Replicação e réplicas de leitura](../../assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md): assíncrona, semi-síncrona e perda de dados no failover.
- [DNS](../../assuntos/infraestrutura-e-runtime/19-dns.md): o custo do cache de DNS num failover.
- [Proxies e proxy reverso](../../assuntos/infraestrutura-e-runtime/21-proxies-e-proxy-reverso.md): a camada HAProxy que roteia para o primário atual.
- [Descoberta de serviços](../../assuntos/infraestrutura-e-runtime/23-descoberta-de-servicos.md): o Consul como registro de "quem é o primário".
- [Execução exclusiva e eleição de líder na aplicação](../../assuntos/concorrencia-e-estado/13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao.md): o líder raft como único executor do failover.
- Perguntas relacionadas: [Leitura de réplica com dado atrasado](../incidentes/19-leitura-de-replica-com-dado-atrasado.md), [Sharding vs replicação](../conceituais/05-sharding-vs-replicacao.md), [Teorema CAP e PACELC](../conceituais/01-teorema-cap-e-pacelc.md).

## Referências

**Artigos/papers**
- Diego Ongaro e John Ousterhout, *In Search of an Understandable Consensus Algorithm (Raft)*, USENIX ATC 2014 — https://raft.github.io/raft.pdf — embasa: o líder precisa de voto da maioria, no máximo um líder por termo, timeouts de eleição aleatórios (ex.: 150-300 ms)

**Blogs**
- Shlomi Noach (GitHub), *MySQL High Availability at GitHub*, 2018 — https://blog.github.com/engineering/infrastructure/mysql-high-availability-at-github/ — embasa: desenho anterior com VIP/DNS, novo desenho, salvaguardas, 10-13 s, limitações (fonte primária da empresa)

**Sites/guias de referência**
- openark/orchestrator, *orchestrator/raft* — https://github.com/openark/orchestrator/blob/master/docs/raft.md — embasa: raft garante que o líder não está isolado, só o líder faz mudanças, cada nó tem backend próprio, comportamento em isolamento de DC
- HashiCorp, *Consul architecture* — https://developer.hashicorp.com/consul/docs/architecture — embasa: servidores do Consul mantêm estado via Raft (só essa afirmação; a página aberta não descreve chave-valor nem datacenters separados)
