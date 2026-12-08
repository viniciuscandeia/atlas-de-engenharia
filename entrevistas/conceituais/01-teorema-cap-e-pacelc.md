---
categoria: conceituais
slug: teorema-cap-e-pacelc
titulo: "O que é o teorema CAP (e o PACELC) e como ele afeta suas escolhas?"
dificuldade: pleno
frequencia: alta
atlas: [sistemas-distribuidos-e-consistencia/05-cap-e-pacelc, sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia, sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica, sistemas-distribuidos-e-consistencia/09-quoruns, sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider, sistemas-distribuidos-e-consistencia/21-consistencia-de-dados-entre-regioes, sistemas-distribuidos-e-consistencia/23-escolha-de-garantias-e-antipadroes, banco-de-dados/17-replicacao-e-replicas-de-leitura]
---

# O que é o teorema CAP (e o PACELC) e como ele afeta suas escolhas?

## Pergunta

Explique o teorema CAP e o PACELC. Depois diga como isso muda as decisões de projeto de um sistema que guarda dados replicados.

## Resposta em 30 segundos

Em um sistema distribuído a rede pode falhar (partição), e isso não é opcional. O CAP diz que, **durante uma partição**, você escolhe entre **consistência** (todo mundo vê a escrita mais recente, no sentido de linearizabilidade) e **disponibilidade** (todo nó que está de pé responde). Não é "escolha 2 de 3": sem partição, dá para ter os dois. O **PACELC** completa: se há partição (P), escolha disponibilidade (A) ou consistência (C); **senão** (E, *else*), escolha **latência** (L) ou consistência (C). Replicar de forma síncrona entre regiões custa uma ida e volta de rede em cada escrita, e é por isso que quase todo sistema abre mão de algo mesmo sem falha. Na prática a escolha é **por operação**: saldo e estoque pedem consistência; carrinho, feed e contadores toleram disponibilidade com consistência eventual.

## Solução recomendada

Resposta completa, em cinco passos que dá para seguir numa entrevista.

**1. Definições precisas.** O CAP (Brewer, formalizado por Gilbert e Lynch) usa termos mais estreitos que o uso cotidiano:
- **C (consistência)** é **linearizabilidade**: se a operação B começa depois que a A terminou, B enxerga o efeito de A ou algo mais novo. Não é o "C" de ACID (que é integridade de invariantes).
- **A (disponibilidade)** é: **toda requisição a um nó que não falhou recebe resposta** (sem erro e sem ficar pendurada). Não é o SLO de "99,99% de uptime".
- **P (partição)** é a rede poder atrasar ou perder mensagens entre nós. Redes reais fazem isso, então P não é uma escolha: é uma condição do ambiente.

**2. A intuição da prova.** Dois nós, A e B, com réplicas do mesmo dado; a ligação entre eles cai. Chega uma escrita em A e uma leitura em B. Se B responde, devolve dado velho (perdeu consistência). Se B se recusa a responder até falar com A, perdeu disponibilidade. Não existe terceira saída enquanto a partição durar. Quando a partição cura, o sistema volta a operar normalmente.

**3. O que o CAP não diz.** Partições são raras, então o CAP descreve só "uma parte minúscula do espaço de projeto" (Brewer). A escolha não é global nem binária: pode variar por subsistema, operação, dado ou usuário, e cada propriedade é um espectro. Brewer propõe tratar a partição em três passos: **detectar**, **entrar em modo de partição** (limitar algumas operações e registrar o que for preciso) e, **na recuperação, restaurar a consistência e compensar** erros cometidos no período. Há também uma ligação com latência: uma partição é, na prática, um limite de tempo na comunicação. Quando o *timeout* estoura, o programa cancela (opta por C) ou segue adiante (opta por A). Esperar para sempre é escolher C.

**4. PACELC (Abadi): o caso sem falha.** O CAP é silencioso sobre o dia a dia, em que não há partição, mas há distância. Para manter réplicas consistentes numa rede de longa distância, cada escrita espera uma ida e volta entre regiões (da ordem de 100 ms). Para evitar, replica-se de forma assíncrona e perde-se consistência. Daí os quatro perfis:

| Perfil | Em partição | Sem partição | Exemplos (segundo Abadi) |
|---|---|---|---|
| PA/EL | disponibilidade | latência | Dynamo, Cassandra, SimpleDB |
| PC/EC | consistência | consistência | sistemas ACID totalmente consistentes |
| PC/EL | consistência | latência | PNUTS (consistência de linha do tempo) |
| PA/EC | disponibilidade | consistência | (sem exemplo no texto de Abadi consultado) |

Observação de Abadi: sistemas que sacrificam consistência na partição geralmente também a sacrificam por latência fora dela.

