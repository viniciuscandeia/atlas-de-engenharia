---
categoria: casos-reais
slug: twitter-timeline-fanout-on-write-hibrido
titulo: "Twitter: timelines com fanout on write em Redis e híbrido para celebridades"
empresa: "Twitter"
ano: 2012
dificuldade: senior
frequencia: alta
atlas: [banco-de-dados/06-desnormalizacao-consciente, escalabilidade-e-performance/10-reducao-de-trabalho-no-caminho-da-requisicao, escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache, escalabilidade-e-performance/19-politicas-de-evicao-e-dimensionamento-de-cache, escalabilidade-e-performance/20-cache-distribuido, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo]
---

# Twitter: timelines com fanout on write em Redis e híbrido para celebridades

## Contexto e escala

O Twitter, rede de microblog, tem a timeline inicial (home timeline) como a operação mais acessada do produto. Raffi Krikorian, diretor de Application Services do Twitter, descreveu a arquitetura em palestras da QCon em 2012 (QCon New York, outubro de 2012, e QCon San Francisco 2012, gravada em 2013). **Aviso sobre as fontes:** as páginas da InfoQ só confirmam o tema e os autores da palestra (não vi o vídeo); os números abaixo vêm do resumo do High Scalability, que é fonte secundária, e devem ser lidos como "segundo esse resumo".

Números do resumo, para a época:

- 150 milhões de usuários ativos no mundo.
- Cerca de 300 mil QPS de leitura de timelines contra cerca de 6 mil requisições por segundo de escrita. O texto também cita "na ordem de 4 mil QPS" para a entrada de tweets e não reconcilia as duas cifras; use 6 mil como o valor do trecho de leitura/escrita.
- 400 milhões de tweets por dia: média de 5 mil por segundo, pico diário de 7 mil e mais de 12 mil por segundo em grandes eventos.
- 30 bilhões de entregas de timeline por dia (cerca de 300 mil por segundo); p50 de 3,5 s para entregar um tweet a 1 milhão de seguidores; meta de entregar em menos de 5 s.
- Timeline Service com mediana de 5 ms e p99 de 100 ms.

## O problema

O Twitter é um sistema de consumo, não de produção: o resumo cita 300 mil QPS lendo timelines contra cerca de 6 mil de escrita, ou seja, **cerca de 50 leituras por escrita** (conta minha: 300.000 / 6.000). A timeline de um usuário é a união dos tweets de todas as contas que ele segue, ordenada por tempo. Gerar essa união a cada abertura de app significaria, para cada leitura, consultar os tweets recentes de centenas de contas e fazer o merge, sob p99 de dezenas de milissegundos.

## Por que a solução óbvia falhou

**Solução óbvia: montar a timeline na leitura (fanout on read).** Cada requisição consulta a lista de quem o usuário segue, busca os tweets recentes de cada um e intercala por tempo. É correta e barata na escrita (um tweet é uma inserção), mas põe o trabalho caro justamente no caminho que recebe 50 vezes mais tráfego. O custo por leitura cresce com o número de contas seguidas, e o resultado é recalculado em toda abertura mesmo que nada tenha mudado. O resumo descreve a decisão oposta com estas palavras: fazer muito processamento quando o tweet chega, para saber para onde ele deve ir, de modo que a leitura não faça computação.

A solução oposta, **fanout on write puro**, também tem um limite que a própria palestra expõe: o custo da escrita é O(n) no número de seguidores. Para uma conta com 20 mil seguidores, um tweet gera 20 mil inserções no cluster. Para contas com dezenas de milhões de seguidores (o resumo cita uma conta com 31 milhões), a fila de entrega se acumula, a ordem se perde (respostas podem aparecer antes do tweet original) e "as filas ficam cheias o tempo todo para fanouts de alto valor".

## Solução recomendada

O que o Twitter fez, segundo o resumo:

