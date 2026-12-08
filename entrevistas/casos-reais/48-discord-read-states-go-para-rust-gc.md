---
categoria: casos-reais
slug: discord-read-states-go-para-rust-gc
titulo: "Discord: eliminar picos de latência do GC portando Read States de Go para Rust"
empresa: "Discord"
ano: 2020
dificuldade: pleno
frequencia: alta
atlas: [escalabilidade-e-performance/02-latencia-percentis-e-cauda, escalabilidade-e-performance/08-eficiencia-de-processamento-e-memoria, escalabilidade-e-performance/19-politicas-de-evicao-e-dimensionamento-de-cache, escalabilidade-e-performance/05-profiling/05-memoria-alocacao-retencao-e-vazamentos, escalabilidade-e-performance/05-profiling/06-profiling-continuo-comparacao-e-por-requisicao, design-de-codigo/23-refatoracao/06-mudancas-de-grande-porte-no-codigo]
---

# Discord: eliminar picos de latência do GC portando Read States de Go para Rust

## Contexto e escala

O Discord é um aplicativo de chat em comunidades (servidores e canais). O serviço Read States registra, por usuário e por canal, até onde cada um leu, com vários contadores atualizados atomicamente (como o número de menções não lidas). Ele é consultado ao conectar, ao enviar mensagens e ao ler mensagens, ou seja, está no caminho quente. Números do post (Jesse Howarth, 4 de fevereiro de 2020): bilhões de Read States no total; o cache de cada servidor tem milhões de usuários e dezenas de milhões de Read States; centenas de milhares de atualizações de cache por segundo; dezenas de milhares de escritas no banco por segundo.

## O problema

Cada servidor do serviço mantinha um cache LRU de Read States para atualizar contadores rapidamente. A persistência ficava num cluster Cassandra: cada atualização agenda um commit no banco 30 segundos depois, e a remoção de uma chave do cache grava o Read State. O serviço era escrito em Go, e a latência e o uso de CPU subiam em picos a cada cerca de 2 minutos. O post mostra o padrão em gráficos; o texto não traz valores numéricos.

A causa identificada: o coletor de lixo do Go precisava varrer todo o cache LRU para decidir quais memórias já não tinham referências, e o Go força um GC pelo menos a cada 2 minutos, mesmo sem crescimento do heap. A equipe escrevia código com poucas alocações e não esperava gerar tanto lixo.

## Por que a solução óbvia falhou

Tentaram o ajuste esperado em Go, e o post lista o que não funcionou:

- **Mudar o GC percent** (criaram um endpoint para alterá-lo em tempo real): sem efeito, porque a alocação era lenta demais para disparar GCs com mais frequência.
- **Reduzir o cache:** diminuiu os picos, mas aumentou a latência p99, pois mais leituras iam ao banco. O que se ganhava na cauda do GC se perdia na cauda do cache miss.
- **Particionar** o cache em várias LRUs por servidor e escolher por teste de carga uma capacidade aceitável.
- **Trocar a versão do Go:** o post cita a 1.9.2 em uso e diz que as versões 1.8, 1.9 e 1.10 não trouxeram melhora.

O problema é estrutural: o custo de cada ciclo de GC cresce com o heap vivo, e o serviço existe para manter um heap vivo enorme. O guia oficial de GC do Go diz que o custo marginal é proporcional ao heap vivo e que mais ponteiros significam mais trabalho, pois o GC precisa visitar todos. Aviso importante: o post é de 2020 e usa Go 1.9.2; o GC do Go evoluiu desde então, então não se deve generalizar a conclusão sobre versões atuais.

## Solução recomendada

O que o Discord fez: portou o serviço para Rust. Em Rust não há coletor de lixo: o modelo de ownership libera o valor quando o dono sai de escopo (regra do livro oficial: cada valor tem um dono, só um por vez, e quando o dono sai de escopo o valor é liberado). Assim, remover uma entrada do LRU libera a memória na hora, sem varredura periódica do cache inteiro.

Passos descritos no post:

1. Port inicial concluído em maio de 2019. Na primeira carga de teste a latência era igual à do Go, mas sem os picos.
2. Otimizações: troca de `HashMap` por `BTreeMap` no LRU para reduzir memória, troca da biblioteca de métricas por uma que usa concorrência moderna e redução de cópias de memória.
3. Async: o async estável do Rust ainda era insuficiente na época, então usaram o Rust nightly até ele chegar à versão estável (risco aceito de forma consciente).
4. Lançamento em um único nó canário e depois na frota inteira.
5. Depois de alguns dias estável, a capacidade do cache LRU subiu para 8 milhões de Read States, possível com máquinas de mais memória e uma estrutura que usa menos memória.

```mermaid
flowchart TD
    subgraph go["Versão Go"]
        A["Update de Read State"] --> B["LRU grande na heap"]
        B --> C["GC varre o LRU inteiro a cada cerca de 2 min"]
        C --> D["Pico de latência e CPU"]
        B --> E["Cache menor: menos pico, p99 pior por miss no banco"]
    end
    subgraph rust["Versão Rust"]
        F["Update de Read State"] --> G["LRU com BTreeMap"]
        G --> H["Eviction libera memória na hora (drop)"]
        H --> I["Sem pausas de GC"]
        I --> J["Cache de 8 milhões de Read States"]
    end
```