```mermaid
flowchart TD
    W[Chega uma operação] --> P{Há partição<br/>entre as réplicas?}
    P -- sim --> PC{O que pesa mais<br/>nesta operação?}
    PC -- "dado correto" --> CP[Recusa ou espera<br/>consistência, perde disponibilidade]
    PC -- "resposta sempre" --> AP[Responde com a réplica local<br/>disponibilidade, reconcilia depois]
    P -- não --> EL{O que pesa mais?}
    EL -- "latência" --> EL1[Replica de forma assíncrona<br/>leitura local, possível dado velho]
    EL -- "consistência" --> EC1[Replica de forma síncrona ou lê o líder<br/>paga ida e volta de rede]
```

**5. Como isso vira decisão.** Para cada operação do sistema, liste a **invariante** que ela protege e o custo de violá-la por alguns segundos:
- Se violar é inaceitável (saldo negativo, vender o último item duas vezes, número de pedido duplicado): **consistência**, aceitando erro ou espera durante a partição e latência extra fora dela. Em prática: líder único com replicação síncrona, consenso (Raft/Paxos) ou quórum com R + W > N.
- Se violar é barato e corrigível (carrinho, curtidas, timeline, telemetria): **disponibilidade e baixa latência**, com réplicas assíncronas e resolução de conflitos (última escrita vence, fusão de versões, CRDTs).
- Escolha a menor garantia que preserve a invariante. Consistência total em tudo custa latência e disponibilidade sem necessidade; eventualidade em tudo quebra regras de negócio.

## Exemplo

Plataforma de e-commerce com réplicas em duas regiões (N = 3 réplicas por dado), e a ligação entre as regiões cai por 4 minutos.

- **Estoque do último item e pagamento**: consistência. A região isolada recusa a venda ("tente novamente") em vez de arriscar vender duas vezes. Perde-se disponibilidade nesses 4 minutos, mas a invariante "não vende o que não tem" é mantida. Fora de falha, a escrita vai ao líder do dado e paga a ida e volta entre regiões (~100 ms) por consistência.
- **Carrinho de compras**: disponibilidade. Cada região aceita adições no carrinho; quando a rede volta, as versões divergentes são fundidas (união dos itens). Esse foi o caso que motivou o Dynamo da Amazon: um carrinho que recusa escrita custa mais venda do que um item reaparecer no carrinho.
- **Catálogo e recomendações**: leitura local assíncrona (PA/EL). Preço desatualizado por segundos é aceito, e o preço final é conferido no checkout.

Com quórum: N = 3, R = 2, W = 2. Como R + W = 4 > N = 3, toda leitura intersecta a última escrita bem-sucedida e a configuração se inclina para consistência, com a latência do segundo nó mais lento. Com R = 1, W = 1, a latência cai e a disponibilidade sobe, mas leituras podem trazer dado velho. O mesmo banco muda de perfil só com configuração por operação.

## Quando usar e quando evitar

- **Use o raciocínio CAP/PACELC** ao escolher banco, modo de replicação e topologia multirregião, e ao definir o que o sistema faz quando uma dependência fica inalcançável.
- **Escolha consistência** (CP/EC) para dinheiro, estoque limitado, unicidade (nome de usuário, ID de pedido), eleição de líder e travas. Aceite a latência e o erro durante falhas.
- **Escolha disponibilidade e latência** (AP/EL) para dados que toleram atraso e têm reconciliação clara: carrinhos, feeds, métricas, caches, presença.
- **Evite** usar o CAP para justificar escolhas em sistema de nó único ou de uma só região com banco relacional (não há partição entre réplicas relevante) e evite rotular um produto inteiro como "CP" ou "AP": o comportamento depende da configuração e da operação.
- **Evite** a falsa dicotomia: se o requisito é "forte para um subconjunto, eventual para o resto", faça isso no desenho (serviços ou tabelas distintas, níveis de consistência por consulta).

## Pegadinhas

- **"Escolha 2 de 3" é a leitura errada.** P não é opcional em rede real; "CA" só existe em sistema que não é distribuído (nó único). O que se escolhe é C ou A durante a partição.
- **O C do CAP não é o C do ACID.** Um é linearizabilidade entre réplicas; o outro é manutenção de invariantes numa transação.
- **O A do CAP não é "alta disponibilidade" no sentido de SLO.** Exige resposta de *todo* nó vivo, inclusive o do lado minoritário da partição; muito sistema "altamente disponível" não cumpre isso.
- **Rotular banco como CP/AP engana.** Kleppmann mostra que replicação com líder único, isolamento por *snapshot* e quóruns do tipo Dynamo frequentemente não cabem em nenhuma das duas caixas, e que um mesmo sistema mistura operações com garantias diferentes. Cassandra é o exemplo típico: pende para PA/EL por padrão, mas com quórum se aproxima de consistência.
- **O CAP cobre só uma situação**: um registrador de leitura/escrita e falhas de rede. Ignora transações multiobjeto, outras falhas e latência, que é justamente a lacuna que o PACELC preenche.
- **Quórum R + W > N não garante, sozinho, linearizabilidade** em todos os casos (quórum frouxo, relógios, escritas concorrentes): é uma ferramenta, não uma garantia automática.
- **Consistência eventual não é "sem garantia"**: pede propriedades como convergência e, muitas vezes, garantias de sessão (ler as próprias escritas).
- **Latência importa mesmo sem partição.** Dizer "sem falha tudo é consistente e disponível" ignora o preço de replicar de forma síncrona entre regiões.

