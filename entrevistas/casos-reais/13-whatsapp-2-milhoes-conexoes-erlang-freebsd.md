---
categoria: casos-reais
slug: whatsapp-2-milhoes-conexoes-erlang-freebsd
titulo: "WhatsApp: mais de 2 milhões de conexões TCP em um único servidor (Erlang/FreeBSD)"
empresa: "WhatsApp"
ano: 2012
dificuldade: pleno
frequencia: media
atlas: [infraestrutura-e-runtime/18-fundamentos-de-rede-para-aplicacoes, escalabilidade-e-performance/11-escala-vertical-e-horizontal, escalabilidade-e-performance/08-eficiencia-de-processamento-e-memoria, concorrencia-e-estado/04-modelos-de-concorrencia, escalabilidade-e-performance/24-capacity-planning, apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente]
---

# WhatsApp: mais de 2 milhões de conexões TCP em um único servidor (Erlang/FreeBSD)

## Contexto e escala

O WhatsApp é um mensageiro cujo servidor, na época, era feito em Erlang sobre FreeBSD. O post do blog da empresa, "1 million is so 2011", é de 6 de janeiro de 2012 (a página exibe a data; o ano do caso é o da publicação). Ele segue um post anterior que mostrava uma máquina com 1 milhão de conexões TCP e anuncia que agora a empresa consegue ir a mais de 2 milhões.

Cada usuário do app mantém uma conexão TCP longa com o servidor para receber mensagens na hora. Logo, o número de conexões por máquina define quantas máquinas a empresa precisa comprar e operar. Esse é o contexto: o texto do post não traz o número de usuários nem o tráfego de mensagens da época.

## O problema

Mostrar que um único servidor aguenta mais de 2 milhões de conexões TCP simultâneas, abertas e ativas, sem esgotar CPU nem memória. O desafio é de configuração e limites: cada conexão ocupa um socket, um descritor de arquivo, uma entrada em tabelas de TCP e memória do runtime.

O post não conta a investigação. Ele mostra o estado final da máquina e a configuração usada, sem descrever problemas encontrados nem correções aplicadas.

## Por que a solução óbvia falhou

A solução óbvia é a de sempre: com as configurações padrão do sistema operacional e uma arquitetura de uma thread (ou processo) por conexão, o servidor bate em limites muito antes de 2 milhões. O ensaio clássico "C10K", de Dan Kegel, resume o ponto: no fim dos anos 1990 o hardware já não era o limite, e sim a configuração do SO e o desenho do software. Ele cita que uma thread por cliente consome memória de pilha e que vários sistemas sofriam além de algumas centenas de threads, e que limites como `FD_SETSIZE` em `select()` e a lentidão de `poll()` com milhares de descritores pedem E/S não bloqueante com `kqueue()` ou `epoll`. No FreeBSD, o limite de descritores (`kern.maxfiles`) precisa ser definido em `/boot/loader.conf`, porque o valor é fixado cedo no boot.

O que o post do WhatsApp não diz é qual padrão específico falhou para eles. O que o post mostra é que **a configuração padrão não bastava**: houve ajuste explícito de limites do kernel, listado abaixo.

## Solução recomendada

O que o post documenta (a "solução" é a combinação de runtime e ajuste de SO, não um algoritmo novo):

**Máquina.** FreeBSD 8.2-STABLE amd64, CPU Intel Xeon X5675 a 3,07 GHz com 24 CPUs lógicas (`hw.ncpu: 24`), cerca de 96 GiB de RAM (`hw.physmem` = 103.062.118.400 bytes; a conversão para GiB é cálculo meu).

**Runtime.** Erlang R14B03 (erts 5.8.4), 64 bits, com `smp:24:24` (24 schedulers) e `rq:24` (24 filas de execução), `async-threads:0` e `kernel-poll:false`. **Inferência**: um servidor Erlang usa processos leves do runtime (um por conexão, por exemplo) em vez de threads do SO, e a conclusão de que isso é o que torna 2 milhões de conexões viáveis não vem do post, mas da literatura do modelo de atores; o post só mostra os parâmetros.

**Limites e tabelas do kernel** (`/boot/loader.conf.local`), todos do post:

- `kern.ipc.maxsockets=2400000` (teto de sockets acima dos 2.277.845 em uso)
- `kern.maxfiles=3000000` e `kern.maxfilesperproc=2700000` (descritores de arquivo)
- `kern.maxproc=16384`
- `net.inet.tcp.tcbhashsize=524288` (tabela hash de blocos de controle TCP)
- `net.inet.tcp.hostcache.hashsize=4096`, `hostcache.cachelimit=131072`, `hostcache.bucketlimit=120`
- `kern.timecounter.smp_tsc=1` e parâmetros do `hwpmc` (contadores de hardware, que sugerem que a máquina era perfilada; o post não confirma esse uso).

```mermaid
flowchart TB
    subgraph Cliente
        A[Milhões de apps<br/>cada um com 1 conexão TCP longa]
    end
    subgraph "Um servidor (FreeBSD 8.2, 24 CPUs, ~96 GiB)"
        K[Kernel<br/>maxsockets 2,4M, maxfiles 3M<br/>tcbhashsize 524288]
        E[Erlang R14B03<br/>24 schedulers SMP]
        K --> E
    end
    A --> K
    E --> M[Métricas do post<br/>2.277.845 sockets abertos<br/>41,9% de CPU ociosa]
```

## Resultados

Medidos no post, numa só máquina:

- `kern.ipc.numopensockets: 2277845`: **2.277.845 sockets abertos**.
- CPU: 37,9% usuário, 13,6% sistema, 6,6% interrupção e **41,9% ociosa**.
- Memória: 35 GB ativos, 14 GB inativos, 18 GB wired, 27 GB livres.
- O post diz que a máquina tinha "bastante CPU e memória de sobra" e que o sistema poderia operar assim de forma sustentável. Não traz teste de duração, taxa de mensagens nem latência.

Conta própria (**inferência**): memória ativa mais wired, 53 GB, dividida por 2,28 milhões de sockets dá da ordem de 20 a 25 KB por conexão, mas inclui tudo que roda na máquina (SO, cache de disco, aplicação), então é teto, não custo medido por conexão.

Contexto de fonte secundária (High Scalability, resumindo palestras de Rick Reed de 2012 e 2014; não é o post do blog): o artigo diz que a contenção de locks no emulador BEAM foi o principal gargalo, tratada com particionamento de carga, menos locks compartilhados e alocação de memória por scheduler; que o WhatsApp chegou a cerca de 2,8 milhões de conexões por servidor e que uma tentativa de 3 milhões falhou por crescimento das filas de mensagens. São afirmações do resumo de terceiros, não do post de 2012.

## Lição reaproveitável

Padrão: **um servidor bem ajustado pode aguentar muito mais conexões do que o padrão sugere; antes de escalar horizontalmente, ache os limites (descritores, tabelas, runtime) e meça.**

1. Conexão ociosa é barata quando o runtime a modela como unidade leve (processo Erlang, goroutine, corrotina, E/S assíncrona) e o SO está dimensionado para ela.
2. Os limites padrão do SO são o primeiro teto: sockets, descritores, tabelas hash de TCP.
3. Menos máquinas significa menos custo e menos partes que falham, porém o domínio de falha aumenta: uma máquina com 2 milhões de conexões, ao cair, derruba 2 milhões de reconexões de uma vez. **Inferência** minha; o post não discute falha.

**Quando aplicar:** conexões longas, majoritariamente ociosas (mensageria, notificações, presença), com stack de E/S assíncrona.

**Quando não aplicar:** conexões com trabalho pesado por requisição (aí CPU é o limite, não o socket), ou quando o raio de impacto de uma máquina com milhões de conexões é inaceitável. Os números do post são de 2012, em hardware específico; use-os como ordem de grandeza, não como meta.

## Como usar numa entrevista

Cite em: "quantas conexões um servidor aguenta?", "projete um chat/mensageiro (estimativa de quantos servidores de conexão)", "escala vertical versus horizontal", "o que limita conexões simultâneas num servidor?".

Frase pronta: "Para dimensionar o gateway de conexões, eu não parto de 10 mil por máquina: o WhatsApp mostrou 2.277.845 sockets abertos num servidor Erlang/FreeBSD de 24 CPUs e cerca de 96 GiB, com 42% de CPU ociosa, depois de elevar os limites de sockets, descritores e tabelas de TCP. Eu estimaria algumas centenas de milhares de conexões por máquina, medindo, e deixaria margem para a reconexão em massa se uma máquina cair."

Aprofundamentos prováveis: o que limita conexões além de memória (descritores, tabelas, filas); por que conexões ociosas são baratas; o que acontece quando um desses servidores reinicia.

## Ligações com o Atlas

- [Fundamentos de rede para aplicações](../../assuntos/infraestrutura-e-runtime/18-fundamentos-de-rede-para-aplicacoes.md): TCP, sockets e limites do SO.
- [Escala vertical e horizontal](../../assuntos/escalabilidade-e-performance/11-escala-vertical-e-horizontal.md): o argumento de espremer uma máquina antes de multiplicá-las.
- [Eficiência de processamento e memória](../../assuntos/escalabilidade-e-performance/08-eficiencia-de-processamento-e-memoria.md): custo por conexão e uso de CPU.
- [Modelos de concorrência](../../assuntos/concorrencia-e-estado/04-modelos-de-concorrencia.md): atores e processos leves versus thread por conexão.
- [Capacity planning](../../assuntos/escalabilidade-e-performance/24-capacity-planning.md): como virar esse número em quantidade de servidores.
- [Comunicação em tempo real com o cliente](../../assuntos/apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente.md): conexões longas e a escala delas.
- Perguntas relacionadas: [Chat em tempo real](../system-design/04-chat-em-tempo-real.md).

## Referências

**Artigos/papers**
- Dan Kegel, *The C10K problem* — http://www.kegel.com/c10k.html — embasa: por que o limite está no SO e no desenho do software, estratégias de E/S (`select`, `poll`, `kqueue`, `epoll`), custo de uma thread por cliente e a necessidade de elevar `kern.maxfiles` em `/boot/loader.conf` no FreeBSD

**Blogs**
- WhatsApp, *1 million is so 2011*, 6 de janeiro de 2012 — https://blog.whatsapp.com/1-million-is-so-2011 — embasa: 2.277.845 sockets, uso de CPU e memória, hardware, versão do Erlang e todos os parâmetros do kernel (fonte primária da empresa)
- High Scalability, *The WhatsApp Architecture Facebook Bought For $19 Billion* — https://highscalability.com/the-whatsapp-architecture-facebook-bought-for-19-billion/ — embasa: o contexto secundário (Erlang/FreeBSD, gargalo de locks no BEAM, 2,8 milhões de conexões por servidor, tentativa de 3 milhões que falhou), apresentado como resumo de palestras de terceiros
