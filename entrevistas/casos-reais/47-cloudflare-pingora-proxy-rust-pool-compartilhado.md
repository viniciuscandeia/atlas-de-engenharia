---
categoria: casos-reais
slug: cloudflare-pingora-proxy-rust-pool-compartilhado
titulo: "Cloudflare Pingora: substituir NGINX por proxy multithread em Rust para reaproveitar conexões"
empresa: "Cloudflare"
ano: 2022
dificuldade: staff
frequencia: media
atlas: [infraestrutura-e-runtime/21-proxies-e-proxy-reverso, infraestrutura-e-runtime/22-entrada-de-trafego-e-borda, escalabilidade-e-performance/09-desempenho-de-rede-e-comunicacao, escalabilidade-e-performance/08-eficiencia-de-processamento-e-memoria, concorrencia-e-estado/04-modelos-de-concorrencia, concorrencia-e-estado/05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads, concorrencia-e-estado/10-confinamento-imutabilidade-e-estruturas-concorrentes]
---

# Cloudflare Pingora: substituir NGINX por proxy multithread em Rust para reaproveitar conexões

## Contexto e escala

A Cloudflare mantém, entre seus clientes e os servidores de origem deles, uma camada de proxy que faz cache, roteamento e conexão com a origem. Por anos, essa camada foi construída sobre NGINX com lógica em Lua (OpenResty). No post de 2022, a empresa diz que o Pingora, o proxy que a substituiu, atende mais de 1 trilhão de requisições por dia e foi desenhado para milhões de requisições por segundo (o post não dá um número exato de req/s; o README do projeto no GitHub cita, hoje, mais de 40 milhões de requisições por segundo na Cloudflare). O post também diz que já foram servidas algumas centenas de trilhões de requisições desde o lançamento.

## O problema

Os limites do NGINX apareceram em quatro frentes, segundo a fonte:

1. **Pool de conexões por worker.** Cada worker é um processo com o seu próprio pool de conexões para as origens. Para escalar, adicionam-se workers, e a taxa de reuso piora, porque as conexões ficam espalhadas em pools isolados. Menos reuso significa mais handshakes TCP e TLS e maior tempo até o primeiro byte (TTFB).
2. **Carga desbalanceada.** Cada requisição é atendida por um único worker; tarefas pesadas de CPU ou I/O bloqueante atrasam as outras requisições do mesmo worker e deixam núcleos ociosos enquanto outros saturam.
3. **Difícil de customizar.** O post dá o exemplo de que não era possível mandar uma requisição de retry a outra origem com um conjunto diferente de cabeçalhos; manter forks perto do upstream exigia contornos constantes. A comunidade do NGINX é descrita como pouco ativa.
4. **Segurança de memória e Lua.** C não é seguro para memória por design; Lua é menos arriscado, mas menos eficiente e sem tipagem estática para a lógica de negócio.

## Por que a solução óbvia falhou

A solução óbvia era continuar com NGINX, afinar a configuração e manter forks. Os problemas 1 e 2 vêm do modelo de processos isolados, não de configuração: enquanto cada worker for um processo com memória própria, o pool de conexões é fragmentado por construção. Mais workers, mais fragmentação.

Outra saída possível era usar uma biblioteca HTTP pronta em Rust. O post conta que a equipe optou por não usar o `hyper` porque precisava aceitar tráfego fora da RFC (por exemplo, códigos de status fora de 100 a 599), vindo de clientes e servidores legados, e uma biblioteca própria dava essa flexibilidade.

## Solução recomendada

O que a Cloudflare fez: escreveu do zero um proxy em Rust, multithread em vez de multiprocesso, com um pool de conexões compartilhado entre todas as threads.

