---
categoria: conceituais
slug: consistencia-eventual-vs-forte
titulo: "Qual a diferença entre consistência eventual e consistência forte?"
dificuldade: pleno
frequencia: alta
atlas: [sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia, sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica, sistemas-distribuidos-e-consistencia/08-garantias-de-sessao, sistemas-distribuidos-e-consistencia/09-quoruns, sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider, sistemas-distribuidos-e-consistencia/05-cap-e-pacelc, sistemas-distribuidos-e-consistencia/23-escolha-de-garantias-e-antipadroes, banco-de-dados/17-replicacao-e-replicas-de-leitura]
---

# Qual a diferença entre consistência eventual e consistência forte?

## Pergunta

Explique a diferença entre consistência eventual e consistência forte. Quando você escolheria cada uma e o que você faz para que a eventual não surpreenda o usuário?

## Resposta em 30 segundos

Na **consistência forte**, depois que uma escrita termina, qualquer leitura posterior, de qualquer cliente, enxerga essa escrita (ou algo mais novo). O sistema se comporta como se houvesse uma única cópia do dado. Na **consistência eventual**, uma leitura posterior pode devolver o valor antigo; só se garante que, **se não chegarem novas escritas, todas as réplicas convergem** para o último valor. O intervalo em que isso pode acontecer é a **janela de inconsistência**. Forte custa coordenação síncrona entre réplicas: mais latência e menos disponibilidade durante falhas. Eventual é mais rápida e disponível, mas empurra para a aplicação o tratamento de leituras defasadas e de conflitos. Na prática não é escolha binária: usa-se forte para operações que protegem invariantes (saldo, estoque, unicidade) e eventual, com **garantias de sessão** (ler as próprias escritas, leituras monotônicas), para o resto.

## Solução recomendada

A resposta que defendo tem quatro partes: definir pelos dois lados (cliente e servidor), mostrar que existe um espectro no meio, dar a regra de decisão e dizer como domar a eventual.

**1. Visão do cliente.** Seguindo a classificação de Werner Vogels:
- **Forte**: após a atualização terminar, qualquer acesso posterior (de qualquer processo) devolve o valor atualizado.
- **Fraca**: não há garantia de que leituras posteriores vejam a atualização. O tempo até todos a verem é a **janela de inconsistência**.
- **Eventual**: forma de consistência fraca em que, na ausência de novas atualizações, todas as leituras acabam devolvendo o último valor escrito. O DNS é o exemplo clássico, por causa das réplicas e dos caches com validade.

**2. Visão do servidor (N, W, R).** Com N réplicas, W confirmações exigidas para a escrita terminar e R réplicas consultadas na leitura:
- **W + R > N**: os conjuntos de escrita e de leitura sempre se intersectam, então a leitura vê a última escrita confirmada. É a configuração inclinada para consistência forte.
- **W + R ≤ N**: pode haver leitura de réplica que ainda não recebeu a escrita; é consistência eventual.
- Exemplos do próprio Vogels: primário-secundário síncrono com N = 2, W = 2, R = 1 é consistente; o mesmo com replicação assíncrona e leitura do secundário (W = 1, R = 1) não é; a configuração típica para tolerar falhas é N = 3, W = 2, R = 2.

**3. O espectro entre os dois extremos.** "Eventual" sozinho é fraco demais para a maioria dos produtos. As garantias intermediárias, que se pode combinar:
- **Leia as próprias escritas** (*read-your-writes*): o processo nunca vê valor mais velho que a sua última escrita. Caso especial de consistência causal.
- **Leituras monotônicas**: depois de ver um valor, nunca se vê um anterior.
- **Sessão**: as duas acima valem dentro de uma sessão.
- **Causal**: se A avisa B de uma atualização, as leituras seguintes de B a enxergam.

Vogels aponta read-your-writes e leituras monotônicas como as propriedades mais úteis num sistema eventual, e lembra que a janela só precisa ser menor que o tempo até o usuário carregar a próxima página (consistência "percebida pelo usuário").

**4. Regra de decisão.** Para cada operação, pergunte qual **invariante** ela protege e quanto custa violá-la por alguns segundos:

| Se violar... | Escolha | Como obter |
|---|---|---|
| é inaceitável e irreversível (saldo negativo, vender o último item duas vezes, unicidade) | forte (linearizável) | líder único com replicação síncrona, consenso, ou quórum com W + R > N |
| é barato e corrigível (curtidas, feed, contadores, carrinho) | eventual | replicação assíncrona, leitura local, reconciliação de conflitos |
| só incomoda o próprio usuário (ele não vê o que acabou de gravar) | eventual + garantia de sessão | ler do líder logo após escrever, ou token de versão |

