---
categoria: casos-reais
slug: discord-member-list-sortedset-rust-nif
titulo: "Discord: lista de membros ordenada com SortedSet em Rust NIF"
empresa: "Discord"
ano: 2019
dificuldade: senior
frequencia: media
atlas: [concorrencia-e-estado/10-confinamento-imutabilidade-e-estruturas-concorrentes, design-de-codigo/08-paradigma-funcional-e-imutabilidade/02-imutabilidade-e-estruturas-persistentes, escalabilidade-e-performance/08-eficiencia-de-processamento-e-memoria, escalabilidade-e-performance/06-benchmarking-e-medicao-de-desempenho, concorrencia-e-estado/04-modelos-de-concorrencia, banco-de-dados/09-indices]
---

# Discord: lista de membros ordenada com SortedSet em Rust NIF

## Contexto e escala

O Discord, plataforma de chat organizada em comunidades (guilds), publicou em 17 de maio de 2019 (Matt Nowack) como resolveu um gargalo da lista de membros (Member List) usando Rust dentro do backend em Elixir. O título do post cita 11 milhões de usuários concorrentes, mas o corpo não traz esse número; a maior guild citada tem **200.000 pessoas**.

A Member List é a lista de pessoas no lado direito da tela. O Discord a mudou para enviar ao cliente só as atualizações da parte visível, em vez de todos os membros. No servidor, isso exigiu uma estrutura que guardasse centenas de milhares de entradas numa ordem definida, aguentasse muitas mutações e informasse os **índices** onde itens entram e saem (para o cliente saber em que posição aplicar a mudança).

## O problema

Elixir tem dados imutáveis: cada mudança gera uma nova estrutura. No exemplo do post, adicionar um membro a uma guild de 100.000 membros significa construir uma lista nova de 100.001. A BEAM usa estruturas persistentes quando pode, mas o time constatou que não eram rápidas o bastante nessa escala.

Medida inicial: uma lista simples mantida ordenada, com 5.000 itens, levava de 500 µs a 3.000 µs por inserção; com **250.000 itens, inserindo no fim, cerca de 170.000 µs (170 ms)** por inserção. Cada entrada ou saída de membro numa guild grande custava um terço de segundo ou mais no processo da guild (conta minha: 170 ms é cerca de 6 inserções por segundo, antes de qualquer outro trabalho do processo).

## Por que a solução óbvia falhou

**Solução óbvia 1: `MapSet`.** Não garante ordem, e a lista precisa de ordem e de índices. Descartado no post.

**Solução óbvia 2: lista ordenada ou `ordsets` do Erlang.** A lista embrulhada custa 170.000 µs com 250.000 itens. O `ordsets` melhora (27.000 µs no pior caso com 250.000 itens, cerca de 5 vezes mais rápido), mas ainda é linear: o custo cresce com o tamanho e mantém a guild ocupada por dezenas de milissegundos por mudança.

**Solução óbvia 3: estruturas em Elixir puro, mais espertas.** O Discord tentou duas, inspiradas em skip list:

- Cadeia de `ordsets` pequenos ("cells"), cada um com primeiro item, último item e contagem: 5.000 µs para inserir no fim com 250.000 itens (5 vezes mais rápido que `ordsets`, 34 vezes mais que a lista), mas 19.000 µs inserindo no início, porque uma inserção na frente empurra itens por todas as células cheias em cascata.
- `OrderedSet` com células que se dividem ao encher: o pior caso passa a ser uma divisão de célula, em vez de 2N operações de célula. Resultado: de 4 µs a 34 µs em listas pequenas; com 250.000 itens, 4 µs no início e **640 µs no fim**. O post considera 250.000 membros o limite de escala dessa versão.

## Solução recomendada

O que o Discord fez: implementar a estrutura em **Rust** e chamá-la do Elixir como **NIF** (Native Implemented Function: função nativa carregada na VM, que se comporta como função embutida), usando a biblioteca **Rustler**, que oferece uma forma segura de escrever NIFs.

- Antes de comprometer, um spike de uma semana com inteiros mostrou 0,4 µs no melhor caso e 2,85 µs no pior para inserção.
- A versão final, `SortedSet`, suporta a maior parte dos termos Erlang e as operações que a Member List usa. Benchmarks de **5.000 a 1.000.000 de itens: melhor caso 0,61 µs, pior caso 3,68 µs**. O pior caso do Rust igualou o melhor caso da iteração anterior em Elixir.
- Como todas as operações ficam bem abaixo de 1 ms, o time diz que pôde confiar nas garantias do Rustler e não precisou tratar reduções nem ceder o agendador. Para quem chama, o módulo parece Elixir comum.
- Segurança: o Rustler promete que o código Rust "não deve conseguir derrubar a BEAM"; o README diz que captura panics de Rust antes que atravessem para o C. O post afirma desempenho melhor sem impacto na pressão de memória.

```mermaid
flowchart LR
    G["Processo da guild em Elixir"] -->|"insert(membro)"| N["NIF via Rustler"]
    N --> S["SortedSet em Rust: estrutura ordenada mutável em memória"]
    S -->|"índice da inserção"| N
    N -->|"índice, em 0,6 a 3,7 µs"| G
    G --> U["Atualização só da parte visível da lista no cliente"]
```

O diagrama mostra a interface (insere, devolve o índice). A organização interna do SortedSet em Rust não é detalhada no post; qualquer descrição de buckets ou vetores seria inferência.

## Resultados

Medido e citado no post (tempos por operação, sempre do mesmo tipo de inserção):

