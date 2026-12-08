---
categoria: casos-reais
slug: google-spanner-truetime
titulo: "Como o Google Spanner usa relógios atômicos e GPS (TrueTime) para consistência global"
empresa: "Google"
ano: 2012
dificuldade: staff
frequencia: alta
atlas: [sistemas-distribuidos-e-consistencia/02-relogios-fisicos-e-incerteza-de-tempo, sistemas-distribuidos-e-consistencia/03-relogios-logicos-e-causalidade, sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia, sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada, sistemas-distribuidos-e-consistencia/13-commit-atomico-e-transacoes-distribuidas, sistemas-distribuidos-e-consistencia/21-consistencia-de-dados-entre-regioes, tempo-dinheiro-e-identificadores/05-relogio-como-dependencia]
---

# Como o Google Spanner usa relógios atômicos e GPS (TrueTime) para consistência global

## Contexto e escala

O Spanner é o banco de dados do Google descrito no paper do OSDI 2012 (Corbett, Dean, Hsieh, Quinlan e outros; a versão que li é a do ACM TOCS 2013). O paper o define como um banco escalável, multiversão, distribuído globalmente e replicado de forma síncrona, e o apresenta como o primeiro sistema a distribuir dados em escala global oferecendo transações distribuídas **externamente consistentes**.

Peças da arquitetura, segundo o paper: os dados ficam em *tablets* servidos por *spanservers*; cada tablet é replicado por uma máquina de estados Paxos (consenso), formando um *Paxos group* com líder de longa duração; transações que tocam mais de um grupo usam commit em duas fases (2PC) coordenado por líderes de grupo. O paper cita o F1 (banco de anúncios do Google) como principal cliente: na Tabela VI, as leituras vistas pelo F1 têm média de 8,7 ms (21,5 bilhões de leituras em 24 h), o commit de um só site 72,3 ms e o de vários sites 103,0 ms.

## O problema

Transações distribuídas entre datacenters precisam de uma ordem global: se a transação T1 confirma antes de T2 começar, T2 tem de enxergar T1, mesmo que as duas passem por máquinas e continentes diferentes. O paper chama isso de consistência externa (equivalente a linearizabilidade). Com essa ordem global de timestamps, o Spanner entrega também leituras sem lock num instante passado (*snapshot reads*, inclusive transações somente-leitura sem lock) e mudanças atômicas de esquema.

Para isso, os timestamps de commit atribuídos por máquinas diferentes precisam ser comparáveis. O que impede é que cada máquina tem um relógio físico com erro desconhecido.

## Por que a solução óbvia falhou

**Solução óbvia 1: confiar no relógio local (NTP) e carimbar o commit com `now()`.** O relógio de uma máquina pode estar adiantado ou atrasado em relação à outra; com timestamps assim, T2 pode receber um timestamp menor que T1 mesmo tendo começado depois, e a ordem observada quebra. Interfaces de tempo convencionais, diz o paper, não dão ao cliente nenhuma noção de incerteza: devolvem um número que parece exato e não é.

**Solução óbvia 2: abrir mão do tempo e ordenar tudo por um coordenador central ou por relógios lógicos.** Um serializador global custaria uma ida e volta intercontinental em cada transação e seria ponto único de gargalo (esta é **inferência** minha, o paper não discute essa alternativa nesses termos). Relógios lógicos ordenam eventos com causalidade visível dentro do sistema, mas não capturam a ordem "T1 terminou, o usuário clicou em outro lugar do mundo, T2 começou" (essa é a definição de consistência externa; a limitação dos relógios lógicos aqui é minha leitura).

O que o paper faz é a terceira via: admitir que o erro existe, medi-lo e pagar esperando.

## Solução recomendada

**TrueTime: o tempo como intervalo.** A API `TT.now()` devolve um `TTinterval` `[earliest, latest]` com a garantia de conter o tempo absoluto da invocação. `TT.after(t)` e `TT.before(t)` são atalhos. O erro máximo ε é metade da largura do intervalo.

