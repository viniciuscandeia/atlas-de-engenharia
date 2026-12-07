---
categoria: casos-reais
slug: figma-multiplayer-servidor-autoritativo
titulo: "Como o Figma faz colaboração em tempo real sem OT, com servidor autoritativo"
empresa: "Figma"
ano: 2019
dificuldade: staff
frequencia: alta
atlas: [dominios-especializados/06-colaboracao-em-tempo-real, sistemas-distribuidos-e-consistencia/19-crdts, sistemas-distribuidos-e-consistencia/20-sincronizacao-offline-e-local-first, sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider, sistemas-distribuidos-e-consistencia/04-ordenacao-de-eventos-e-difusao, apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente]
---

# Como o Figma faz colaboração em tempo real sem OT, com servidor autoritativo

## Contexto e escala

O Figma é uma ferramenta de design de interfaces que roda no navegador, em que várias pessoas editam o mesmo arquivo ao mesmo tempo. O post de Evan Wallace (Figma, outubro de 2019) descreve o sistema de multiplayer: clientes são páginas web que falam por WebSocket com um cluster de servidores, e o servidor inicia **um processo separado para cada documento multiplayer**; todos que editam aquele documento se conectam ao mesmo processo.

O post não traz números de escala nem benchmarks de throughput. Tudo o que segue sobre arquitetura vem do texto; o que for dedução está marcado como **inferência**.

## O problema

Colaboração simultânea exige que todos os clientes convirjam para o mesmo estado, mesmo com edições concorrentes, latência de rede e clientes offline. O algoritmo clássico para isso é a transformação operacional (OT), a base do Google Docs. O Figma precisava resolver o problema para um editor de design, em que o documento não é uma sequência longa de texto, e sim uma árvore de objetos com propriedades.

## Por que a solução óbvia falhou

**Solução óbvia: adotar OT.** Segundo o post, OT é "desnecessariamente complexa" para o problema do Figma. Sua força está em edição de texto longo, que o Figma não precisava, e seu espaço de estados combinatório é difícil de raciocinar e de provar correto. O objetivo declarado foi manter o sistema "não mais complexo que o necessário", para facilitar implementação, depuração, teste e manutenção.

**Solução óbvia 2: CRDTs puros.** O Figma se inspirou em CRDTs (tipos de dados replicados livres de conflito, que garantem convergência), mas não usa CRDT puro: CRDTs são pensados para sistemas descentralizados sem autoridade central, e o servidor do Figma é a autoridade. Com isso o Figma descarta a sobrecarga necessária para o caso descentralizado e obtém uma implementação mais enxuta e rápida. O post defende que a pesquisa de CRDTs é útil mesmo em sistemas cliente-servidor, como base bem estudada que se pode relaxar.

## Solução recomendada

O que o Figma fez de fato, em peças:

1. **Modelo de documento.** Árvore de objetos (como o DOM do HTML): raiz, páginas, conteúdo. Cada objeto tem um ID e um conjunto de propriedades, equivalente a `Map<ObjectID, Map<Property, Value>>` ou a uma tabela de linhas `(ObjectID, Property, Value)`.
2. **Last-writer-wins por propriedade, com o servidor ordenando.** O servidor guarda o último valor recebido de qualquer cliente para cada propriedade de cada objeto. Mudanças em propriedades diferentes do mesmo objeto não conflitam; mudanças na mesma propriedade de objetos diferentes também não. Só o par (objeto, propriedade) idêntico conflita, e vence o último valor recebido pelo servidor. Como o servidor define a ordem dos eventos, **não são necessários timestamps**. A granularidade é o valor da propriedade: duas edições simultâneas do mesmo texto resultam em uma das duas por inteiro, nunca numa fusão, e o post aceita esse custo.
3. **Cliente otimista sem flicker.** O cliente aplica a edição local na hora. Mudanças vindas do servidor que conflitam com edições locais ainda não confirmadas são descartadas, para que um valor confirmado mais antigo não sobrescreva por um instante o valor local mais novo.
4. **Criar e remover objetos.** São ações explícitas; escrever em um ID não atribuído não cria objeto. A existência funciona como um booleano last-writer-wins por objeto. Apagar remove todos os dados do servidor (ficam no buffer de undo do cliente que apagou), então o servidor não cresce com documentos longevos. O ID do objeto inclui um ID único do cliente, para que clientes gerem IDs sem coordenação; o servidor não pode atribuir IDs porque a criação offline precisa funcionar.
5. **Árvore e reparenting.** O link para o pai é uma propriedade do filho, não uma lista no pai. Assim a identidade se preserva em movimentos e um objeto nunca tem dois pais. Mover não é "apagar e recriar", pois isso perderia edições concorrentes. O servidor rejeita atualização de pai que crie ciclo, mas o cliente não pode rejeitar mudanças do servidor, então pode ver um ciclo momentâneo (A e B pais um do outro). A correção do Figma: parentear temporariamente os objetos entre si e removê-los da árvore até o servidor rejeitar a mudança do cliente e o objeto cair no lugar certo. O objeto some por um instante, o que o post chama de imperfeito mas aceitável para um caso raro e temporário.
6. **Ordem dos filhos por indexação fracionária.** A posição de cada filho é uma fração estritamente entre 0 e 1; inserir entre dois objetos usa a média das posições. Pai e posição ficam numa **única propriedade**, para atualizarem atomicamente (manter a posição do pai antigo após um movimento estaria errado). Num segundo post, o Figma detalha: frações de precisão arbitrária guardadas como strings em base 95; inserções concorrentes entre os mesmos dois vizinhos geram índices duplicados, e o servidor atribui uma posição única à segunda inserção; o intercalamento de inserções concorrentes é aceito porque raramente se sobrepõem e o usuário corrige à mão.
7. **Offline.** Na reconexão, o cliente baixa uma cópia nova, reaplica as edições offline por cima e retoma a sincronização por um novo socket.
8. **Separação de sistemas.** Só mudanças no documento usam esse sistema; comentários, usuários, times e projetos ficam no Postgres, com sincronização própria, porque os trade-offs de desempenho, disponibilidade offline e segurança diferem.

```mermaid
sequenceDiagram
    participant A as Cliente A
    participant S as Servidor do documento
    participant B as Cliente B

    Note over A,B: Mesma propriedade (objeto 7, cor): conflito real
    A->>A: aplica cor=vermelho localmente
    B->>B: aplica cor=azul localmente
    A->>S: set(7, cor, vermelho)
    B->>S: set(7, cor, azul)
    Note over S: ordem de chegada define o vencedor: azul
    S-->>A: set(7, cor, azul) (ack do próprio + estado final)
    S-->>B: set(7, cor, azul)
    Note over A: descarta vermelho local não confirmado, converge para azul

    Note over A,B: Propriedades diferentes: sem conflito
    A->>S: set(7, x, 100)
    B->>S: set(7, cor, verde)
    S-->>A: ambas aplicadas
    S-->>B: ambas aplicadas
```

Os detalhes exatos do protocolo de acks entre cliente e servidor não estão no post; o desenho acima mostra a regra (ordem do servidor, descarte de valores locais conflitantes) e o fluxo de confirmação é **inferência**.

## Resultados

O post não traz ganhos medidos: nenhum benchmark, latência ou throughput. O que ele afirma qualitativamente: o sistema ficou mais simples de implementar, depurar, testar e manter do que OT teria sido, e o autor conclui que multiplayer para um editor visual foi menos assustador do que esperado e que pesquisa e protótipo antecipados compensaram. O protótipo era uma página web que simulava três clientes e um servidor e visualizava o estado do sistema inteiro, o que facilitou testar clientes offline e conexões de banda limitada.

## Lição reaproveitável

Padrão: **servidor central como árbitro da ordem + resolução de conflito na granularidade do dado (propriedade), em vez de transformar operações**.