| Abordagem | Caso | Tempo |
|---|---|---|
| Lista embrulhada | 250.000 itens, inserção no fim | cerca de 170.000 µs |
| `ordsets` | 250.000 itens, pior caso | 27.000 µs |
| Células encadeadas | 250.000 itens, fim / início | 5.000 µs / 19.000 µs |
| `OrderedSet` (Elixir) | 250.000 itens, início / fim | 4 µs / 640 µs |
| `SortedSet` (Rust NIF) | 5.000 a 1.000.000 itens | 0,61 a 3,68 µs |

Conta minha: no pior caso de 250.000 itens, de 170.000 µs para 3,68 µs é uma redução de cerca de 46.000 vezes. O `SortedSet` hoje sustenta toda guild do Discord, da de 3 pessoas à de 200.000, e a biblioteca é código aberto (`sorted_set_nif`).

## Lição reaproveitável

Padrões:

1. **Itere no algoritmo antes de trocar de linguagem.** O Discord passou por lista, `ordsets`, células e `OrderedSet` (de 170.000 µs para 640 µs, em Elixir puro) antes de recorrer ao Rust. Só então o salto de 640 µs para menos de 4 µs justificou o custo operacional.
2. **Estrutura mutável de alta frequência numa linguagem de dados imutáveis é um bom candidato a código nativo.** Isole-a atrás de uma interface pequena, de modo que o resto do sistema não saiba da linguagem.
3. **Escolha a ferramenta de integração pelo modo de falha, não só pela velocidade.** NIF em C pode derrubar a VM inteira; Rustler troca parte desse risco por garantias de memória do Rust.
4. **Meça nas escalas reais**, de 5 mil a 1 milhão de itens, e não em um tamanho só.

**Quando aplicar:** estrutura de dados central, chamada com muita frequência, em que o custo da linguagem hospedeira (imutabilidade, cópia, GC) domina; tamanho que cresce até centenas de milhares de itens; operações curtas.

**Quando não aplicar:** a operação é longa (NIF que demora mais de cerca de 1 ms degrada a responsividade da VM; a documentação do Erlang manda usar dirty schedulers ou dividir o trabalho); o gargalo não está na estrutura; o time não tem competência para operar dois ecossistemas; um NIF que falha derruba a VM inteira, e o Rustler só reduz esse risco, não o elimina para código `unsafe`.

## Como usar numa entrevista

Cite em: "projete a lista de membros/online de um canal", "estrutura de dados para ranking/leaderboard ordenado", "quando reescrever o gargalo em outra linguagem", "como medir e otimizar um hot path".

Frase pronta: "Eu primeiro mediria e tentaria melhorar o algoritmo: o Discord foi de 170 ms por inserção numa lista de 250 mil membros para 640 µs só trocando a estrutura. O que sobrou, numa linguagem de dados imutáveis, foi resolvido com um NIF em Rust atrás de uma interface pequena, a menos de 4 µs até 1 milhão de itens. A mudança era justificada porque a estrutura é mutável, quente e ordenada."

Aprofundamentos que o entrevistador pode puxar: por que o índice da inserção é parte da interface; o que acontece se um NIF travar o agendador; como testar a estrutura nativa (inferência minha: teste de propriedades contra uma implementação de referência lenta e correta); alternativas como um processo por fatia da lista.

## Ligações com o Atlas

- [Confinamento, imutabilidade e estruturas concorrentes](../../assuntos/concorrencia-e-estado/10-confinamento-imutabilidade-e-estruturas-concorrentes.md): a estrutura fica confinada ao processo da guild, sem compartilhamento.
- [Imutabilidade e estruturas persistentes](../../assuntos/design-de-codigo/08-paradigma-funcional-e-imutabilidade/02-imutabilidade-e-estruturas-persistentes.md): o custo de copiar a lista a cada mudança e o que as estruturas persistentes compram.
- [Eficiência de processamento e memória](../../assuntos/escalabilidade-e-performance/08-eficiencia-de-processamento-e-memoria.md): custo por operação como alvo de otimização.
- [Benchmarking e medição de desempenho](../../assuntos/escalabilidade-e-performance/06-benchmarking-e-medicao-de-desempenho.md): medir melhor e pior caso em várias escalas.
- [Modelos de concorrência](../../assuntos/concorrencia-e-estado/04-modelos-de-concorrencia.md): processo por guild que serializa as mutações.
- [Índices](../../assuntos/banco-de-dados/09-indices.md): estruturas ordenadas com posição, como a ideia de skip list e de árvores com nós que se dividem.
- Perguntas relacionadas: [Leaderboard de ranking](../system-design/20-leaderboard-de-ranking.md).

## Referências

**Artigos/papers**
- Matt Nowack (Discord), *Using Rust to Scale Elixir for 11 Million Concurrent Users* — https://discord.com/blog/using-rust-to-scale-elixir-for-11-million-concurrent-users — embasa: Member List, benchmarks de cada estrutura, spike de Rust, resultado de 0,61 a 3,68 µs (fonte primária da empresa)

**Blogs**
- Rustler (rusterlium), repositório e README — https://github.com/rusterlium/rustler — embasa: o objetivo de escrever NIFs em Rust seguro, sem formas de derrubar a BEAM, e a captura de panics antes que cheguem ao C

**Sites/guias de referência**
- Erlang/OTP, documentação de `erl_nif` — https://www.erlang.org/doc/apps/erts/erl_nif.html — embasa: orientação de que um NIF deve retornar em até cerca de 1 ms, dirty schedulers e o efeito de NIFs longos sobre a VM (página lida até cerca de dois terços; a parte final não foi lida)