1. **Fanout on write para a maioria.** Quando um tweet chega, um processo de entrega consulta o grafo social e insere o ID do tweet na lista da timeline de cada seguidor. A lista é uma lista nativa do Redis (cache em memória) no cluster de timelines. A entrega é feita em lotes: "pipelined 4k destinations at a time".
2. **Timeline como lista curta de IDs.** A home timeline fica no Redis com **800 entradas**; cada entrada guarda o ID do tweet, o ID do autor e 4 bytes de bits de flags (retweet, resposta etc.). Cada timeline é replicada 3 vezes em 3 máquinas. O cluster tem "alguns terabytes de RAM", e a memória é o recurso que limita o comprimento da timeline. Paginar além das 800 entradas bate nesse limite (o resumo não detalha o que acontece depois).
3. **Só usuários ativos.** Usuário ativo é quem fez login nos últimos 30 dias (janela ajustável conforme capacidade do cache). Para os demais, o tweet não entra no cache e a timeline fica só em disco; se um usuário volta, a timeline é reconstruída a partir do disco ("reconstruction"). Isso corta o fanout para contas que ninguém vai ler.
4. **Leitura O(1).** Ler a timeline é achar a máquina do Redis certa e ler a lista: sem computação, sem merge.
5. **Híbrido para contas gigantes (em transição na época).** O resumo descreve a mudança de "fazer todo o trabalho na escrita" para "mais trabalho na leitura para contas de alto valor": para contas como a de uma celebridade, não fazer fanout e **mesclar a timeline dela na hora da leitura**. O texto estima que isso economizaria "dezenas de por cento" de recursos computacionais; é uma estimativa citada no resumo, não um resultado medido que eu possa confirmar.

```mermaid
flowchart TD
    T["Novo tweet"] --> G["Consulta o grafo social"]
    G --> D{"Autor tem seguidores demais?"}
    D -- "não: fanout on write" --> F["Insere o ID na lista Redis de cada seguidor ativo, em lotes de 4k"]
    D -- "sim: conta gigante" --> S["Não faz fanout; guarda só na lista do próprio autor"]
    R["Leitura da home timeline"] --> L["Lê a lista de 800 IDs no Redis"]
    L --> M{"Segue conta gigante?"}
    M -- "sim" --> X["Mescla os tweets recentes dessas contas na leitura"]
    M -- "não" --> H["Hidrata os IDs com o conteúdo dos tweets"]
    X --> H
    F --> L
```

O limiar que define "seguidores demais" não aparece no resumo; é parâmetro de ajuste (inferência minha).

## Resultados

Segundo o resumo (fonte secundária): leitura de timeline com mediana de 5 ms e p99 de 100 ms no Timeline Service; cerca de 300 mil entregas por segundo e 30 bilhões por dia; p50 de 3,5 s para entregar a 1 milhão de seguidores, com meta de 5 s que "nem sempre vale" para tweets de celebridades. O ganho de "dezenas de por cento" do modelo híbrido é estimativa, não medição. Não há, no material que abri, comparação antes e depois com a abordagem de montar na leitura.

Número derivado, para entrevista (conta minha): 30 bilhões de entregas por dia sobre 400 milhões de tweets por dia dão cerca de **75 entregas por tweet, em média**, mas com cauda enorme: a média esconde contas com milhões de seguidores, que é exatamente o motivo do híbrido.

## Lição reaproveitável

Padrão: **precomputar na escrita o que é lido muito mais do que escrito (fanout on write), com uma exceção para a cauda pesada (merge na leitura).**

- Troque custo de leitura (proporcional ao tráfego) por custo de escrita (proporcional ao número de seguidores) quando a razão leitura/escrita é de dezenas para um.
- Limite o que se guarda (800 IDs, só usuários ativos) para que a memória seja finita e previsível.
- Guarde IDs, não conteúdo: a lista é pequena, e o conteúdo é hidratado de outro serviço.
- Trate a distribuição de seguidores como cauda longa: use o modelo push para a maioria e pull para os outliers.