## Follow-ups do entrevistador

- **Em que o PACELC melhora o CAP?** → Cobre o funcionamento normal: mesmo sem partição há um trade-off entre latência e consistência por causa da replicação (síncrona = consistente e lenta; assíncrona = rápida e possivelmente defasada).
- **Cassandra é AP?** → Por padrão ela se comporta como PA/EL, mas é configurável por consulta (níveis de consistência, quórum). Dizer "depende da configuração e da operação" é a resposta madura.
- **Um banco relacional com réplica de leitura é CP ou AP?** → Escritas no líder são consistentes; leituras na réplica assíncrona podem estar defasadas, então é consistência forte para quem lê do líder e eventual para quem lê da réplica: um perfil misto, não um rótulo único.
- **O que fazer quando a partição termina?** → Reconciliar: fundir versões divergentes (regra de domínio, última escrita vence com cautela, CRDTs) e compensar efeitos já ocorridos, como pedir desculpas ou estornar uma venda duplicada.
- **Como o CAP aparece em microsserviços?** → Cada chamada de rede é um ponto de partição possível. Operações que cruzam serviços usam sagas e consistência eventual, em vez de transações distribuídas que sacrificam disponibilidade.
- **Raft/Paxos são CP?** → Sim, no sentido de que o lado minoritário da partição deixa de aceitar escritas, enquanto o lado com maioria continua. Preservam consistência e pagam em disponibilidade para a minoria.
- **Como escolher entre C e A para uma funcionalidade nova?** → Pergunte qual invariante a operação protege e quanto custa violá-la por alguns segundos (dinheiro, reputação, reversibilidade). Se a violação é corrigível depois, escolha A; se não, C.

## Ligações com o Atlas

- [CAP e PACELC](../../assuntos/sistemas-distribuidos-e-consistencia/05-cap-e-pacelc.md): formulação precisa, prova e crítica do teorema.
- [Modelos de consistência](../../assuntos/sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia.md): linearizabilidade e as garantias mais fracas ao longo do espectro.
- [Consistência eventual na prática](../../assuntos/sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica.md): o que "eventual" exige e como conviver com leituras defasadas.
- [Quóruns](../../assuntos/sistemas-distribuidos-e-consistencia/09-quoruns.md): N, R, W e o que a interseção de quóruns garante e não garante.
- [Conflitos em replicação multi-líder e sem líder](../../assuntos/sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider.md): como reconciliar versões divergentes após a partição.
- [Consistência de dados entre regiões](../../assuntos/sistemas-distribuidos-e-consistencia/21-consistencia-de-dados-entre-regioes.md): o custo de latência do PACELC em topologia multirregião.
- [Escolha de garantias e antipadrões](../../assuntos/sistemas-distribuidos-e-consistencia/23-escolha-de-garantias-e-antipadroes.md): como decidir a garantia mínima por operação.
- [Replicação e réplicas de leitura](../../assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md): replicação síncrona e assíncrona, e defasagem em réplicas.

## Referências

**Livros**
- Martin Kleppmann, *Designing Data-Intensive Applications* (replicação, consistência e consenso) — https://dataintensive.net/ — embasa: linearizabilidade, quóruns e a crítica às leituras ingênuas do CAP.

**Artigos/papers**
- Eric Brewer, "CAP Twelve Years Later: How the 'Rules' Have Changed" — https://www.infoq.com/articles/cap-twelve-years-later-how-the-rules-have-changed/ — embasa: CAP não é "2 de 3", detecção/modo/recuperação de partição, granularidade por operação e ligação com latência.

**Blogs**
- Daniel Abadi, "Problems with CAP, and Yahoo's little known NoSQL system" — http://dbmsmusings.blogspot.com/2010/04/problems-with-cap-and-yahoos-little.html — embasa: formulação do PACELC e classificação PA/EL, PC/EC e PC/EL.
- Martin Kleppmann, "Please stop calling databases CP or AP" — https://martin.kleppmann.com/2015/05/11/please-stop-calling-databases-cp-or-ap.html — embasa: definições estreitas de C, A e P e por que rótulos CP/AP enganam.
- Werner Vogels, "Amazon's Dynamo" — https://www.allthingsdistributed.com/2007/10/amazons_dynamo.html — embasa: consistência eventual, N/R/W ajustáveis e o caso do carrinho.
