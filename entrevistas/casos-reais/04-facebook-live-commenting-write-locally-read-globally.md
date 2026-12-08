---
categoria: casos-reais
slug: facebook-live-commenting-write-locally-read-globally
titulo: "Facebook: comentários ao vivo invertendo 'read locally, write globally'"
empresa: "Facebook"
ano: 2011
dificuldade: staff
frequencia: alta
atlas: [apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente, banco-de-dados/17-replicacao-e-replicas-de-leitura, resiliencia-e-tolerancia-a-falhas/18-arquitetura-multi-regiao, sistemas-distribuidos-e-consistencia/21-consistencia-de-dados-entre-regioes, escalabilidade-e-performance/09-desempenho-de-rede-e-comunicacao, integracao-e-legado/10-polling-e-sincronizacao-incremental]
---

# Facebook: comentários ao vivo invertendo "read locally, write globally"

## Contexto e escala

Em fevereiro de 2011, Ken Deeter descreveu no blog de engenharia do Facebook o *live commenting*, lançado para todos os usuários algumas semanas antes: comentários que aparecem para quem está vendo o conteúdo sem recarregar a página. Segundo o post, a ideia parecia simples, mas foram necessárias várias tentativas de times diferentes até chegar ao desenho certo, e o recurso nasceu num Hackathon.

Números do post: a cada minuto, o Facebook serve mais de 100 milhões de peças de conteúdo que podem receber comentários; no mesmo minuto, usuários enviam cerca de 650 mil comentários que precisam ser roteados aos espectadores certos; e o sistema precisa registrar 16 milhões de novas associações por segundo, cada uma ligando um espectador a um conteúdo que ele está vendo.

## O problema

Para empurrar um comentário a quem está olhando, é preciso saber quem está olhando o quê. Essa informação ("quem está vendo o quê") muda a cada carregamento de página: cada página exibe vários conteúdos, e cada um gera uma escrita de associação. O post resume a inversão de carga: a infraestrutura do Facebook era otimizada para muito mais leituras que escritas, e agora cada carregamento de página exigia várias escritas, e cada comentário exigia uma leitura para descobrir os destinatários.

## Por que a solução óbvia falhou

**Polling.** A primeira abordagem investigada foi consultar periodicamente: cada página com conteúdo comentável perguntava ao servidor se havia comentários novos. Para dar sensação de tempo real, o intervalo teria de ser menor que 5 segundos (e, diz o post, ainda pareceria lento), o que "sobrecarregaria muito facilmente" os servidores. A experimentação simples bastou para concluir que não escalaria.

**Replicar a tabela de visualizações como os demais dados.** O padrão tradicional do Facebook era escrever em um banco e replicar de forma assíncrona para os bancos de todas as regiões, o que faz sentido quando escrever é bem mais raro que ler: o post chama isso de "read locally, write globally". Aqui a taxa de escrita (16 milhões de associações por segundo) é enorme, e replicar todas essas escritas entre data centers custaria banda de longa distância, cara (o post fala em poupar essa banda). **Inferência:** além disso, o dado só é lido quando surge um comentário. **Inferência:** a proporção é grande: 650 mil comentários por minuto são cerca de 10,8 mil por segundo, contra 16 milhões de escritas de associação por segundo, ou seja, na casa de mil e quinhentas escritas por comentário (a comparação mistura contagens do post de naturezas diferentes e serve só como ordem de grandeza).

## Solução recomendada

O Facebook inverteu o princípio: **"write locally, read globally"**.

1. **Escrita local.** Camadas de armazenamento distribuído que só tratam escritas locais em cada data center. Quando um usuário carrega o News Feed por um request ao data center da Virgínia, o sistema registra, no armazenamento do mesmo data center, que ele está vendo aqueles conteúdos, para poder empurrar-lhe novos comentários.
2. **Leitura global, só quando há comentário.** Quando alguém comenta, o sistema busca a informação de visualização em todos os data centers do país, combina e empurra as atualizações.
3. **Custo aceito.** Cada comentário gera várias leituras entre regiões, mas isso funciona porque a taxa de comentários é bem menor que a de visualizações. Ler globalmente evita replicar um grande volume de escritas entre data centers e poupa banda de longa distância.

```mermaid
flowchart TB
    subgraph DC1["Data center A"]
        U1["Espectador carrega o feed"] -->|escrita local: quem vê o quê| S1[("Armazenamento de visualizações A")]
    end
    subgraph DC2["Data center B"]
        U2["Espectador carrega o feed"] -->|escrita local| S2[("Armazenamento de visualizações B")]
    end
    C["Autor envia comentário"] --> R["Roteador do comentário"]
    R -->|leitura global: quem vê este conteúdo?| S1
    R -->|leitura global| S2
    R -->|une os destinatários e empurra| P["Push aos espectadores"]
```