- **Threads com recursos compartilhados.** O ganho central vem de todas as threads enxergarem o mesmo pool de conexões com a origem. Em vez de N pools pequenos, um pool grande: a conexão aberta por uma thread é reutilizada por qualquer outra.
- **Work stealing.** O escalonador assíncrono (Tokio) rouba trabalho entre threads para evitar o desbalanceamento do modelo de workers. No post do Tokio sobre o seu escalonador, cada processador tem uma fila local e, ao ficar sem trabalho, rouba metade da fila de um vizinho escolhido ao acaso; sob carga, cada thread usa majoritariamente a própria fila, com pouca contenção.
- **Rust no lugar de C e Lua.** Segurança de memória sem custo de GC. O post compara: no OpenResty, ler um cabeçalho exige copiar de uma struct C para uma string Lua e depois o GC trata a string; no Pingora o acesso é direto. Na memória compartilhada, o NGINX exige um mutex a cada acesso e só aceita strings e números; no Pingora, itens compartilhados são acessados por referências em `Arc` (contagem atômica de referências).
- **Biblioteca HTTP própria** e APIs de filtros programáveis em Rust (o que resolve o problema de customização do retry com cabeçalhos diferentes).

```mermaid
flowchart LR
    subgraph antes["NGINX: processos isolados"]
        W1["Worker 1 + pool 1"] --> O1["Origem"]
        W2["Worker 2 + pool 2"] --> O1
        W3["Worker 3 + pool 3"] --> O1
    end
    subgraph depois["Pingora: threads com pool compartilhado"]
        T1["Thread 1"] --> P["Pool único de conexões"]
        T2["Thread 2"] --> P
        T3["Thread 3"] --> P
        P --> O2["Origem"]
        T1 <-. "work stealing" .-> T2
        T2 <-. "work stealing" .-> T3
    end
```

## Resultados

Todos os números abaixo são do post da Cloudflare:

- Para um grande cliente, a taxa de reuso de conexões subiu de 87,1% para 99,92%, e as novas conexões à origem caíram 160 vezes.
- No geral, o Pingora faz cerca de um terço das novas conexões por segundo em comparação com o serviço antigo, o que o post traduz como 434 anos de tempo de handshake economizados por dia.
- TTFB: redução de 5 ms na mediana e de 80 ms no percentil 95. O post faz questão de dizer que isso não vem de código mais rápido (o serviço antigo já respondia em faixa sub-milissegundo), e sim de evitar handshakes ao compartilhar conexões.
- Com a mesma carga, cerca de 70% menos CPU e 67% menos memória.
- Segundo o post, o Pingora não travou por causa do código do serviço em nenhum dos trilhões de requisições; as falhas observadas tiveram causa externa (um bug de kernel, problemas de hardware).

Número de outra fonte, só como contexto sobre o escalonador: no post do Tokio, o `hyper` de exemplo (hello world, `wrk`) passou de 113.923 para 152.258 req/s, cerca de 34% a mais, e o próprio autor avisa que os resultados em cenários reais eram preliminares. Não é um número da Cloudflare.

## Lição reaproveitável

**Quando a fragmentação de um recurso caro de criar (conexão, cache, sessão) é consequência do modelo de concorrência, compartilhe o recurso entre quem o usa.** Reuso de conexão é um ganho de latência enorme, porque o handshake TCP e TLS custa muito mais que o processamento. O post mostra isso: o TTFB caiu sem o código ficar mais rápido.

Padrões extraídos:

1. Procure onde o escalonamento horizontal dentro de uma máquina piora um recurso compartilhável (mais workers, menos reuso).
2. Pools globais exigem estruturas concorrentes e segurança de memória (`Arc`, filas por thread), e o preço é o cuidado com contenção. Work stealing mantém todos os núcleos ocupados sem fila global única.
3. O ganho de CPU e memória do post vem de eliminar cópias e a camada de GC do Lua; o de latência vem do pool.

