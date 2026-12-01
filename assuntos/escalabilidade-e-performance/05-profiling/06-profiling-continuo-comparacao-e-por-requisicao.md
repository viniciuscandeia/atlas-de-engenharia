---
assunto: escalabilidade-e-performance
topico: 05-profiling/06-profiling-continuo-comparacao-e-por-requisicao
resumo: Profiling contínuo em produção com sobrecarga controlada, comparação de perfis entre versões para explicar regressões e atribuição de perfil a requisições, rotas ou clientes específicos.
quando_ler: ao projetar profiling sempre ligado em produção, ao explicar uma regressão entre duas versões, ao investigar lentidão que afeta só algumas requisições ou clientes
relacionados: [escalabilidade-e-performance/05-profiling/01-escolha-do-perfil-e-fluxo-de-trabalho, escalabilidade-e-performance/05-profiling/02-amostragem-instrumentacao-vieses-e-pilhas, escalabilidade-e-performance/05-profiling/03-flame-graphs-leitura-e-variacoes, escalabilidade-e-performance/06-benchmarking-e-medicao-de-desempenho, escalabilidade-e-performance/25-prevencao-de-regressoes-de-desempenho, observabilidade-e-operacao, seguranca-por-design, custo-e-eficiencia]
---
# Profiling contínuo, comparação entre versões e por requisição

## Conceitos

**Profiling contínuo.** Coleta permanente de perfis por amostragem de baixa frequência em produção, armazenados com metadados e consultáveis depois. Ao contrário do perfil pontual, feito quando o problema já aconteceu, o contínuo tem o perfil do momento do incidente, o perfil da versão anterior e o perfil de uma carga real. Complementa métricas, logs e rastreamento: mostra a linha de código, não só o serviço lento.

**Desenho em dois eixos de amostragem (infraestrutura em escala de frota).**

- **Entre máquinas:** a cada ciclo, um coletor sorteia uma amostra de máquinas e ativa o perfil nelas por um tempo curto; a maior parte da frota não é perfilada a cada instante.
- **Dentro da máquina:** em cada máquina sorteada, a amostragem por evento usa taxa moderada.
- Cada eixo sozinho é insuficiente: perfilar todas as máquinas o tempo todo em taxa normal consome recursos demais, e taxa baixa demais gera perfis esparsos.
- Resultado relatado: sobrecarga agregada abaixo de 0,01% da frota, com taxas máximas por evento configuradas para ficar abaixo de poucos por cento nas máquinas perfiladas; o sistema operou por anos em quase todas as máquinas com poucas reclamações de interferência.
- Medidas adicionais: não coletar pilha completa em perfis de máquina inteira (o desenrolamento é caro) e coletá-la na maioria dos perfis de servidor; gravar perfis em formato bruto e resolver símbolos em outras máquinas; parar de perfilar quando a taxa de falhas ultrapassar um limite; daemon local que impõe limites de taxa e controla o acesso.
- Em estimativas de produtos de mercado, amostragem de CPU contínua custa na ordem de 2% a 5% conforme fatores; é valor reportado por um fornecedor, não garantia.

**Pilhas em produção.** O perfil contínuo depende de desenrolar pilhas a baixo custo; o método de menor custo é o ponteiro de quadro preservado em todo o código, cujo efeito medido por um operador de frota foi em geral menor que 1% ([02](./02-amostragem-instrumentacao-vieses-e-pilhas.md)). Sem pilhas completas, o perfil agregado perde atribuição.

**Metadados e armazenamento.** Cada perfil carrega identificador do binário (para resolver símbolos depois), tarefa, máquina, datacentro, revisão do build e, no mínimo, época. O armazenamento mantém perfis brutos e processados, indexados por essas dimensões em banco consultável. Perfis de tipos diferentes (CPU e memória, por exemplo) não se somam. A estabilidade de um perfil agregado depende do número de amostras: aplicações com pouco consumo precisam de taxa maior para ter perfis estáveis, e a coleta dirigida a essas aplicações é uma exceção válida.