1. Modele o documento como entidades com propriedades independentes; a maioria das edições concorrentes cai em campos diferentes e não conflita.
2. Se há um servidor autoritativo, ele serve de relógio: a ordem de chegada elimina timestamps, vetores de versão e a maior parte da complexidade de CRDTs puros.
3. Escolha a granularidade do conflito conscientemente: last-writer-wins por propriedade perde uma das duas edições simultâneas do mesmo campo, e isso só é aceitável se o produto tolera.
4. Estruturas que parecem simples (ordem de filhos, mover nós em árvore) exigem regras próprias: índice fracionário, pai e posição numa propriedade só, rejeição de ciclos no servidor.

**Quando aplicar:** dados estruturados (design, quadro, planilha, formulários), servidor sempre no caminho, offline curto.

**Quando não aplicar:** texto longo com edição fina no mesmo parágrafo, em que a perda de uma das duas edições é inaceitável (aí OT ou um CRDT de sequência fazem sentido); ou produtos peer-to-peer/local-first sem servidor autoritativo, em que CRDT puro é o caminho (**inferência**, extensão minha a partir do próprio argumento do post sobre autoridade central).

## Como usar numa entrevista

Cite em: "projete um editor colaborativo" (Google Docs, Figma, Miro), "como resolver conflitos de escrita concorrente", "OT versus CRDT" e "como funciona sincronização offline".

Frase pronta: "Eu não começaria por OT. O Figma tem servidor autoritativo e documento em forma de árvore de objetos com propriedades; então o servidor ordena as atualizações e aplica last-writer-wins por (objeto, propriedade). Edições em campos diferentes não conflitam, e a ordem do servidor dispensa timestamps. Pagamos com a perda de uma das duas edições simultâneas do mesmo campo, e para ordem de filhos uso índice fracionário e rejeito ciclos no servidor."

Aprofundamentos que o entrevistador pode puxar: o que acontece no reparenting concorrente (ciclos); como ordenar filhos sem renumerar; como funciona undo multiplayer; como evitar flicker no cliente; escala (um processo por documento, o que limita o documento a um nó; **inferência**).

## Ligações com o Atlas

- [Colaboração em tempo real](../../assuntos/dominios-especializados/06-colaboracao-em-tempo-real.md): modelo do documento, OT × CRDT e servidor autoritativo no domínio de produto.
- [CRDTs](../../assuntos/sistemas-distribuidos-e-consistencia/19-crdts.md): a teoria em que o Figma se inspira e o que ele relaxa por ter autoridade central.
- [Sincronização offline e local-first](../../assuntos/sistemas-distribuidos-e-consistencia/20-sincronizacao-offline-e-local-first.md): reaplicar edições offline na reconexão.
- [Conflitos em replicação multi-líder e sem líder](../../assuntos/sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider.md): last-writer-wins e seus custos.
- [Ordenação de eventos e difusão](../../assuntos/sistemas-distribuidos-e-consistencia/04-ordenacao-de-eventos-e-difusao.md): o servidor como ponto de ordenação total.
- [Comunicação em tempo real com o cliente](../../assuntos/apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente.md): WebSocket e reconexão de transporte.
- Pergunta relacionada: [Edição colaborativa](../system-design/19-edicao-colaborativa.md).

## Referências

**Artigos/papers**
- Nenhum paper foi aberto (o artigo de Shapiro et al. no HAL retornou página de acesso negado); nenhuma afirmação do texto depende de paper.

**Blogs**
- Evan Wallace (Figma), *How Figma's multiplayer technology works*, 2019 — https://www.figma.com/blog/how-figmas-multiplayer-technology-works/ — embasa: arquitetura, motivo de não usar OT, last-writer-wins por propriedade, IDs, reparenting, ciclos e undo (fonte primária da empresa)
- Figma, *Realtime editing of ordered sequences* — https://www.figma.com/blog/realtime-editing-of-ordered-sequences/ — embasa: indexação fracionária, base 95, duplicatas resolvidas pelo servidor e intercalamento aceito (fonte primária da empresa)

**Sites/guias de referência**
- crdt.tech, *Conflict-free Replicated Data Types* — https://crdt.tech/ — embasa: definição de CRDT e seu uso em sistemas descentralizados e colaborativos, contra o qual se contrasta o desenho do Figma
