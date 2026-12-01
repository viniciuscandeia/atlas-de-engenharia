---
assunto: escalabilidade-e-performance
topico: 05-profiling/03-flame-graphs-leitura-e-variacoes
resumo: Como ler um flame graph (eixos, largura, plateaus, torres), o que ele não mostra e as variações (invertido, diferencial, de memória, de tempo fora da CPU, gráfico de chamas temporal).
quando_ler: ao interpretar um flame graph, ao comparar duas versões por perfil diferencial ou ao escolher a variação de visualização para um sintoma
relacionados: [escalabilidade-e-performance/05-profiling/01-escolha-do-perfil-e-fluxo-de-trabalho, escalabilidade-e-performance/05-profiling/02-amostragem-instrumentacao-vieses-e-pilhas, escalabilidade-e-performance/05-profiling/04-tempo-fora-da-cpu-contencao-e-es, escalabilidade-e-performance/05-profiling/06-profiling-continuo-comparacao-e-por-requisicao, escalabilidade-e-performance/25-prevencao-de-regressoes-de-desempenho]
---
# Flame graphs: leitura e variações

## Conceitos

**Flame graph.** Visualização das pilhas de um perfil em que pilhas idênticas são fundidas e cada quadro vira um retângulo. É a forma compacta de ver o perfil inteiro de uma vez, no lugar de listas com milhares de linhas.

**Eixos e dimensões.**

| Elemento | Significado |
|---|---|
| Eixo vertical | Profundidade da pilha; a raiz (ponto de entrada) fica na base |
| Eixo horizontal | População de pilhas amostradas, ordenada alfabeticamente para fundir quadros iguais; **não é tempo** |
| Largura do retângulo | Fração das amostras em que o quadro apareceu na pilha, incluindo seus descendentes (valor cumulativo) |
| Topo de uma pilha | A função que estava executando (próprio); abaixo dela, os ancestrais |
| Cor | No padrão, aleatória, só para separar quadros vizinhos; variações usam cor por tipo de código ou por uma segunda dimensão |

**Formas recorrentes.**

- **Plateau:** retângulo largo cujo topo está livre. É código que executou diretamente por aquela fração das amostras. É o candidato de maior valor próprio.
- **Torre larga:** subárvore estreita e alta, ou larga e alta, com muitos níveis. Mostra cumulativo grande atribuído a uma cadeia de chamadas; o custo pode estar em qualquer nível acima.
- **Cabelo:** muitas pilhas finas e distintas. Costuma indicar carga distribuída (interrupções, rotinas curtas de origens variadas) que não aparece como plateau enquanto as pilhas estão separadas. A visualização invertida junta esse custo pela função folha.
- **Torre truncada ou plana na base:** pilha quebrada por falta de ponteiro de quadro; ver [02](./02-amostragem-instrumentacao-vieses-e-pilhas.md).

**Variações.**

| Variação | O que muda | Para que serve |
|---|---|---|
| Invertido (de cima para baixo, "icicle") | Layout virado: a raiz fica no topo; muitas ferramentas o adotam como padrão porque a raiz permanece visível em pilhas profundas | Mesma informação do flame graph com outra orientação |
| Fusão pela folha ("reverse") | A fusão de quadros começa pela função folha, não pela raiz | Somar custo de uma mesma função folha vindo de muitos chamadores (cabelo de interrupções, rotinas utilitárias) |
| Gráfico de chamas temporal ("flame chart") | O eixo horizontal é o tempo | Ver padrões ao longo do tempo e a sequência de uma execução; funde menos, mostra pior o perfil agregado |
| Diferencial | Cor pela diferença entre dois perfis | Explicar regressão entre versões |
| Memória | Largura em bytes alocados ou retidos | Atribuir memória a pilhas ([05](./05-memoria-alocacao-retencao-e-vazamentos.md)) |
| Tempo fora da CPU | Largura em tempo bloqueado | Latência com CPU ociosa ([04](./04-tempo-fora-da-cpu-contencao-e-es.md)) |
| Ciclos parados | Cor ou largura por ciclos de espera de memória | Ver onde a CPU está ocupada sem progredir |

**Diferencial.**