**Comparação entre versões.** Duas populações de pilhas (versão A e B) sob carga equivalente. Procedimento: subtrair os valores por pilha (B menos A), normalizar totais se a carga difere, remover endereços instáveis e examinar o resultado em flame graph diferencial ([03](./03-flame-graphs-leitura-e-variacoes.md)) ou por tabela. Regressões pequenas (da ordem de poucos por cento) em código complexo são o caso de maior valor, e a técnica se presta a testes noturnos.

**Perfil por requisição, rota ou cliente.** O perfil agregado esconde o que acontece só com uma rota, um tipo de requisição ou um inquilino. Técnicas:

- **Rótulos nas amostras:** atribuir pares chave-valor à execução de uma requisição (rota, tipo, camada de serviço) para que as amostras tomadas durante ela carreguem esses rótulos e possam ser filtradas depois. Verifique se o runtime propaga o rótulo às tarefas filhas. Em um runtime documentado, rótulos só se aplicam a alguns tipos de perfil (CPU e pilhas de tarefas), então verifique o suporte antes de depender deles.
- **Filtro no caminho síncrono:** no perfil fora da CPU, restringir às pilhas dentro do tratamento da requisição ([04](./04-tempo-fora-da-cpu-contencao-e-es.md)).
- **Perfil sob demanda:** disparar uma coleta curta em uma réplica escolhida quando uma condição (latência acima do limite, rota específica) acontece, ou por sorteio periódico de uma réplica por X segundos a cada Y segundos.
- **Reprodução isolada:** repetir a requisição lenta em ambiente instrumentado, quando não há rótulos.
- O vínculo entre o perfil e um trace de requisição individual é tema de observabilidade: [observabilidade-e-operacao](../../observabilidade-e-operacao/).

## Regras

1. **DEVE** amostrar em baixa frequência e em subconjunto sorteado de instâncias, e estimar a sobrecarga antes de ligar em toda a frota. Porque: a combinação entre máquinas e dentro da máquina permite perfil contínuo com custo agregado desprezível.
2. **DEVE** definir taxa máxima por tipo de perfil e uma chave para desligar (por instância, por serviço e global). Porque: o profiler é um agente em produção que pode causar incidente.
3. **DEVE** parar a coleta automaticamente quando a taxa de falhas ou a degradação passar de um limite. Porque: a coleta não pode agravar o problema que deveria explicar.
4. **DEVE** marcar cada perfil com identificador de build, versão, instância, ambiente e época. Porque: sem esses metadados não há comparação nem resolução de símbolos.
5. **DEVE** guardar símbolos por identificador de build, resolvendo fora das instâncias. Porque: o binário em produção não carrega símbolos e a resolução é cara.
6. **DEVE** comparar versões sob carga equivalente, com os totais normalizados e endereços instáveis removidos. Porque: diferença de carga ou de endereços falseia a diferença.
7. **DEVE** controlar o acesso e a retenção dos perfis e dos rótulos. Porque: pilhas e rótulos podem revelar estrutura interna e dados de clientes.
8. **DEVERIA** usar rótulos de baixa cardinalidade (rota, tipo de requisição, camada, grupo de inquilinos), e não identificadores únicos de usuário. Porque: cardinalidade alta explode o armazenamento e expõe dados pessoais.
9. **DEVERIA** executar diferencial automatizado entre a versão em produção e a candidata em teste noturno ou em canário, com limiar de alerta. Porque: pega regressões pequenas antes do usuário ([25-prevencao-de-regressoes-de-desempenho](../25-prevencao-de-regressoes-de-desempenho.md)).
10. **DEVERIA** aumentar a taxa ou a duração para serviços de baixo consumo antes de interpretar o perfil. Porque: poucas amostras dão perfil instável.
11. **EVITAR** perfis de tipos diferentes somados ou comparados entre si. Porque: as grandezas são distintas.
12. **EVITAR** deixar o profiling de produção ligado sem dono, sem alerta de custo e sem prazo de retenção. Porque: vira custo e risco permanentes.
13. **EVITAR** rótulos com dados pessoais ou segredos. Porque: os perfis circulam entre muitas pessoas e sistemas.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Quer saber onde a frota gasta CPU e memória | Perfil contínuo em baixa frequência, sorteio de instâncias | Se a frota é pequena, perfil contínuo em todas as instâncias com taxa baixa |
| Serviço de baixo consumo, perfil instável | Mais duração e taxa dirigidas ao serviço | Se ainda instável, agregar vários dias |
| Regressão após implantação | Diferencial entre versões, carga equivalente | Se não há perfil da versão antiga, reproduzir A e B sob a mesma carga |
| Lento só em uma rota ou para um cliente | Rótulos por rota e por grupo e perfil filtrado | Se não há suporte a rótulos, perfil sob demanda ou reprodução isolada |
| Problema raro e curto | Perfil sob demanda com gatilho de latência | Se o gatilho pode piorar, limitar duração e taxa |
| Sobrecarga medida acima do orçamento | Reduzir a frequência, o subconjunto ou os tipos de perfil | Se persistir, desligar o tipo mais caro (fora da CPU, alocação integral) |
| Rastreamento distribuído indica serviço lento | Perfilar esse serviço com rótulo da operação | Se o tempo é espera de outro serviço, seguir o rastreamento |
| Perfil contém dados sensíveis | Reduzir rótulos, aplicar controle de acesso e retenção curta ([seguranca-por-design](../../seguranca-por-design/)) | Se necessário para a investigação, coleta pontual com aprovação |

