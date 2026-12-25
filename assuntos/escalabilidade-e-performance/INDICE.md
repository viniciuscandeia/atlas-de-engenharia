---
assunto: escalabilidade-e-performance
resumo: Medir, modelar, localizar gargalos e escalar sistemas (cache, balanceamento, estado, capacidade, regressões, estruturas de dados probabilísticas) com regras verificáveis e agnósticas de tecnologia.
quando_ler: Ao definir meta de latência ou vazão, diagnosticar lentidão, dimensionar capacidade, decidir escala vertical ou horizontal, introduzir cache, CDN ou autoscaling, contar únicos, frequências ou quantis em volume que não cabe em memória exata, ou revisar projeto que precisa crescer em carga ou dados.
---

# Escalabilidade e performance: índice para agentes

Leia primeiro as regras-núcleo. Abra o tópico indicado só quando a tarefa tocar o tema. Cada tópico traz regras numeradas, tabela de decisões, checklist e antipadrões.

## Regras-núcleo

1. DEVE classificar a lentidão antes de agir: lento com um usuário é desempenho; rápido com um e lento sob carga é escalabilidade. Declarar escalabilidade como tripla (parâmetro de carga, faixa de crescimento, objetivo de latência ou custo). Porque a solução muda por completo. [01](./01-fundamentos-de-desempenho-e-escalabilidade.md)
2. DEVE medir antes de otimizar e medir de novo depois, com o perfil do tipo certo para o sintoma. Porque o gargalo se desloca e intuição erra. [04](./04-metodologias-de-analise-de-desempenho.md), [05](./05-profiling/INDICE.md)
3. DEVE descrever latência por distribuição e vários percentis, nunca só pela média; agregar somando histogramas, nunca fazendo média de percentis. Porque a cauda domina a experiência. [02](./02-latencia-percentis-e-cauda.md)
4. DEVE calcular a exposição do fan-out: P(lenta) = 1-(1-p)^N. Com p=1% e N=100, 63% das requisições compostas são lentas. Reduzir N e variabilidade antes de tolerar a cauda. [02](./02-latencia-percentis-e-cauda.md), [09](./09-desempenho-de-rede-e-comunicacao.md)
5. DEVE manter utilização abaixo do joelho da curva (espera cresce como ρ/(1-ρ)) calcular o alvo com um domínio de falha a menos e monitorar saturação, não só utilização média. Porque perto de 100% a latência explode, e o alvo que só serve ao pool íntegro vira fila sem limite na primeira perda. [03](./03-leis-de-escalabilidade-e-teoria-de-filas.md)
6. DEVE derivar o orçamento de latência da experiência exigida, repartir por fatias medidas, propagar o prazo restante e usar percentis (que não somam). [07](./07-orcamento-de-latencia.md)
7. DEVE testar em regime aberto quando a produção é aberta e relatar benchmark com intervalo de confiança, repetições e configuração. Gerador fechado subestima a cauda. [06](./06-benchmarking-e-medicao-de-desempenho.md)
8. DEVE contar idas e voltas sequenciais do caminho crítico e eliminar N+1; DEVERIA reduzir trabalho no caminho da requisição (antes, depois, uma vez, nunca). [09](./09-desempenho-de-rede-e-comunicacao.md), [10](./10-reducao-de-trabalho-no-caminho-da-requisicao.md)
9. DEVE esgotar a eficiência de uma unidade e tornar a computação sem estado local antes de multiplicá-la; escolher o eixo de escala pelo gargalo. [11](./11-escala-vertical-e-horizontal.md), [12](./12-servicos-stateless-e-externalizacao-de-estado.md)
10. DEVE tratar cache como cópia descartável da origem: nenhuma entrada só no cache, TTL em toda entrada, preenchimento condicional (ficha ou versão verificada pelo próprio cache), idade máxima declarada para servir vencido, chave com tudo que muda a resposta, autorização antes de devolver dado em cache. Porque preenchimento lento repõe o valor antigo depois da invalidação, e invalidação perdida só tem o TTL como limite. [15](./15-fundamentos-e-camadas-de-cache.md), [16](./16-padroes-de-leitura-e-escrita-em-cache.md), [17](./17-invalidacao-e-consistencia-de-cache.md)
11. DEVE dimensionar a origem para o pior caso sem cache (cache vazio, nó perdido, purga ampla) e proteger contra stampede (coalescência, lease, expiração antecipada, jitter de TTL). Porque cache vira dependência crítica. [18](./18-stampede-e-modos-de-falha-de-cache.md), [20](./20-cache-distribuido.md)
12. DEVERIA balancear por requisição com escolha entre duas aleatórias, contar erro como carga, ejetar por prazo a instância com falha e readmiti-la aos poucos, e distribuir chaves por hash consistente ou partições fixas; EVITAR hash por módulo com n variável. [13](./13-balanceamento-de-carga.md), [14](./14-hash-consistente-e-distribuicao-de-chaves.md)
13. DEVE limitar a frota elástica pelo que as dependências suportam, calcular o tamanho só com as instâncias prontas, subir rápido e descer devagar, e medir o tempo de reação ponta a ponta contra a pior rampa. [23](./23-elasticidade-e-autoscaling.md)
14. DEVE converter meta de negócio em carga de pico por componente, medir a capacidade da unidade empiricamente, calcular folga pela perda do maior domínio de falha e inventariar cotas externas. [24](./24-capacity-planning.md)
15. DEVE impor orçamentos de desempenho com gate no pipeline (métricas determinísticas com limite fixo, tempo com estatística) e testar com 2x a 10x o volume de dados. [25](./25-prevencao-de-regressoes-de-desempenho.md)
16. EVITAR operação com custo superlinear sem teto, recurso compartilhado único, resultado sem limite e escala horizontal sem demanda medida. Porque são os limites ocultos que quebram em produção. [26](./26-antipadroes-e-limites-de-escalabilidade.md)
17. DEVE definir o erro aceitável, e de que lado ele cai, antes de trocar uma estrutura exata por uma probabilística; usar estrutura exata para cobrança, autorização e obrigação legal. Fundir sketches só com configuração, semente de hash e versão idênticas, e nunca somar únicos nem tirar média de percentis. Porque a aproximação certa economiza ordens de grandeza de memória, mas a errada corrompe o resultado sem avisar. [27](./27-estruturas-de-dados-probabilisticas.md)

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|---|---|---|---|
| 01 | [Fundamentos de desempenho e escalabilidade](./01-fundamentos-de-desempenho-e-escalabilidade.md) | Vocabulário, tempo de resposta, vazão, utilização, saturação, caracterização de carga, ordens de grandeza | Início de qualquer decisão sobre "rápido" ou "escala" |
| 02 | [Latência, percentis e cauda](./02-latencia-percentis-e-cauda.md) | Distribuições, fan-out, omissão coordenada, histogramas, técnicas tolerantes a cauda | Definir meta de latência, medir ou reduzir cauda |
| 03 | [Leis de escalabilidade e teoria de filas](./03-leis-de-escalabilidade-e-teoria-de-filas.md) | Amdahl, Gustafson, lei universal, Little, M/M/1, M/M/c, variabilidade | Prever limite de escala, dimensionar pool, escolher utilização-alvo |
| 04 | [Metodologias de análise](./04-metodologias-de-analise-de-desempenho.md) | USE, RED, divisão de tempo, drill-down, ciclo de restrições, antimétodos | Investigar lentidão sem hipótese clara |
| 05 | [Profiling](./05-profiling/INDICE.md) | Perfis de CPU, fora da CPU, contenção, memória, contínuo, flame graphs (6 subtópicos) | Descobrir onde tempo e recursos são gastos |
| 06 | [Benchmarking e medição](./06-benchmarking-e-medicao-de-desempenho.md) | Estatística, aquecimento, microbenchmark, regime aberto, relato reproduzível | Criar ou ler benchmark, comparar alternativas |
| 07 | [Orçamento de latência](./07-orcamento-de-latencia.md) | Meta por percepção, composição série/paralelo, propagação de prazo, contratos de fatia | Repartir latência entre componentes ou times |
| 08 | [Eficiência de processamento e memória](./08-eficiencia-de-processamento-e-memoria.md) | Algoritmo, localidade, alocação e coleta, serialização, fluxo, limites do ambiente | CPU ou memória por instância é o gargalo |
| 09 | [Desempenho de rede e comunicação](./09-desempenho-de-rede-e-comunicacao.md) | RTT, conexões, multiplexação, N+1, lote, compressão, formato, proximidade | Chamadas entre componentes dominam a latência |
| 10 | [Redução de trabalho no caminho da requisição](./10-reducao-de-trabalho-no-caminho-da-requisicao.md) | Pré-computação, adiar, paginar, aproximar, coalescer, teto de trabalho | Requisição faz mais trabalho que o necessário |
| 11 | [Escala vertical e horizontal](./11-escala-vertical-e-horizontal.md) | Speedup, cubo de escala, célula, COST, ordem de adoção | Escolher como crescer |
| 12 | [Serviços stateless e externalização de estado](./12-servicos-stateless-e-externalizacao-de-estado.md) | Sessão, afinidade, tokens, uploads, agendamentos, conexões persistentes | Tornar instâncias intercambiáveis |
| 13 | [Balanceamento de carga](./13-balanceamento-de-carga.md) | L4/L7, algoritmos, saúde, ejeção, subconjuntos, localidade | Distribuir tráfego entre instâncias |
| 14 | [Hash consistente e distribuição de chaves](./14-hash-consistente-e-distribuicao-de-chaves.md) | Anel, rendezvous, salto, carga limitada, chaves quentes | Particionar chaves entre nós que mudam |
| 15 | [Fundamentos e camadas de cache](./15-fundamentos-e-camadas-de-cache.md) | Quando cachear, taxa de acerto, chaves, camadas, dependência crítica | Decidir se e onde cachear |
| 16 | [Padrões de leitura e escrita em cache](./16-padroes-de-leitura-e-escrita-em-cache.md) | Cache-aside, read/write-through, write-behind, refresh-ahead, dois níveis | Escolher padrão de acesso ao cache |
| 17 | [Invalidação e consistência de cache](./17-invalidacao-e-consistencia-de-cache.md) | Ordem escrita/invalidação, corrida de preenchimento, versão, TTL, negativo | Dado obsoleto, invalidação, multirregião |
| 18 | [Stampede e modos de falha de cache](./18-stampede-e-modos-de-falha-de-cache.md) | Avalanche, penetração, chave quente, partida a frio, expiração antecipada | Origem cai quando o cache falha ou expira |
| 19 | [Políticas de evicção e dimensionamento de cache](./19-politicas-de-evicao-e-dimensionamento-de-cache.md) | LRU a W-TinyLFU, curva de acerto, limite por custo, memória real | Dimensionar cache ou trocar política |
| 20 | [Cache distribuído](./20-cache-distribuido.md) | Topologia, partição, replicação, pools, lotes, falha, multirregião | Operar cache compartilhado entre instâncias |
| 21 | [Cache HTTP](./21-cache-http.md) | Cache-Control, validação, Vary, heurística, versionamento, vazamento | Cabeçalhos de cache em APIs e conteúdo web |
| 22 | [CDN](./22-cdn.md) | Chave na borda, escudo, purga, dinâmico, mídia, computação na borda | Entregar conteúdo pela borda |
| 23 | [Elasticidade e autoscaling](./23-elasticidade-e-autoscaling.md) | Métrica, reação, estabilização, folga, escala a zero, dependências | Configurar escala automática |
| 24 | [Capacity planning](./24-capacity-planning.md) | Meta a unidades, folga N+x, cotas, armazenamento, previsão, eventos de pico | Planejar capacidade e prazos |
| 25 | [Prevenção de regressões de desempenho](./25-prevencao-de-regressoes-de-desempenho.md) | Orçamentos, detecção de mudança de nível, atribuição, crescimento de dados | Impedir que desempenho degrade ao longo do tempo |
| 26 | [Antipadrões e limites ocultos](./26-antipadroes-e-limites-de-escalabilidade.md) | Catálogo de antipadrões e limites duros, planilha de crescimento | Revisar projeto contra armadilhas de escala |
| 27 | [Estruturas de dados probabilísticas](./27-estruturas-de-dados-probabilisticas.md) | Filtro de Bloom, contagem de únicos, frequência, quantis, amostragem e similaridade com erro dimensionado, fusão, janelas e serialização | Contar, deduplicar ou medir percentis em volume grande demais para estrutura exata |