## Resultados

Do post: sem picos de latência no Rust; depois das otimizações o Rust superou o Go em latência, CPU e memória; a capacidade do cache LRU passou a 8 milhões de Read States; a latência média passou a ser medida em microssegundos e a latência máxima de menções em milissegundos; a atualização para tokio 0.2 reduziu a CPU sem custo extra. Importante: o texto não traz valores numéricos de latência média, p99 ou máxima nem percentuais de ganho (aparecem só em gráficos), então não há como citar ganho percentual com base na fonte.

## Lição reaproveitável

**Quando um serviço mantém um heap vivo muito grande de objetos pequenos com ponteiros, o custo do GC cresce com o tamanho do cache, e os dois controles (tamanho do cache, frequência do GC) trocam um problema de cauda por outro.** Padrão: identifique a periodicidade (picos regulares, aqui de cerca de 2 minutos), correlacione com o GC e meça antes de reescrever.

Opções por ordem de custo (a ordem e as duas últimas são inferência minha, o post só relata o port): reduzir ponteiros e alocações na estrutura (o guia do Go sugere índices em vez de ponteiros e agrupar dados sem ponteiros); tirar o cache do heap gerenciado (cache fora do processo ou memória fora do heap); por último, trocar de linguagem.

**Quando aplicar a troca:** latência de cauda é requisito, o heap vivo é grande e já se esgotaram os ajustes. **Quando não:** a maioria dos serviços não tem esse perfil, e reescrever custa meses, ferramental e contratação. O próprio Discord assumiu o custo do Rust nightly. Se o GC moderno resolve com a versão atual da linguagem, atualizar é bem mais barato.

## Como usar numa entrevista

Cite em: "p99 alto com média boa", "picos periódicos de latência", "cache em memória grande no serviço", "quando vale reescrever em outra linguagem", "garbage collection versus gerenciamento manual".

Frase pronta: "Picos regulares de latência me fazem suspeitar de GC varrendo um heap grande. O Discord viu picos a cada cerca de 2 minutos no Read States em Go; reduzir o cache melhorou o pico mas piorou o p99, então portaram para Rust, onde a memória é liberada na remoção, e o cache foi a 8 milhões de itens. Eu primeiro mediria e tentaria reduzir ponteiros antes de reescrever."

Aprofundamentos que o entrevistador pode puxar: como confirmar que é GC (pausas no perfil, `GODEBUG=gctrace`, correlação temporal); por que o p99 piora com cache menor; riscos de reescrita (paridade de comportamento, canário).

## Ligações com o Atlas

- [Latência, percentis e cauda](../../assuntos/escalabilidade-e-performance/02-latencia-percentis-e-cauda.md): por que a cauda (p99) mostra o problema que a média esconde.
- [Eficiência de processamento e memória](../../assuntos/escalabilidade-e-performance/08-eficiencia-de-processamento-e-memoria.md): custo de GC e de memória por item de cache.
- [Políticas de evicção e dimensionamento de cache](../../assuntos/escalabilidade-e-performance/19-politicas-de-evicao-e-dimensionamento-de-cache.md): LRU e a troca entre tamanho do cache e taxa de miss.
- [Memória: alocação, retenção e vazamentos](../../assuntos/escalabilidade-e-performance/05-profiling/05-memoria-alocacao-retencao-e-vazamentos.md): como enxergar alocação e retenção no perfil.
- [Profiling contínuo, comparação e por requisição](../../assuntos/escalabilidade-e-performance/05-profiling/06-profiling-continuo-comparacao-e-por-requisicao.md): comparar antes e depois e achar picos periódicos.
- [Mudanças de grande porte no código](../../assuntos/design-de-codigo/23-refatoracao/06-mudancas-de-grande-porte-no-codigo.md): reescrita incremental e canário.
- Perguntas relacionadas: [Latência p99 sobe e média não](../incidentes/18-latencia-p99-sobe-media-nao.md), [Vazamento de memória em produção](../incidentes/02-vazamento-de-memoria-em-producao.md).

## Referências

**Artigos/papers**
- Rust Project, *The Rust Programming Language*, cap. 4.1 "What Is Ownership?" — https://doc.rust-lang.org/book/ch04-01-what-is-ownership.html — embasa: regras de ownership, valor liberado quando o dono sai de escopo, contraste com GC

**Blogs**
- Jesse Howarth (Discord), *Why Discord is switching from Go to Rust* — https://discord.com/blog/why-discord-is-switching-from-go-to-rust — embasa: escala, LRU, picos a cada cerca de 2 min, tentativas em Go, port para Rust, 8 milhões de Read States (fonte primária da empresa)

**Sites/guias de referência**
- Go Authors, *A Guide to the Go Garbage Collector* — https://go.dev/doc/gc-guide — embasa: custo do GC proporcional ao heap vivo, efeito de ponteiros, sugestões de índices em vez de ponteiros