> Nota (posição minoritária): alguns fornecedores publicam sobrecarga de 2% a 5% para amostragem contínua, enquanto o desenho de dois eixos relata menos de 0,01% agregado. Os valores medem coisas diferentes: o primeiro é por processo perfilado; o segundo é agregado na frota, com a maior parte das instâncias fora da amostra. Defina o orçamento sobre a métrica que importa (por instância perfilada ou na frota) e meça no seu sistema.

## Checklist

**Ao planejar**

- [ ] Orçamento de sobrecarga definido (por instância perfilada e na frota) e medido em coleta curta.
- [ ] Taxas máximas por tipo de perfil, subconjunto sorteado e chaves de desligamento definidos.
- [ ] Metadados (build, versão, instância, ambiente, época) e símbolos por identificador previstos.
- [ ] Política de acesso, retenção e rótulos revisada com segurança.
- [ ] Há dono do serviço de perfil e alerta de custo.

**Ao revisar**

- [ ] A coleta para sozinha sob falhas ou degradação.
- [ ] Os perfis de serviços de baixo consumo têm amostras suficientes.
- [ ] A comparação entre versões usou carga equivalente, normalização e remoção de endereços instáveis.
- [ ] Os rótulos têm baixa cardinalidade e nenhum dado pessoal.
- [ ] Um perfil contínuo da versão anterior está retido para comparação.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Perfil ligado em toda a frota, taxa máxima, sem desligamento | Subconjunto sorteado, taxa baixa e chaves de desligamento |
| "Regressão" explicada por diferença de carga | Normalizar ou repetir com carga igual |
| Perfis sem identificador de build, símbolos não resolvidos | Guardar o identificador e os símbolos fora da instância |
| Rótulo com identificador de usuário | Rótulos de baixa cardinalidade |
| Perfil de memória somado ao de CPU em um mesmo gráfico | Comparar apenas perfis do mesmo tipo |
| Serviço pequeno com perfil de 3 amostras | Mais duração ou agregação de dias |
| Profiling "para sempre" sem dono nem retenção | Responsável, retenção e alerta de custo |
| Perfil sob demanda disparado por latência alta que piora a latência | Limitar duração, taxa e instâncias do gatilho |

## Exemplo agnóstico

