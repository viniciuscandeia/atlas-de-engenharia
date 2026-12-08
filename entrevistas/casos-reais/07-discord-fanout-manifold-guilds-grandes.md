---
categoria: casos-reais
slug: discord-fanout-manifold-guilds-grandes
titulo: "Discord: fanout eficiente em guilds grandes com Manifold e FastGlobal"
empresa: "Discord"
ano: 2017
dificuldade: senior
frequencia: alta
atlas: [concorrencia-e-estado/04-modelos-de-concorrencia, concorrencia-e-estado/10-confinamento-imutabilidade-e-estruturas-concorrentes, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, escalabilidade-e-performance/09-desempenho-de-rede-e-comunicacao, resiliencia-e-tolerancia-a-falhas/12-load-shedding, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo]
---

# Discord: fanout eficiente em guilds grandes com Manifold e FastGlobal

## Contexto e escala

O Discord, plataforma de chat de voz e texto organizada em comunidades chamadas guilds (servidores), publicou em julho de 2017 (Stanislav Vishnevskiy) como escalou o backend em Elixir (linguagem sobre a máquina virtual do Erlang, a BEAM) até "quase cinco milhões de usuários concorrentes" e "milhões de eventos por segundo", cerca de dois anos depois de adotar Elixir.

Arquitetura relevante: cada guild é um processo Elixir (processo leve da BEAM, com caixa de entrada própria) que concentra os eventos da comunidade; cada cliente conectado tem um processo de session que fala com o cliente por websocket e se inscreve nos guilds do usuário (em média, 5 por usuário). Um nó da VM que hospeda sessions chega a **500 mil sessions vivas**. Guilds foram desenhadas para grupos de 25 ou menos, mas comunidades como a do /r/Overwatch chegaram a **30 mil usuários concorrentes**.

## O problema

Publicar um evento num guild grande (mensagem, presença) significa enviar uma mensagem para cada session do guild, em vários nós. O post mede dois gargalos:

1. **Custo do envio.** Um `send/2` de mensagem entre processos custa de 30 µs a 70 µs de tempo de relógio (a BEAM pode descalonar o processo no meio do envio). Num guild de 30 mil sessions, um único processo de guild fazia esse laço sozinho: nos picos, **publicar um evento levava de 900 ms a 2,1 s**. Processos Erlang são na prática monothread, então não há paralelismo dentro do guild.
2. **Descoberta de qual nó cuida de qual guild.** As sessions precisam achar o processo do guild num anel (hash consistente) que mapeia guild para nó. Um lookup por request/resposta a outro processo custa cerca de 12 µs, e ao reiniciar um servidor de sessions o anel era consultado em massa.
3. **Concorrência sem limite.** Cerca de 5 milhões de processos de session competiam por dez processos de registro de guilds (um por nó de guild); requisições que estouravam o timeout continuavam na fila e eram refeitas, gerando sobrecarga e quedas por falta de memória.

## Por que a solução óbvia falhou

**Solução óbvia: `for pid <- sessions, do: send(pid, evento)` no processo do guild.** É a forma natural do modelo de atores: o guild sabe quem são as sessions e manda a cada uma. O custo é linear no número de sessions e, como cada `send/2` leva dezenas de microssegundos e roda num único processo, o guild vira o gargalo: 900 ms a 2,1 s por evento. Além disso, o README do Manifold nota que enviar a muitos PIDs remotos copia a mensagem pela rede uma vez por PID, o que também satura a rede entre nós.

**Solução óbvia para o anel: guardar o anel num processo ou numa tabela ETS (tabela em memória compartilhada da BEAM).** Um processo único vira ponto de serialização; ETS copia os dados do anel para o chamador a cada leitura e custa cerca de 7 µs por lookup, que, multiplicado pelo número de lookups numa reinicialização, deixa de ser desprezível (conta abaixo).