O post não nomeia o armazenamento usado, nem detalha o mecanismo de push ao navegador ou o número de data centers consultados; o desenho acima mostra só o que ele afirma.

## Resultados

- Viabilizou 16 milhões de associações viewer-conteúdo por segundo e o roteamento de cerca de 650 mil comentários por minuto para o conjunto de espectadores certo, segundo o post.
- O post não traz medidas de latência de entrega nem de banda poupada, apenas a justificativa qualitativa (evitar replicar escritas de alto volume entre data centers).

## Lição reaproveitável

Padrão: **escolher onde pagar o custo global conforme a razão escrita/leitura**: se escrever é muito mais frequente que ler, escreva localmente e agregue na leitura (*scatter-gather*); se ler é mais frequente, replique na escrita.

1. Meça a taxa de cada operação antes de copiar o padrão da casa. A mesma regra "leitura barata, escrita cara" que serve a 99% dos dados falha para dado de presença ou visualização, de escrita intensa e leitura rara.
2. **Inferência (minha, não do post):** dados efêmeros e de alto volume raramente precisam ser replicados; perdê-los num data center só reduz a precisão do push.
3. A operação rara (aqui, o comentário) pode ser a cara.

**Quando aplicar:** presença, "quem está vendo", sessões, assinaturas de push, contadores locais; sempre que escritas superam muito as leituras e o dado é efêmero.

**Quando não aplicar:** se a leitura global fica na latência crítica e frequente (o custo de cada leitura multiplica por número de regiões), ou se o dado precisa sobreviver à perda de um data center (a escrita local não é replicada). Com muitas regiões, o scatter-gather vira cauda de latência: a leitura espera a região mais lenta (**inferência**).

## Como usar numa entrevista

Cite em: "projete comentários ao vivo", "presença online / quem está vendo", "notificações em tempo real em multi-região", "polling versus push" e "como replicar dado de escrita intensa entre regiões".

Frase pronta: "Eu inverto a replicação: escrevo a visualização só no data center local e leio de todos quando sai um comentário. O Facebook fazia 16 milhões de associações de visualização por segundo contra cerca de 650 mil comentários por minuto, então replicar as escritas custaria mais banda que fazer leituras entre regiões a cada comentário."

Aprofundamentos prováveis: como lidar com data center fora do ar durante a leitura global; como o push chega ao navegador depois de achar os destinatários; como expirar associações antigas.

## Ligações com o Atlas

- [Comunicação em tempo real com o cliente](../../assuntos/apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente.md): polling versus push e o custo de saber quem assina o quê.
- [Replicação e réplicas de leitura](../../assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md): o padrão tradicional que o caso inverte.
- [Arquitetura multi-região](../../assuntos/resiliencia-e-tolerancia-a-falhas/18-arquitetura-multi-regiao.md): quando manter dado só na região de origem.
- [Consistência de dados entre regiões](../../assuntos/sistemas-distribuidos-e-consistencia/21-consistencia-de-dados-entre-regioes.md): o preço de replicar ou de ler entre regiões.
- [Desempenho de rede e comunicação](../../assuntos/escalabilidade-e-performance/09-desempenho-de-rede-e-comunicacao.md): banda de longa distância como recurso a poupar.
- [Polling e sincronização incremental](../../assuntos/integracao-e-legado/10-polling-e-sincronizacao-incremental.md): por que o polling rápido não escalou.
- Perguntas relacionadas: [Comentários e curtidas ao vivo](../system-design/28-comentarios-e-curtidas-ao-vivo.md), [Chat em tempo real](../system-design/04-chat-em-tempo-real.md).

## Referências

**Blogs**
- Ken Deeter (Facebook), *Live Commenting: Behind the Scenes*, 2011 — https://engineering.fb.com/2011/02/07/core-infra/live-commenting-behind-the-scenes/ — embasa: escala (100 milhões de conteúdos e 650 mil comentários por minuto, 16 milhões de associações por segundo), falha do polling e "write locally, read globally" (fonte primária da empresa)

**Artigos/papers**
- Rajesh Nishtala et al., *Scaling Memcache at Facebook*, NSDI 2013 — https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf — embasa: o padrão tradicional que o Facebook usava (região mestre fornece o fluxo de dados que mantém as regiões não mestras atualizadas)
- Akhilesh Gupta (LinkedIn), palestra sobre entrega em tempo real, QCon London (InfoQ) — https://www.infoq.com/presentations/linkedin-play-akka-distributed-systems — embasa: caso comparável de outra empresa (assinaturas guardadas localmente em cada data center e eventos publicados aos pares), citado como comparação, não como parte da solução do Facebook