```
// Coletor de perfil contínuo (ideia, não API)
a cada ciclo (intervalo):
    candidatas = sortear(instancias_elegiveis, fracao = pequena)
    para cada instancia em candidatas:
        se falhas_recentes(instancia) > limite: continuar
        perfil = instancia.coletar(tipo = CPU, duracao = curta, frequencia = 99)
        gravar(perfil, metadados = {build, versao, instancia, ambiente, epoca})
    se taxa_de_falhas(ciclo) > limite_global: pausar_coleta()

// Comparação entre versões
funcao explicar_regressao(versaoA, versaoB, janela):
    a = agregar(perfis(versao = versaoA, janela))     // carga equivalente
    b = agregar(perfis(versao = versaoB, janela))
    b = normalizar(b, total(a))
    d = diferenca(a, b)                                 // positivo = aumentou em B
    retornar topo(d, por = aumento_proprio, tamanho = 20)

// Rótulos por requisição (baixa cardinalidade)
funcao tratar(requisicao):
    com_rotulos({rota: requisicao.rota, tipo: requisicao.tipo}):
        executar(requisicao)       // amostras tomadas aqui carregam os rótulos
```

## Referências

**Livros**

- Brendan Gregg, *Systems Performance: Enterprise and the Cloud*, 2ª ed., cap. 2 (Methodology) e cap. 6 (CPUs) — https://www.brendangregg.com/systems-performance-2nd-edition-book.html — embasa: existência de metodologias e de seções de profiling no livro (apenas a página oficial e o sumário foram lidos).

**Artigos/papers**

- Gang Ren, Eric Tune, Tipp Moseley, Yixin Shi, Silvius Rus, Robert Hundt, *Google-Wide Profiling: A Continuous Profiling Infrastructure for Data Centers* (IEEE Micro, 2010) — https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/36575.pdf — embasa: amostragem em dois eixos, sobrecarga abaixo de 0,01% agregado, taxas máximas, parada por taxa de falhas, daemon com limites, resolução de símbolos fora das máquinas, metadados por build e datacentro, banco consultável, estabilidade e número de amostras, comparação entre binários.
- Humphrey Burchell et al., *Don't Trust Your Profiler* (MPLR 2023) — https://stefan-marr.de/downloads/mplr23-burchell-et-al-dont-trust-your-profiler.pdf — embasa: sobrecarga média de 1% a 5,4% e pior caso de 7,8%, justificando estimar custo antes de produção.

**Blogs**

- Brendan Gregg, *Differential Flame Graphs* — https://www.brendangregg.com/blog/2014-11-09/differential-flame-graphs.html — embasa: procedimento diferencial, normalização, endereços instáveis, uso em testes noturnos e para regressões abaixo de 5%.
- Brendan Gregg, *The Return of the Frame Pointers* — https://www.brendangregg.com/blog/2024-03-17/the-return-of-the-frame-pointers.html — embasa: ponteiro de quadro como base para pilhas em produção e seu custo reportado.

**Sites/guias de referência**

- Documentação do Grafana Pyroscope, *What is continuous profiling* — https://grafana.com/docs/pyroscope/latest/introduction/continuous-profiling/ — embasa: definição de profiling contínuo, sobrecarga declarada pelo fornecedor de cerca de 2% a 5%, casos de uso e retenção configurável.
- Documentação de diagnósticos da linguagem Go — https://go.dev/doc/diagnostics — embasa: perfil seguro em produção, mas com custo a estimar, sorteio periódico de uma réplica por X segundos a cada Y segundos.
- Documentação do pacote de perfis da linguagem Go (`runtime/pprof`) — https://pkg.go.dev/runtime/pprof — embasa: rótulos de perfil restritos a CPU e pilhas de tarefas, perfis de tipos diferentes.
- Documentação da ferramenta pprof — https://github.com/google/pprof/blob/main/doc/README.md — embasa: comparação por base e normalização; perfis de tipos diferentes não se combinam.