**Quando aplicar:** feeds, notificações, atividade; leitura muito maior que escrita; distribuição de fanout muito assimétrica; tolera-se atraso de segundos na entrega.

**Quando não aplicar:** a leitura é rara ou personalizada demais para precomputar (ranking que muda por usuário a cada abertura); o grafo muda mais do que o conteúdo (seguir/deixar de seguir precisa reescrever listas); a ordem estrita é obrigatória e o fanout de contas gigantes não pode acumular atraso.

## Como usar numa entrevista

Cite em: "projete o feed de notícias / timeline", "como lidar com usuários com milhões de seguidores (celebridade/hot key)", "push versus pull", "projete notificações" e qualquer pergunta sobre trocar custo de leitura por custo de escrita.

Frase pronta: "A timeline é lida cerca de 50 vezes mais do que escrita, então o Twitter faz fanout on write: cada tweet insere o ID na lista Redis de cada seguidor ativo, 800 itens por timeline, e a leitura vira O(1). Para contas gigantes o fanout custaria milhões de inserções por tweet, então esse grupo é mesclado na leitura: modelo híbrido."

Aprofundamentos que o entrevistador pode puxar: como reconstruir a timeline de quem ficou inativo; o que acontece com seguir/deixar de seguir; como evitar que uma celebridade vire hot key; ordenação e consistência quando a fila de fanout atrasa.

## Ligações com o Atlas

- [Desnormalização consciente](../../assuntos/banco-de-dados/06-desnormalizacao-consciente.md): a timeline precomputada é dado derivado, com custo de escrita e risco de divergência.
- [Redução de trabalho no caminho da requisição](../../assuntos/escalabilidade-e-performance/10-reducao-de-trabalho-no-caminho-da-requisicao.md): mover trabalho da leitura para a escrita.
- [Padrões de leitura e escrita em cache](../../assuntos/escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache.md): a lista Redis como estrutura preenchida na escrita.
- [Políticas de evicção e dimensionamento de cache](../../assuntos/escalabilidade-e-performance/19-politicas-de-evicao-e-dimensionamento-de-cache.md): por que limitar a 800 itens e só usuários ativos, com a RAM como recurso limitante.
- [Cache distribuído](../../assuntos/escalabilidade-e-performance/20-cache-distribuido.md): cluster em memória com réplicas.
- [Back-pressure e controle de fluxo](../../assuntos/mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo.md): filas de fanout que enchem para contas grandes.
- Perguntas relacionadas: [Feed de notícias](../system-design/03-feed-de-noticias.md).

## Referências

**Artigos/papers**
- Raffi Krikorian (Twitter), *Twitter Timeline Scalability*, QCon SF 2012, InfoQ — https://www.infoq.com/presentations/Twitter-Timeline-Scalability — embasa: autoria, evento e tema da palestra da empresa (fonte primária; só a página foi aberta, o vídeo não)
- Raffi Krikorian (Twitter), *Real-Time Delivery Architecture at Twitter*, QCon NY 2012, InfoQ — https://www.infoq.com/presentations/Real-Time-Delivery-Twitter — embasa: que a palestra trata do caminho de escrita e de leitura da timeline (fonte primária; só a página foi aberta)

**Blogs**
- High Scalability, *The Architecture Twitter Uses to Deal with 150M Active Users* — https://highscalability.com/the-architecture-twitter-uses-to-deal-with-150m-active-users/ — embasa: todos os números de escala, as 800 entradas, usuários ativos em 30 dias, 20 mil inserções para 20 mil seguidores e o merge na leitura para contas gigantes (resumo secundário da palestra)

**Sites/guias de referência**
- Redis, documentação de *Lists* — https://redis.io/docs/latest/develop/data-types/lists/ — embasa: LPUSH em O(1) independente do tamanho da lista e uso como coleção limitada com LTRIM; a combinação LPUSH + LTRIM como timeline limitada é inferência minha