**Quando aplicar:** proxy ou gateway com muitas origens, conexões caras (TLS, longa distância) e cauda de latência sensível. **Quando não aplicar:** a maioria dos sistemas não precisa reescrever o proxy. Para a maior parte das empresas, ajustar `keepalive` do upstream no NGINX ou do Envoy, ou usar um proxy existente, resolve; reescrever em Rust é decisão de quem opera em escala muito maior e tem equipe para manter. Inferência minha: o ganho de reuso depende do tráfego ser concentrado em poucas origens; com milhões de origens pouco usadas, o pool compartilhado ajuda menos.

## Como usar numa entrevista

Cite em: "projete um CDN / proxy reverso / API gateway", "como reduzir latência de chamadas entre serviços", "por que o p95 é alto mesmo com código rápido", "pool de conexões: por quê e como dimensionar", "processos versus threads", "quando reescrever um sistema".

Frase pronta: "Antes de otimizar o código, eu olharia o reuso de conexão. A Cloudflare tinha um pool por worker no NGINX; ao trocar por threads com pool compartilhado no Pingora, o reuso para um grande cliente foi de 87,1% para 99,92% e o TTFB caiu 5 ms na mediana e 80 ms no p95, sem o código ficar mais rápido: o ganho veio de evitar handshakes."

Aprofundamentos que o entrevistador pode puxar: o que acontece com o pool se uma conexão fica ociosa e a origem a fecha; limite de conexões por origem; o custo de mutex no pool compartilhado e como evitá-lo; por que não DPDK ou outra abordagem mais baixa.

## Ligações com o Atlas

- [Proxies e proxy reverso](../../assuntos/infraestrutura-e-runtime/21-proxies-e-proxy-reverso.md): o papel do proxy entre cliente e origem, incluindo pool de conexões.
- [Entrada de tráfego e borda](../../assuntos/infraestrutura-e-runtime/22-entrada-de-trafego-e-borda.md): onde esse tipo de proxy fica na arquitetura.
- [Desempenho de rede e comunicação](../../assuntos/escalabilidade-e-performance/09-desempenho-de-rede-e-comunicacao.md): custo de handshake e reuso de conexão.
- [Eficiência de processamento e memória](../../assuntos/escalabilidade-e-performance/08-eficiencia-de-processamento-e-memoria.md): onde a economia de CPU e memória se origina.
- [Modelos de concorrência](../../assuntos/concorrencia-e-estado/04-modelos-de-concorrencia.md): processos isolados contra threads com estado compartilhado.
- [E/S bloqueante e não bloqueante e pools de threads](../../assuntos/concorrencia-e-estado/05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads.md): efeito de tarefas bloqueantes num worker e escalonamento assíncrono.
- [Confinamento, imutabilidade e estruturas concorrentes](../../assuntos/concorrencia-e-estado/10-confinamento-imutabilidade-e-estruturas-concorrentes.md): referências atômicas e acesso compartilhado seguro.
- Perguntas relacionadas: [API gateway](../system-design/23-api-gateway.md), [CDN](../system-design/24-cdn.md), [Balanceador L4 vs L7](../conceituais/10-balanceador-l4-vs-l7.md).

## Referências

**Blogs**
- Carl Lerche, *Making the Tokio scheduler 10x faster* — https://tokio.rs/blog/2019-10-scheduler — embasa: funcionamento do escalonador work-stealing (fila local por processador, roubo de metade da fila, baixa contenção) e os números do `hyper` citados como contexto
- Cloudflare, *How we built Pingora, the proxy that connects Cloudflare to the Internet* — https://blog.cloudflare.com/how-we-built-pingora-the-proxy-that-connects-cloudflare-to-the-internet/ — embasa: limites do NGINX, pool compartilhado entre threads, 87,1% para 99,92%, 160x menos conexões, TTFB, 70% menos CPU e 67% menos memória (fonte primária da empresa)

**Sites/guias de referência**
- Cloudflare, README do repositório Pingora — https://github.com/cloudflare/pingora — embasa: proxy em Rust com foco em segurança, desempenho e customização, e o número atual de mais de 40 milhões de requisições por segundo (código aberto sob Apache 2.0)
