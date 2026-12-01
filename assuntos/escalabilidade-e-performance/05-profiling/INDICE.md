---
assunto: escalabilidade-e-performance
topico: 05-profiling
resumo: Técnicas para atribuir consumo de CPU, tempo de espera, contenção, E/S e memória a código por perfis de amostragem ou instrumentação, ler flame graphs, controlar vieses e sobrecarga, rodar em produção de forma contínua e comparar versões.
quando_ler: ao investigar onde o tempo e os recursos são gastos, ao decidir qual perfil coletar para um sintoma, ao ler ou produzir um flame graph, ao procurar vazamento de memória ou excesso de alocação, ao habilitar profiling em produção ou ao explicar uma regressão entre versões
relacionados: [escalabilidade-e-performance/04-metodologias-de-analise-de-desempenho, escalabilidade-e-performance/06-benchmarking-e-medicao-de-desempenho, escalabilidade-e-performance/08-eficiencia-de-processamento-e-memoria, escalabilidade-e-performance/25-prevencao-de-regressoes-de-desempenho, escalabilidade-e-performance/26-antipadroes-e-limites-de-escalabilidade, observabilidade-e-operacao, banco-de-dados, arquitetura-de-clientes]
---
# Profiling: onde o tempo e os recursos são gastos

## Resumo

Um perfil atribui uma grandeza (tempo de CPU, tempo bloqueado, tempo de espera por lock, bytes alocados, bytes retidos) a pilhas de chamada. Responde "onde", não "por quê" nem "qual recurso limita". O fluxo é: hipótese a partir do sintoma, linha de base, perfil do tipo certo, uma mudança, nova medição, novo perfil (o gargalo se desloca). A amostragem é a técnica padrão porque seu custo não cresce com o número de chamadas, mas é probabilística e tem vieses (ponto seguro, sincronia, inlining, pilhas incompletas, efeito do observador): repita coletas, garanta pilhas e símbolos e trate o perfil como estimativa. Em produção, o perfil contínuo de baixa frequência em subconjunto sorteado de instâncias custa muito pouco na frota e dá o perfil do momento do incidente e das versões anteriores, que se comparam por flame graph diferencial.

**Qual perfil para qual sintoma**

| Sintoma | Perfil | Arquivo |
|---|---|---|
| CPU alta, vazão limitada | CPU por amostragem; leitura em flame graph | [01](./01-escolha-do-perfil-e-fluxo-de-trabalho.md), [03](./03-flame-graphs-leitura-e-variacoes.md) |
| Latência alta com CPU ociosa | Fora da CPU filtrado ao caminho da requisição | [04](./04-tempo-fora-da-cpu-contencao-e-es.md) |
| Vazão não escala com núcleos | Contenção de locks e pilhas de threads | [04](./04-tempo-fora-da-cpu-contencao-e-es.md) |
| Memória crescendo | Diferença de dois perfis de memória retida | [05](./05-memoria-alocacao-retencao-e-vazamentos.md) |
| CPU alta em coleta de lixo | Perfil de alocação | [05](./05-memoria-alocacao-retencao-e-vazamentos.md) |
| Regressão entre versões | Diferencial entre versões, carga equivalente | [03](./03-flame-graphs-leitura-e-variacoes.md), [06](./06-profiling-continuo-comparacao-e-por-requisicao.md) |
| Lento só em uma rota ou cliente | Rótulos de requisição, perfil sob demanda | [06](./06-profiling-continuo-comparacao-e-por-requisicao.md) |
| Perfil estranho ou quadros desconhecidos | Rever vieses, pilhas e símbolos | [02](./02-amostragem-instrumentacao-vieses-e-pilhas.md) |

## Subtópicos

| Subtópico | Arquivo | Quando ler |
|---|---|---|
| Escolha do perfil e fluxo de trabalho | [01-escolha-do-perfil-e-fluxo-de-trabalho.md](./01-escolha-do-perfil-e-fluxo-de-trabalho.md) | Ao receber um sintoma e decidir o tipo de perfil; para ler valor próprio e cumulativo; para montar o ciclo hipótese, perfil, mudança e nova medição |
| Amostragem, instrumentação, vieses e pilhas | [02-amostragem-instrumentacao-vieses-e-pilhas.md](./02-amostragem-instrumentacao-vieses-e-pilhas.md) | Ao escolher a técnica de coleta; ao desconfiar do perfil; ao ver pilhas truncadas ou endereços sem nome; ao estimar sobrecarga |
| Flame graphs: leitura e variações | [03-flame-graphs-leitura-e-variacoes.md](./03-flame-graphs-leitura-e-variacoes.md) | Ao ler um flame graph, entender o que ele não mostra, usar a fusão pela folha ou comparar versões em diferencial |
| Tempo fora da CPU, contenção e E/S | [04-tempo-fora-da-cpu-contencao-e-es.md](./04-tempo-fora-da-cpu-contencao-e-es.md) | Para latência com CPU ociosa, contenção de lock, espera por E/S, perfil de despertar e custo do rastreamento de trocas de contexto |
| Memória: alocação, retenção e vazamentos | [05-memoria-alocacao-retencao-e-vazamentos.md](./05-memoria-alocacao-retencao-e-vazamentos.md) | Para memória residente crescente, excesso de alocação, diferença entre perfis de retenção e custo das técnicas de rastreamento |
| Profiling contínuo, comparação entre versões e por requisição | [06-profiling-continuo-comparacao-e-por-requisicao.md](./06-profiling-continuo-comparacao-e-por-requisicao.md) | Para profiling sempre ligado em produção, explicar regressão por diferencial, e perfil por rota, requisição ou cliente |

## Fora de escopo (ver outros tópicos)

- Rastreamento distribuído entre serviços, correlação de requisições e métricas: [observabilidade-e-operacao](../../observabilidade-e-operacao/).
- Microbenchmarks, rigor estatístico e comparação de medições: [06-benchmarking-e-medicao-de-desempenho](../06-benchmarking-e-medicao-de-desempenho.md).
- Planos de execução e análise de consultas: [10-otimizacao-de-consultas](../../banco-de-dados/10-otimizacao-de-consultas.md) e [13-locks-e-contencao-no-banco](../../banco-de-dados/13-locks-e-contencao-no-banco.md).
- Profiling de renderização e de carregamento no cliente: [arquitetura-de-clientes](../../arquitetura-de-clientes/).
- Metodologias de localização de gargalo (resolver "qual recurso limita"): [04-metodologias-de-analise-de-desempenho](../04-metodologias-de-analise-de-desempenho.md).
- Técnicas de otimização depois de achado o ponto quente (estruturas, memória, processamento): [08-eficiencia-de-processamento-e-memoria](../08-eficiencia-de-processamento-e-memoria.md).
- Prevenção de regressões por testes de desempenho em integração contínua: [25-prevencao-de-regressoes-de-desempenho](../25-prevencao-de-regressoes-de-desempenho.md).