- Duas populações de pilhas (antes e depois). O desenho usa a largura do perfil escolhido (normalmente o "depois") e colore cada quadro pela diferença de valor entre os dois: vermelho para aumento, azul para redução, com saturação proporcional à mudança. A cor reflete o valor próprio do quadro, não o dos filhos.
- Limite: pilhas que existiam no "antes" e sumiram no "depois" não têm retângulo para pintar de azul. A versão com sinal invertido (perfis trocados) usa a largura do "antes" e mostra o que desapareceu, mas então não mostra o que é novo. Gerar as duas e lê-las juntas.
- Cargas diferentes pintam quase tudo de vermelho ou azul. Normalizar o total do primeiro perfil ao do segundo antes de subtrair. Endereços instáveis entre execuções (sem símbolos) geram diferenças falsas: remover os endereços dos nomes antes de comparar.
- Em ferramentas interativas de perfil, a comparação por base usa percentuais relativos ao total da base, podendo haver valores negativos; subtrair um perfil cumulativo anterior de um posterior do mesmo programa mantém valores positivos.

**O que o flame graph não mostra.**

- Ordem temporal e duração de execuções individuais (a fusão apaga a sequência).
- Número de chamadas: um quadro largo pode ser uma chamada cara ou muitas baratas.
- Tempo bloqueado, no flame graph de CPU.
- Causa: largura é parcela de amostras, não prova de defeito.
- Concorrência: com várias threads, o total de amostras pode superar o tempo decorrido.
- Ciclos parados dentro de um quadro de CPU (a largura inclui o tempo à espera de memória).
- Quadros inlined, se o amostrador não registra a informação de inlining.

## Regras

1. **DEVE** ler a largura como fração de amostras com descendentes, nunca como tempo de relógio de uma execução. Porque: o eixo horizontal é ordenado por nome, não por tempo.
2. **DEVE** começar pelos plateaus (topos largos livres) para achar valor próprio e depois descer pela torre para ver os ancestrais e o caminho que leva a eles. Porque: o próprio mostra onde o recurso é gasto e a cadeia mostra por que aquele código é executado.
3. **DEVE** usar o campo de busca (por padrão de nome) para ver o percentual cumulativo de uma função, em lugar de estimar por olho. Porque: a mesma função costuma aparecer em muitos pontos do gráfico.
4. **DEVE** remover o ruído ocioso (pilhas da thread ociosa, pools à espera de trabalho) antes de ler. Porque: esse ruído ocupa largura sem representar consumo útil.
5. **DEVE**, ao detectar cabelo de muitas pilhas finas, refazer com fusão pela folha. Porque: o custo repetido em muitos chamadores só se soma assim.
6. **DEVE**, no diferencial, comparar perfis de cargas equivalentes e normalizar totais quando diferirem; remover endereços instáveis. Porque: diferença de carga domina a cor e falseia a leitura.
7. **DEVE** gerar o diferencial nos dois sentidos quando o objetivo é teste de regressão. Porque: cada sentido mostra o que o outro não pode mostrar (código novo e código que sumiu).
8. **DEVERIA** distinguir flame graph (agregado, eixo sem tempo) de gráfico de chamas temporal e usar o segundo só para estudo de sequência no tempo. Porque: a fusão do primeiro é o que o torna legível em perfis grandes.
9. **DEVERIA** confirmar um suspeito do gráfico com contagem de chamadas ou outro perfil, antes de mudar. Porque: não dá para distinguir função cara de função muito chamada só pelo desenho.
10. **EVITAR** ler cor como informação quando a paleta é aleatória. Porque: ela só separa quadros vizinhos.
11. **EVITAR** concluir sobre regressão de poucos por cento com um par de perfis únicos e curtos. Porque: o ruído de amostragem de perfis pequenos é do mesmo tamanho do efeito.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| CPU alta, quer o maior consumidor | Flame graph de CPU, leitura por plateaus | Se plano (sem plateau), usar fusão pela folha para somar custo por função |
| Pilhas finas e numerosas | Fusão pela folha | Se continuar plano, considerar que o custo está espalhado e atacar a arquitetura |
| Pilha profunda com raiz fora da tela | Layout invertido | Usar zoom na subárvore de interesse |
| Latência com CPU ociosa | Flame graph de tempo fora da CPU filtrado ([04](./04-tempo-fora-da-cpu-contencao-e-es.md)) | Se o tempo some em espera de outro serviço, rastreamento distribuído |
| Memória | Flame graph de bytes retidos ou alocados | Se só há contagem, preferir bytes para achar o que ocupa espaço |
| Duas versões, investigar regressão | Diferencial nos dois sentidos, cargas iguais | Se não há perfil antigo, reproduzir a versão antiga |
| Quer ver comportamento ao longo do tempo | Gráfico de chamas temporal ou perfil por janela | Se só quer o agregado, flame graph |
| Quer entender CPU ocupada sem progresso | Contadores de ciclos parados | Se não há contadores, comparar com medição de acessos à memória |

> Nota (posição minoritária): muitas ferramentas adotam por padrão a orientação de cima para baixo (raiz no topo), para manter a raiz visível em pilhas profundas. A descrição original usa a base como raiz. É escolha de ergonomia, não de informação.