**Solução óbvia contra sobrecarga: confiar em timeouts e retry.** O post descarta o circuit breaker e escolhe falhar cedo sem esperar na fila.

## Solução recomendada

Três peças que o Discord construiu e publicou:

**1. Manifold: um envio por nó remoto.** Biblioteca que agrupa os PIDs destinatários pelo nó onde vivem. O processo que publica chama `send/2` **no máximo uma vez por nó remoto**, não uma vez por PID. No nó de destino, um `Manifold.Partitioner` recebe a mensagem, calcula `:erlang.phash2/2` dos PIDs, agrupa por número de núcleos e entrega a processos filhos (workers), que fazem o envio local às sessions. O trabalho passa a ser paralelo entre núcleos e entre nós, e a mensagem cruza a rede uma vez por nó. O post diz que também caiu o tráfego entre nós, mas mostra só um gráfico, sem valor numérico. É apresentado como substituto quase direto do `send/2`.

```mermaid
flowchart LR
    G["Processo do guild"] -->|"1 send por nó remoto"| P1["Partitioner no nó A"]
    G -->|"1 send por nó remoto"| P2["Partitioner no nó B"]
    P1 --> W1["Worker 1"]
    P1 --> W2["Worker 2"]
    P2 --> W3["Worker 3"]
    W1 --> S1["Sessions"]
    W2 --> S2["Sessions"]
    W3 --> S3["Sessions"]
```

**2. FastGlobal: o anel como código compilado.** Para o anel (dado grande, lido por milhares de processos, quase imutável), o Discord portou a técnica do mochiglobal (biblioteca Erlang) para Elixir: o dado é embutido num módulo compilado em tempo de execução, e a leitura é uma chamada de função sem cópia. Números do post: request/resposta a outro processo ≈ 12 µs; ETS ≈ 7 µs; mochiglobal ≈ **0,3 µs**. O README do FastGlobal mostra `get` a 0,33 µs contra 7,64 µs de ETS. O custo é na escrita: criar o módulo pode levar até cerca de 1 s, aceitável porque o anel muda raramente; o README adverte que o tempo de compilação cresce com o tamanho do dado e com o número de processos (o purge contata cada processo).

Conta que fecha os números do post (inferência minha): 30 s de lookups a 12 µs dão cerca de 2,5 milhões de lookups; a 7 µs cada (ETS) são 17,5 s; a 0,3 µs cada, 750 ms. Isso reconcilia os 30 s, os 17,5 s e os 750 ms que o post cita.

**3. Semaphore: falhar cedo.** Um contador atômico em ETS (`:ets.update_counter/4` com `write_concurrency`) controla quantas requisições estão pendentes para o registro de guilds e rejeita novas quando o limite é atingido, em vez de enfileirar. O post não dá números de desempenho para essa peça.

## Resultados

O post mostra o resultado de cada peça, mas em poucos números absolutos:

- Lookup do anel: de ≈ 17,5 s (ETS, na conta acima) para 750 ms no total, ou seja, de 7 µs para 0,3 µs por lookup (números do post).
- Manifold: reduz o custo de CPU do guild e o tráfego de rede entre nós, mas o post só traz gráficos, sem valor; **não há número publicado de quanto os 900 ms a 2,1 s caíram**.
- Semaphore: evita as quedas por memória na fila de requisições; sem métrica numérica.
- Resultado agregado: o sistema chegou a quase 5 milhões de usuários concorrentes e milhões de eventos por segundo.

## Lição reaproveitável

Padrões:

1. **Agrupe o fanout por destino físico.** Quando um produtor envia a milhares de consumidores, agrupe por nó/região/broker e envie uma vez por grupo; um intermediário local faz a distribuição final. Isso troca N envios caros por M envios (M = número de nós) mais trabalho local paralelo.
2. **Dado grande, lido muito e quase imutável, vá para perto do código.** Cópia por leitura, serialização por processo único e contenção em tabela compartilhada somem quando o dado vira estrutura somente-leitura compartilhada. O custo recai na atualização rara.
3. **Limite concorrência na entrada e falhe cedo.** Fila sem limite sob timeout vira amplificador de carga (a requisição expirada continua na fila e é refeita).