**Implementação.** Cada datacenter tem máquinas *time master* e cada máquina roda um *timeslave daemon*. A maioria dos masters tem receptor GPS com antena dedicada; os demais (*Armageddon masters*) têm relógio atômico. Usam duas referências porque falham de formas diferentes: GPS sofre com antena, interferência de rádio, falhas correlacionadas (leap second tratado errado, spoofing) e quedas do sistema; relógio atômico deriva ao longo do tempo, mas falha de modo não correlacionado com o GPS. O paper diz que um Armageddon master custa na mesma ordem de grandeza que um GPS master. Os daemons consultam vários masters, rejeitam "mentirosos" com uma variante do algoritmo de Marzullo e anunciam uma incerteza que cresce devagar entre sincronizações.

**Números do paper.** Incerteza geralmente abaixo de 10 ms; ε em forma de dente de serra de cerca de 1 a 7 ms, média de 4 ms; intervalo de poll de 30 s e taxa de deriva assumida de 200 microssegundos por segundo (isso explica a faixa de 0 a 6 ms; o 1 ms restante vem do atraso de comunicação com os masters).

**Uso na transação de escrita.** O líder coordenador segue duas regras:

1. *Start*: atribui um timestamp de commit `s` não menor que `TT.now().latest`, lido depois de o pedido de commit chegar.
2. *Commit wait*: não deixa ninguém ver os dados nem responde ao cliente até `TT.after(s)` ser verdadeiro, isto é, até `s` ter com certeza passado.

Juntas garantem que, se T1 confirma antes de T2 começar, `s1 < s2`. A prova do paper encadeia: `s1 < tabs(commit1)` (commit wait), `tabs(commit1) < tabs(start2)` (hipótese), `tabs(start2) <= tabs(server2) <= s2` (causalidade e regra Start). A espera acontece em paralelo com o Paxos, e o paper observa que integrar controle de concorrência com replicação reduz o custo do commit wait.

```mermaid
sequenceDiagram
    participant C as Cliente
    participant L as Líder coordenador
    participant R as Réplicas Paxos
    participant TT as TrueTime
    C->>L: commit da transação T
    L->>TT: now
    TT-->>L: intervalo com earliest e latest
    Note over L: s = latest (regra Start)
    L->>R: replica o commit com timestamp s
    R-->>L: maioria confirmou
    L->>TT: after de s?
    Note over L,TT: commit wait: espera até s ter passado com certeza
    L-->>C: confirmado com timestamp s
    Note over L: só agora os dados ficam visíveis
```

**Leituras.** Cada réplica mantém um *safe time* (`t_safe`, o maior timestamp até o qual está atualizada); uma leitura num timestamp `t` só é servida se `t <= t_safe`. Com timestamps globalmente significativos, leituras de snapshot não precisam de lock nem de ir ao líder.

## Resultados

Medidos no paper:

- Com 1 réplica, o commit wait custa cerca de 4 ms e o Paxos cerca de 10 ms (experimento de latência com poucas operações para evitar fila). A relação entre os 4 ms e o ε médio de 4 ms é minha leitura: a espera cobre aproximadamente a janela de incerteza, sobreposta ao Paxos.
- O paper relata que o 2PC escala bem até dezenas de participantes (Tabela IV; li que 50 participantes ainda é razoável na média e no p99, sem reproduzir os números da tabela aqui).
- No F1: leituras 8,7 ms, commit de um site 72,3 ms, de vários sites 103,0 ms (médias de 24 h). O paper atribui o desvio padrão alto nas escritas à cauda de conflitos de lock, não ao relógio.
- A correção não depende de ε ser pequeno: se a incerteza sobe, o Spanner espera mais e perde desempenho, mas não perde consistência.

O paper traz o ganho qualitativo (consistência externa global) e não um comparativo numérico contra uma alternativa sem TrueTime.

## Lição reaproveitável

**Padrão:** em vez de fingir que o relógio é exato, exponha o erro como intervalo e faça o protocolo esperar o erro passar quando a ordem importa ("espere a incerteza"). Corretude vem de um limite *garantido* de erro; desempenho vem de manter esse limite pequeno (hardware: GPS mais atômico). Troca-se latência de escrita, na ordem de ε, por consistência forte sem coordenador central.

**Quando aplicar:** banco geo-replicado que precisa de transações serializáveis e leituras de snapshot consistentes; qualquer lugar onde "A aconteceu antes de B" precisa valer entre máquinas sem conversa entre elas, e onde você consegue *limitar* o erro de relógio.