## Checklist

**Ao planejar**

- [ ] O tipo de perfil que alimenta o gráfico é o do sintoma (CPU, fora da CPU, memória).
- [ ] As pilhas e símbolos estão completos ([02](./02-amostragem-instrumentacao-vieses-e-pilhas.md)).
- [ ] Para diferencial, as duas coletas usam cargas equivalentes, mesma duração e mesma frequência.
- [ ] O ruído ocioso será filtrado.

**Ao revisar**

- [ ] A leitura usou largura como fração, não como tempo; não foi lida ordem no eixo horizontal.
- [ ] Os suspeitos foram confirmados com busca por padrão e, se preciso, com contagem de chamadas.
- [ ] O diferencial foi normalizado e verificado nos dois sentidos; endereços instáveis removidos.
- [ ] Concorrência considerada: o total de amostras pode exceder o tempo decorrido.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "O tratamento de erro roda antes do processamento" porque aparece à esquerda | O eixo é alfabético; consultar o código ou um gráfico temporal |
| Decisão por quadro largo sem confirmar se é uma chamada cara ou milhões de baratas | Medir contagem de chamadas |
| Quase tudo vermelho no diferencial | Cargas diferentes: normalizar ou repetir com carga igual |
| Diferencial de uma única direção para provar ausência de regressão | Gerar também o invertido |
| Flame graph de CPU usado para investigar latência com CPU ociosa | Usar tempo fora da CPU |
| Cor lida como "região de rede" quando a paleta é aleatória | Usar paleta por tipo de código só quando definida |
| Gráfico de chamas temporal tratado como o agregado | Usar o flame graph para o agregado e o temporal para sequência |

## Exemplo agnóstico

```
// Formato compacto de pilhas fundidas: uma linha por pilha, "raiz;filho;...;folha contagem"
// Exemplo:
//   main;atender;validar 120
//   main;atender;consultar;serializar 340
//   main;atender;consultar;aguardar_rede 15

funcao diferenca(antes, depois, normalizar):
    se normalizar: antes = escalar(antes, total(depois) / total(antes))
    resultado = {}
    para pilha em uniao(chaves(antes), chaves(depois)):
        resultado[pilha] = (antes.obter(pilha, 0), depois.obter(pilha, 0))
    retornar resultado          // largura = depois; cor = depois - antes

funcao cor(par):
    delta = par.depois - par.antes
    se delta > 0: retornar vermelho(saturacao = delta / maximo_delta)
    se delta < 0: retornar azul(saturacao = -delta / maximo_delta)
    retornar neutro

// Para ver pilhas desaparecidas: chamar diferenca(depois, antes) e desenhar com largura = antes
```

## Referências

**Livros**

- Brendan Gregg, *Systems Performance: Enterprise and the Cloud*, 2ª ed., cap. 6 (CPUs) e cap. 2 (Methodology) — https://www.brendangregg.com/systems-performance-2nd-edition-book.html — embasa: existência de visualização por flame graphs e de metodologias de análise no livro (apenas a página oficial e o sumário foram lidos).

**Artigos/papers**

- Google-Wide Profiling (Ren et al., IEEE Micro, 2010) — https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/36575.pdf — embasa: perfis agregados por pilhas em escala de frota, consulta e agregação de perfis por nome de função e por arquivo, uso comparativo entre versões de binários.

**Blogs**

- Brendan Gregg, *Differential Flame Graphs* — https://www.brendangregg.com/blog/2014-11-09/differential-flame-graphs.html — embasa: vermelho e azul, largura do perfil escolhido, versão com sinal invertido, normalização, remoção de endereços instáveis, regressões abaixo de 5%.
- Brendan Gregg, *CPU Flame Graphs* — https://www.brendangregg.com/FlameGraphs/cpuflamegraphs.html — embasa: leitura de plateaus, largura como contagem de amostras, cor sem significado, cabelo e fusão pela folha, amostras superiores ao tempo em multithread.
- Brendan Gregg, *Linux Wakeup and Off-Wake Profiling* — https://www.brendangregg.com/blog/2016-02-01/linux-wakeup-offwake-profiling.html — embasa: eixo horizontal alfabético também nas variações de tempo.

**Sites/guias de referência**

- Brendan Gregg, *Flame Graphs* — https://www.brendangregg.com/flamegraphs.html — embasa: eixos, largura, cor, diferença entre flame graph, icicle e flame chart, variações de CPU, memória e diferencial.
- Documentação da ferramenta pprof — https://github.com/google/pprof/blob/main/doc/README.md — embasa: visualização em flame graph e grafo, comparação por base com valores relativos, normalização e vermelho para aumento no modo diferencial.