**5. Como domar a eventual.**
- **Ler as próprias escritas**: após uma escrita, o cliente lê do líder (ou de réplica que já alcançou a posição da escrita) por alguns segundos, ou a sessão fica "colada" a um servidor. Aceite o custo: perda de balanceamento e de tolerância a falhas.
- **Resolver conflitos** quando duas réplicas aceitam escritas concorrentes: última escrita vence (simples, mas perde dados), fusão por regra de domínio (carrinho: união dos itens, com o risco de item removido reaparecer) ou tipos de dados que convergem por construção.
- **Tornar operações idempotentes e comutativas** sempre que possível, para que a ordem de chegada importe menos.
- **Medir a janela**: exporte o atraso de replicação como métrica e alerte quando passar do que o produto tolera.

```mermaid
flowchart LR
    C[Cliente] -->|escrita| L[(Líder)]
    L -->|replicação assíncrona| R1[(Réplica 1)]
    L -->|replicação assíncrona| R2[(Réplica 2)]
    C -->|leitura logo após escrever| L
    C -->|leitura de rotina| R1
    L -.->|janela de inconsistência| R2
```

## Exemplo

Rede social com um banco principal e duas réplicas de leitura assíncronas.

- O usuário edita o nome no perfil e a tela recarrega. Se a leitura cair numa réplica com 300 ms de atraso, ele vê o nome antigo e acha que o salvamento falhou. **Correção**: nos 5 segundos seguintes a qualquer escrita dele, as leituras do perfil dele vão ao líder (ou carregam o token da escrita e só aceitam réplica que já o alcançou). Isso é read-your-writes sem pagar consistência forte para todo o tráfego.
- O mesmo usuário vê o contador de curtidas de uma foto de outra pessoa 2 segundos defasado. Ninguém é prejudicado: eventual pura.
- A transferência de saldo entre contas usa só o líder, com transação: forte. Se o líder estiver inalcançável, a operação falha em vez de ler saldo velho.

Conta de quórum num armazenamento com N = 3: com W = 2 e R = 2, a leitura intersecta a escrita (2 + 2 = 4 > 3) e tolera uma réplica fora. Com W = 1 e R = 1 (1 + 1 = 2 ≤ 3) a escrita e a leitura são as mais rápidas e disponíveis, ao custo de ler dado velho e, se a única réplica que aceitou a escrita falhar, de perdê-la.

## Quando usar e quando evitar

- **Forte**: dinheiro, estoque limitado, unicidade, travas e eleição de líder, qualquer regra que não pode ser violada nem por um instante. Aceite a latência extra (em replicação entre regiões, uma ida e volta de rede por escrita) e o erro durante partições.
- **Eventual**: dados com leitura muito maior que escrita, tolerantes a atraso e com reconciliação clara: feeds, contadores, catálogos, métricas, caches, presença.
- **Evite** eventual para qualquer dado de que uma decisão irreversível dependa (aprovar crédito com limite lido de réplica velha, por exemplo).
- **Evite** forte global por padrão: custa latência e disponibilidade onde ninguém precisa, e é a razão de muitos sistemas multirregião ficarem lentos sem ganho de negócio.

## Pegadinhas

- **"Eventual" não é "sem garantia".** Exige convergência e, na prática, as garantias de sessão. "Eventual com conflito não resolvido" é bug, não modelo.
- **Consistência forte não é o "C" do ACID.** O "C" do ACID é manter invariantes de integridade numa transação; a forte desta pergunta é sobre réplicas parecerem uma só (linearizabilidade). E isolamento serializável (propriedade de transações) é outro eixo: um modelo de consistência é, em essência, o conjunto de históricos de execução que o sistema permite.
- **Banco "forte" lido por réplica assíncrona deixa de ser forte** para quem lê da réplica. O rótulo vale para o caminho de leitura, não para o produto.
- **W + R > N não encerra a conversa.** Com quórum frouxo, relógios que discordam ou escritas concorrentes, ainda há anomalias; é ferramenta, não garantia automática.
- **Forte não elimina o problema do "ler e depois escrever".** Entre a leitura e a escrita outro cliente pode escrever; precisa de transação, controle otimista (versão) ou trava.
- **Janela de inconsistência é uma métrica, não um adjetivo.** Se ninguém mede o atraso de replicação, a frase "é eventual" esconde o risco.
- **Cache também é réplica eventual.** Quem põe um cache na frente de um banco fortemente consistente cria uma camada eventual.