**Quando aplicar:** um produtor para muitos consumidores em máquinas diferentes; custo por mensagem dominado por trabalho fixo (syscall, serialização, cópia de rede); dado de configuração/roteamento lido a cada requisição.

**Quando não aplicar:** poucos destinatários (o agrupamento só adiciona um salto); dado que muda com frequência (a escrita de FastGlobal é cara); ordem global entre destinatários é obrigatória (o README do Manifold alerta que misturar envios offload e normais quebra a linearizabilidade).

## Como usar numa entrevista

Cite em: "projete chat em tempo real", "como entregar uma mensagem a 30 mil conectados de um canal", "pub/sub com muitos assinantes", "hot partition/hot key", "sobrecarga e load shedding".

Frase pronta: "Um laço de send por assinante no processo do canal é linear e monothread: o Discord media de 900 ms a 2,1 s por evento num guild de 30 mil. Agrupar os destinatários por nó e mandar uma mensagem por nó, com um partitioner local por nó para a entrega final, paraleliza o trabalho e corta a rede. E, para proteger o registro, limitam a concorrência com um contador atômico e falham cedo, em vez de enfileirar."

Aprofundamentos que o entrevistador pode puxar: como manter a ordem de eventos por guild; o que acontece quando um nó cai no meio do envio; por que não usar um broker externo (inferência minha: a BEAM já traz envio entre nós, mas um broker adicionaria um salto e perderia a localidade).

## Ligações com o Atlas

- [Modelos de concorrência](../../assuntos/concorrencia-e-estado/04-modelos-de-concorrencia.md): atores e processos com caixa de entrada, o modelo da BEAM.
- [Confinamento, imutabilidade e estruturas concorrentes](../../assuntos/concorrencia-e-estado/10-confinamento-imutabilidade-e-estruturas-concorrentes.md): tabela compartilhada versus dado confinado ao processo, e o contador atômico.
- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): o anel que mapeia guild a nó.
- [Desempenho de rede e comunicação](../../assuntos/escalabilidade-e-performance/09-desempenho-de-rede-e-comunicacao.md): agrupar mensagens para reduzir cópias na rede.
- [Load shedding](../../assuntos/resiliencia-e-tolerancia-a-falhas/12-load-shedding.md): rejeitar cedo em vez de enfileirar além da capacidade.
- [Back-pressure e controle de fluxo](../../assuntos/mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo.md): limitar o trabalho pendente quando o consumidor não acompanha.
- Perguntas relacionadas: [Chat em tempo real](../system-design/04-chat-em-tempo-real.md), [Consistent hashing](../conceituais/18-consistent-hashing.md).

## Referências

**Artigos/papers**
- Stanislav Vishnevskiy (Discord), *How Discord Scaled Elixir to 5,000,000 Concurrent Users* — https://discord.com/blog/how-discord-scaled-elixir-to-5-000-000-concurrent-users — embasa: escala, 900 ms a 2,1 s por evento, Manifold, lookups de 12 µs/7 µs/0,3 µs, Semaphore (fonte primária da empresa)

**Blogs**
- Discord, repositório *manifold* (README) — https://github.com/discord/manifold — embasa: agrupamento por nó, no máximo um `send/2` por nó remoto, partitioner com `phash2`, opções `pack_mode` e `send_mode`, aviso sobre linearizabilidade

**Sites/guias de referência**
- Discord, repositório *fastglobal* (README) — https://github.com/discord/fastglobal — embasa: motivação (dado grande e pouco alterado), benchmark de 0,33 µs contra 7,64 µs de ETS, custo de `put` e do purge