## Ordem de leitura sugerida

- **Sistema novo:** 01, 07, 11, 12, 15, 24, 26; depois 13, 23 conforme a topologia.
- **Problema de performance em produção:** 01, 04, 05 (INDICE do profiling), 02; depois 08, 09 ou 10 conforme o recurso limitante; 06 para validar a correção.
- **Latência de cauda alta:** 02, 09, 07, 13, 18; 27 se os percentis precisam ser agregados entre nós ou janelas.
- **Crescimento de volume ou usuários:** 03, 11, 12, 24, 23; depois 14 e 20 se o estado precisa ser particionado; 27 se contar únicos, frequências ou quantis deixou de caber em memória exata.
- **Introduzir ou corrigir cache:** 15, 16, 17, 18, 19, 20; 21 e 22 para a borda.
- **Dado obsoleto ou cache derrubando a origem:** 17, 18, 15, 20.
- **Evento de pico planejado:** 24, 23, 18, 13, 07.
- **Evitar regressões:** 06, 25, 05 (subtópico 06), 26.
- **Revisão de design:** 01, 26, 11, 15, 09, 24.

## Bibliografia essencial

Os mais citados entre os tópicos. Registro completo em `_pesquisa/fontes/escalabilidade-e-performance.md`.

- Brendan Gregg, *Systems Performance*, 2ª ed. (metodologia, USE, perfis): https://www.brendangregg.com/systems-performance-2nd-edition-book.html
- Brendan Gregg, método USE: https://www.brendangregg.com/usemethod.html
- Brendan Gregg, flame graphs: https://www.brendangregg.com/flamegraphs.html
- Martin Kleppmann, *Designing Data-Intensive Applications*: https://dataintensive.net/
- Beyer et al., *Site Reliability Engineering* (monitoramento, falhas em cascata, balanceamento): https://sre.google/sre-book/monitoring-distributed-systems/ e https://sre.google/sre-book/addressing-cascading-failures/
- Dean e Barroso, *The Tail at Scale*: https://research.google/pubs/the-tail-at-scale/
- Ilya Grigorik, *High Performance Browser Networking*: https://hpbn.co/
- Nishtala et al., *Scaling Memcache at Facebook*, NSDI 2013: https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf
- Ren et al., *Google-Wide Profiling*: https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/36575.pdf
- Schroeder, Wierman e Harchol-Balter, *Open Versus Closed*: https://www.usenix.org/legacy/event/nsdi06/tech/full_papers/schroeder/schroeder_html/index.html
- McSherry et al., *Scalability! But at what COST?*: https://files.usenix.org/s3fs-public/cdn/hotos15-paper-mcsherry.pdf
- Abbott e Fisher, *Scalability Rules* (amostra): https://ptgmedia.pearsoncmg.com/images/9780134431604/samplepages/9780134431604.pdf
- Marc Brooker, utilização e latência: https://brooker.co.za/blog/2021/08/05/utilization.html
- Marc Brooker, caches e comportamento modal: https://brooker.co.za/blog/2021/08/27/caches.html
- AWS Builders' Library, desafios de cache: https://builder.aws.com/content/3K9TeXp6strMiJ4vhakpRD7BQWO/caching-challenges-and-strategies
- Microsoft Azure Architecture Center, guia de cache e antipadrões: https://learn.microsoft.com/en-us/azure/architecture/best-practices/caching
- Georges et al., metodologia estatística de avaliação de desempenho (OOPSLA 2007): https://dri.es/files/oopsla07-georges.pdf
- Kalibera e Jones, *Rigorous Benchmarking in Reasonable Time*: https://kar.kent.ac.uk/id/document/3127886
- Daly et al., detecção de mudança de nível em CI (ICPE 2020): https://arxiv.org/pdf/2003.00584
- RFC 9111 e RFC 9110 (cache e semântica HTTP): https://www.rfc-editor.org/rfc/rfc9111.html e https://www.rfc-editor.org/rfc/rfc9110.html
- Leskovec, Rajaraman e Ullman, *Mining of Massive Datasets*, cap. 4 (fluxos de dados, Bloom, contagem de únicos; só o resumo oficial foi aberto): https://www.cambridge.org/core/books/mining-of-massive-datasets/mining-data-streams/B903CC35456F1DC93B0F9B9742876F30
- Apache DataSketches (KLL, itens frequentes, comparação com t-digest): https://datasketches.apache.org/docs/KLL/KLLSketch.html e https://datasketches.apache.org/docs/Frequency/FrequencySketches.html
- Dunning, *t-digest*: https://github.com/tdunning/t-digest
- Cormode et al., sketch de erro relativo em posto para quantis nas caudas: https://arxiv.org/abs/2004.01668