## Follow-ups do entrevistador

- **Como garantir que o usuário leia o que acabou de escrever, com réplicas assíncronas?** → Ler do líder por uma janela curta após a escrita, ou devolver na escrita um token (posição do log, versão) e exigir que a réplica o tenha alcançado; alternativa: manter a sessão colada a um servidor, aceitando o custo em balanceamento.
- **O que acontece quando duas réplicas aceitam escrita no mesmo item?** → Conflito. Resolva por última escrita vence (perde dados), por fusão de domínio (carrinho) ou por estruturas que convergem sozinhas; ou evite o problema com líder único por item.
- **Como o CAP se liga a isso?** → Em partição, forte exige recusar ou esperar (perde disponibilidade) e eventual responde com dado possivelmente velho. Sem partição, o trade-off continua entre latência e consistência (PACELC).
- **Dá para ter forte e baixa latência?** → Só se a coordenação for barata: dentro de uma região, com poucas réplicas próximas. Entre regiões, cada escrita síncrona paga a distância; reduza com líder próximo do usuário por partição de dados.
- **Quórum R + W > N é forte?** → Garante interseção entre leitura e última escrita confirmada, mas só entrega linearizabilidade com cuidados adicionais (sem quórum frouxo, com tratamento de escritas concorrentes e de relógios).
- **Como você escolheria para um carrinho de compras?** → Eventual com fusão: perder uma adição custa mais venda do que um item removido reaparecer; é o raciocínio que o Dynamo da Amazon registra.
- **Onde fica o "tempo real" nessa conversa?** → Em lugar nenhum: "tempo real" é latência; consistência é sobre quais valores podem ser vistos.

## Ligações com o Atlas

- [Modelos de consistência](../../assuntos/sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia.md): linearizabilidade, serializabilidade e o espectro de garantias mais fracas.
- [Consistência eventual na prática](../../assuntos/sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica.md): janela de inconsistência, convergência e como conviver com leituras defasadas.
- [Garantias de sessão](../../assuntos/sistemas-distribuidos-e-consistencia/08-garantias-de-sessao.md): ler as próprias escritas e leituras monotônicas na prática.
- [Quóruns](../../assuntos/sistemas-distribuidos-e-consistencia/09-quoruns.md): N, R, W e o que a interseção garante e não garante.
- [Conflitos em replicação multi-líder e sem líder](../../assuntos/sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider.md): como reconciliar escritas concorrentes.
- [CAP e PACELC](../../assuntos/sistemas-distribuidos-e-consistencia/05-cap-e-pacelc.md): o preço da consistência em partição e fora dela.
- [Escolha de garantias e antipadrões](../../assuntos/sistemas-distribuidos-e-consistencia/23-escolha-de-garantias-e-antipadroes.md): como decidir a garantia mínima por operação.
- [Replicação e réplicas de leitura](../../assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md): replicação síncrona e assíncrona e defasagem em réplicas.

## Referências

**Livros**
- Martin Kleppmann, *Designing Data-Intensive Applications* — https://dataintensive.net/ — embasa: livro de referência sobre replicação, consistência e consenso (a página consultada só descreve o livro; os conceitos acima são os padrões do tema, não citações do texto).

**Artigos/papers**
- Werner Vogels, "Eventually Consistent" — https://www.allthingsdistributed.com/2008/12/eventually_consistent.html — embasa: definições de consistência forte, fraca, eventual, causal, read-your-writes, de sessão e monotônica; regra N/R/W e os exemplos de configuração.

**Blogs**
- Werner Vogels, "Amazon's Dynamo" — https://www.allthingsdistributed.com/2007/10/amazons_dynamo.html — embasa: consistência eventual com N, R e W ajustáveis, fusão de versões do carrinho e a escolha de disponibilidade sobre consistência.

**Sites/guias de referência**
- Donne Martin, *System Design Primer* (seção de padrões de consistência) — https://github.com/donnemartin/system-design-primer — embasa: resumo de consistência fraca, eventual e forte com replicação assíncrona e síncrona.
- Jepsen, "Consistency Models" — https://jepsen.io/consistency — embasa: definição de modelo de consistência como propriedade de segurança que delimita os históricos legais e o contraste com serializabilidade.