**Quando não aplicar:** se não há como garantir um limite de erro (relógio de VM de nuvem comum com NTP sem bound documentado), copiar o commit wait é perigoso: a garantia vira ficção. Se o domínio tolera consistência eventual ou causal, a espera de alguns ms por escrita é custo sem retorno. Para uma única região, um líder com Paxos/Raft e um contador monotônico costuma bastar. Alternativas de relógio híbrido (HLC) sem hardware especial dão causalidade, não consistência externa (conhecimento geral meu, fora do paper).

## Como usar numa entrevista

Cite em: "projete um banco distribuído globalmente com transações", "como garantir ordenação entre regiões", "linearizabilidade vs serializabilidade", "o que é CAP na prática" (o Spanner escolhe consistência e paga com latência; disponibilidade em partição é outra conversa que o paper também trata) e "por que não confiar no `now()` do servidor".

Frase pronta: "O problema é que o relógio de cada máquina tem erro. O Spanner expõe o tempo como intervalo, o TrueTime, atribui ao commit o limite superior do intervalo e espera até esse instante ter passado antes de confirmar. Assim, se T1 confirma antes de T2 começar, o timestamp de T1 é menor, mesmo entre continentes. O custo é uma espera de alguns milissegundos por escrita, e a correção não depende de o relógio ser bom, só de o erro ser limitado."

Aprofundamentos prováveis: por que GPS e relógio atômico juntos (falhas não correlacionadas); o que acontece se a incerteza explode (latência sobe, correção mantida); diferença entre consistência externa e serializabilidade; como as leituras sem lock funcionam (`t_safe`).

## Ligações com o Atlas

- [Relógios físicos e incerteza de tempo](../../assuntos/sistemas-distribuidos-e-consistencia/02-relogios-fisicos-e-incerteza-de-tempo.md): por que o relógio de parede não ordena eventos e como limitar o erro.
- [Relógios lógicos e causalidade](../../assuntos/sistemas-distribuidos-e-consistencia/03-relogios-logicos-e-causalidade.md): a alternativa sem hardware e o que ela não captura.
- [Modelos de consistência](../../assuntos/sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia.md): linearizabilidade, serializabilidade e consistência externa.
- [Consenso e máquina de estados replicada](../../assuntos/sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada.md): o Paxos por trás de cada grupo de réplicas.
- [Commit atômico e transações distribuídas](../../assuntos/sistemas-distribuidos-e-consistencia/13-commit-atomico-e-transacoes-distribuidas.md): o 2PC entre grupos Paxos.
- [Consistência de dados entre regiões](../../assuntos/sistemas-distribuidos-e-consistencia/21-consistencia-de-dados-entre-regioes.md): o custo de latência de replicação síncrona global.
- [Relógio como dependência](../../assuntos/tempo-dinheiro-e-identificadores/05-relogio-como-dependencia.md): tratar o relógio como dependência com falha própria.
- Perguntas relacionadas: [Teorema CAP e PACELC](../conceituais/01-teorema-cap-e-pacelc.md), [Consistência eventual vs forte](../conceituais/02-consistencia-eventual-vs-forte.md), [Saga vs 2PC](../conceituais/09-saga-vs-2pc.md).

## Referências

**Artigos/papers**
- James C. Corbett et al., *Spanner: Google's Globally-Distributed Database*, ACM TOCS 31(3), 2013 (versão estendida do paper do OSDI 2012) — https://storage.googleapis.com/gweb-research2023-media/pubtools/1974.pdf — embasa: TrueTime, ε, números de incerteza, regras Start e Commit Wait, `t_safe`, medidas de latência e do F1 (fonte primária da empresa)
- Página da publicação no Google Research, OSDI 2012 — https://research.google/pubs/spanner-googles-globally-distributed-database-2/ — embasa: resumo oficial (primeiro sistema com transações externamente consistentes em escala global, API de tempo que expõe a incerteza) e o ano do OSDI

**Sites/guias de referência**
- Google Cloud, *Spanner: TrueTime and external consistency* — https://docs.cloud.google.com/spanner/docs/true-time-external-consistency — embasa: definição de consistência externa (ordem serial igual à ordem observável de commit), TrueTime como relógio distribuído que ordena escritas sem comunicação global, e consistência externa como generalização da linearizabilidade (a página não traz commit wait nem números de incerteza)
