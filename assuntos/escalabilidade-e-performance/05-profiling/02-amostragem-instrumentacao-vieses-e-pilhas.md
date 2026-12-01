---
assunto: escalabilidade-e-performance
topico: 05-profiling/02-amostragem-instrumentacao-vieses-e-pilhas
resumo: Profiling por amostragem versus instrumentação, os vieses de cada um (ponto seguro, sincronia, inlining, efeito do observador), sobrecarga e como obter pilhas completas e símbolos.
quando_ler: ao escolher a técnica de coleta de um perfil, ao desconfiar de um perfil que aponta um trecho improvável, ao ver pilhas truncadas ou endereços sem nome, ou ao habilitar profiling em produção
relacionados: [escalabilidade-e-performance/05-profiling/01-escolha-do-perfil-e-fluxo-de-trabalho, escalabilidade-e-performance/05-profiling/03-flame-graphs-leitura-e-variacoes, escalabilidade-e-performance/05-profiling/06-profiling-continuo-comparacao-e-por-requisicao, escalabilidade-e-performance/06-benchmarking-e-medicao-de-desempenho, escalabilidade-e-performance/08-eficiencia-de-processamento-e-memoria, observabilidade-e-operacao]
---
# Amostragem, instrumentação, vieses e pilhas

## Conceitos

**Amostragem.** A intervalos regulares de tempo (ou a cada N eventos de hardware) o coletor interrompe a execução, lê a pilha de chamadas e incrementa um contador por pilha. O custo é proporcional à frequência de amostragem, não ao número de chamadas do programa. A precisão cresce com o número de amostras. O erro padrão de uma fração p estimada com n amostras é aproximadamente raiz de p(1-p)/n: com p = 5% e n = 1.000 o erro é cerca de 0,7 ponto percentual; com n = 100, cerca de 2,2 pontos.

**Instrumentação.** Sondas inseridas na entrada e na saída de funções (ou eventos interceptados) registram cada ocorrência. Dão contagens exatas e durações por chamada. Mudam o código executado: o custo é proporcional ao número de chamadas, pode distorcer o que mede e, em runtimes com compilação adaptativa, pode alterar as otimizações escolhidas. Em um teste do autor da fonte com programa dominado por chamadas de sistema, mesmo o modo barato de rastrear um evento frequente (coletor por eventos do núcleo) atrasou o programa em cerca de 2,5 vezes, e a interceptação de cada chamada, em cerca de 62 vezes. Nenhum dos dois é amostragem: o custo do rastreamento de eventos cresce com a frequência do evento.

**Técnica híbrida clássica.** Uma sonda na entrada de cada função conta arestas do grafo de chamadas, e o tempo vem de amostrar o contador de programa cerca de cem vezes por segundo. O tempo é de execução: nada diz sobre o tempo em que o programa não estava rodando, então código limitado por E/S parece barato.

**Vieses e distorções.**

| Distorção | Mecanismo | Efeito |
|---|---|---|
| Viés de ponto seguro | Em runtimes gerenciados, interromper com segurança só em pontos de sincronização com o coletor de lixo. O compilador remove ou move esses pontos em laços otimizados. | Amostras se concentram nos pontos que sobram; laços quentes sem ponto seguro somem do perfil |
| Viés residual da última linha | Amostradores que dispensam o ponto seguro para ler a pilha ainda dependem de metadados de linha que o compilador grava sobretudo nos pontos seguros | Em métodos longos sem pontos seguros, quase tudo cai na primeira linha; código inlined é atribuído à linha do chamador |
| Sincronia com atividade periódica | Frequência de amostragem múltipla de um temporizador do sistema | Amostras sempre caem no mesmo ponto da atividade periódica |
| Deslize (skid) | Em amostragem por evento de hardware, o contador de programa registrado fica algumas instruções adiante da causa | Atribuição à instrução ou linha vizinha |
| Efeito do observador (efeito de sonda) | Instrumentação altera o código; interrupções de amostragem alteram caches e o escalonamento; compiladores adaptativos podem decidir diferente com o coletor ligado | Perfil de um programa levemente diferente do real; já se viu sobrecarga negativa |
| Inlining | Funções expandidas no chamador não têm quadro próprio | Tempo atribuído ao chamador, ou a ferramentas que ignoram a informação de inlining dando resultados divergentes |
| Pilhas incompletas | Código compilado sem ponteiro de quadro nem informação para desenrolar a pilha | Quadros "desconhecidos", torres cortadas no meio, atribuição à biblioteca de baixo nível |
| Símbolos ausentes | Binários sem tabela de símbolos; código gerado em tempo de execução que o coletor não vê | Endereços em hexadecimal em lugar de nomes |
| Variabilidade | Natureza probabilística, compilação paralela à execução, interação com o escalonador | Itens diferentes no topo em coletas repetidas; discordância entre ferramentas |

**Estado empírico das ferramentas.** Um estudo de 2010 mostrou que quatro profilers de runtime gerenciado discordavam sobre qual método era o mais quente, com o viés de ponto seguro entre as causas. Um estudo de 2023 sobre seis profilers atuais, incluindo os que evitam o ponto seguro, encontrou: em 30 execuções, as ferramentas costumam apontar o mesmo método mais quente, mas isso falha em alguns programas; ferramentas diferentes não concordam no conjunto dos cinco mais quentes; há diferenças de mais de 15 pontos percentuais entre execuções para alguns métodos; sobrecarga média entre 1% e 5,4% conforme a ferramenta, com pior caso de 7,8%. Conclusão prática: o perfil é uma estimativa com erro, e o tamanho do erro depende da aplicação.

**Obtenção de pilhas completas.**

| Método | Custo | Limite |
|---|---|---|
| Ponteiro de quadro | Muito baixo; um relato de operador de frota fala em menos de 1% em geral, com casos de até 10% em microbenchmarks ou em binários muito grandes e pilhas profundas | Exige compilar tudo (aplicação, bibliotecas, runtime) com o ponteiro preservado |
| Informação de depuração para desenrolar | Alto; o autor não o considera prático em servidores ocupados | Exige essa informação instalada, e runtimes com código gerado não a têm |
| Registro de desvios do processador | Baixo | Profundidade de 8 a 32 quadros; frequentemente indisponível em nuvem |
| Desenrolador leve do núcleo do sistema | Baixo | Cobre o núcleo; para o espaço do usuário dependem de formatos novos |
| Amostrador do próprio runtime | Variável | Conhece o runtime, não conhece código nativo, a menos que combine com outro método |

**Símbolos.** Para a pilha virar nomes, o coletor precisa de binários com símbolos (ou de uma cópia com símbolos guardada por identificador de build) e, para código gerado em tempo de execução, de um mapa de símbolos emitido pelo runtime durante a coleta. Em frotas, o binário vai para produção sem símbolos para economizar banda e disco, e a resolução é feita depois, em outro lugar, por identificador do binário.

## Regras

1. **DEVE** usar amostragem como técnica padrão de descoberta e de produção; reservar instrumentação para contar eventos exatos em escopo pequeno. Porque: o custo da amostragem não cresce com o número de chamadas e perturba menos.
2. **DEVE** escolher a frequência de amostragem fora de múltiplos de periodicidades comuns (por exemplo, 99 Hz em vez de 100 Hz). Porque: frequências múltiplas de temporizadores do sistema amostram sempre a mesma fase.
3. **DEVE** verificar que as pilhas estão completas antes de interpretar o perfil: sem quadros desconhecidos no meio e sem torres que terminam em biblioteca de baixo nível. Porque: pilhas quebradas truncam atribuição e invertem conclusões.
4. **DEVE** compilar com ponteiro de quadro preservado (aplicação, bibliotecas e runtime) quando o perfil de produção é requisito. Porque: é o método de menor custo e o que sustenta perfil de tempo fora da CPU, cujos caminhos passam por bibliotecas de baixo nível.
5. **DEVE** manter símbolos recuperáveis por identificador de build e exportar mapa de símbolos de código gerado em tempo de execução. Porque: sem isso o perfil de produção vira endereços.
6. **DEVE**, em runtime gerenciado, usar amostrador que não exige ponto seguro e habilitar o registro de metadados de linha também fora dos pontos seguros. Porque: elimina o viés mais grave e reduz o da última linha, ao custo de memória extra na compilação.
7. **DEVE** estimar a sobrecarga do profiler no sistema real com uma coleta curta antes de habilitá-lo em produção. Porque: os valores publicados variam entre ferramentas, runtimes e cargas.
8. **DEVERIA** repetir a coleta e comparar os primeiros itens antes de investir em mudança cara. Porque: coletas repetidas podem apontar métodos diferentes.
9. **DEVERIA** confrontar duas técnicas ou ferramentas quando a decisão for cara e os perfis forem divergentes. Porque: discordâncias grandes entre ferramentas indicam que ao menos uma atribui mal.
10. **EVITAR** gravar todas as amostras brutas em disco em frequência alta; agregar contagens por pilha na origem. Porque: o volume de escrita adiciona CPU, disco e perda de eventos.
11. **EVITAR** instrumentação por função em código quente e tomar os tempos como se fossem os reais. Porque: as sondas distorcem funções curtas.
12. **EVITAR** confiar no número da linha da última linha da pilha sem verificar inlining e metadados. Porque: o viés residual atribui tempo ao primeiro ponto com metadados.
13. **EVITAR** frequência alta como substituto de coleta mais longa em produção. Porque: o custo sobe com a frequência, enquanto a precisão depende só do número de amostras acumuladas.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Quer saber "onde o tempo vai" em produção | Amostragem a baixa frequência com pilhas completas | Se a pergunta é "quantas vezes", contagem por evento ou instrumentação leve |
| Precisa de contagem exata de chamadas ou eventos em módulo pequeno | Instrumentação limitada ao módulo, desativável | Amostragem com período de coleta maior |
| Runtime gerenciado com compilação adaptativa | Amostrador sem ponto seguro com metadados fora dos pontos seguros | Se só há amostrador com ponto seguro, tratar o resultado como indício e confirmar por outra técnica |
| Pilhas quebradas e binários sob seu controle | Recompilar com ponteiro de quadro | Se não controla o binário, desenrolador por informação de depuração em coleta curta, fora da hora de pico |
| Código gerado em tempo de execução sem nomes | Mapa de símbolos emitido pelo runtime na coleta | Se o runtime não emite, usar o amostrador do próprio runtime |
| Perfil diverge entre execuções | Mais amostras (coleta mais longa) e repetição | Se persiste, suspeitar de compilação adaptativa e comparar após aquecimento |
| Dois profilers discordam | Cruzar com terceiro método (contadores, instrumentação pontual) | Priorizar o que apontou o mesmo trecho no caminho da requisição |

> Nota (posição minoritária): parte dos operadores de frota considera o custo do ponteiro de quadro inaceitável para binários muito grandes e prefere desenroladores por informação de depuração ou dedicados ao núcleo. A posição dominante nas fontes é adotar o ponteiro de quadro, por custo de cerca de 1% e por viabilizar pilhas para todas as ferramentas de observação. Registre a medição própria antes de decidir.

## Checklist

**Ao planejar**

- [ ] A técnica (amostragem, instrumentação, híbrida) está justificada pela pergunta.
- [ ] A frequência não é múltipla de periodicidades do sistema e o custo foi estimado em coleta curta.
- [ ] O build preserva ponteiro de quadro, ou há plano de desenrolamento alternativo.
- [ ] Há símbolos por identificador de build e mapa de símbolos de código gerado.
- [ ] O runtime gerenciado tem amostrador sem ponto seguro configurado.

**Ao revisar**

- [ ] O perfil não tem quadros desconhecidos nas posições relevantes nem torres cortadas.
- [ ] O trecho apontado não depende só de uma linha atribuída ao primeiro ponto com metadados.
- [ ] Houve repetição e os primeiros itens são estáveis; foi checada a divergência entre ferramentas.
- [ ] A sobrecarga medida está dentro do orçamento e foi registrada.
- [ ] O efeito do observador foi considerado: o comportamento sob o coletor é comparável ao sem coletor.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Quase todo o tempo atribuído a uma biblioteca de baixo nível, sem chamadores | Recuperar pilhas (ponteiro de quadro ou desenrolador) |
| Perfil com endereços hexadecimais no topo | Instalar símbolos, exportar mapa do código gerado |
| Perfil que concentra o tempo na primeira linha de um método longo | Habilitar metadados fora dos pontos seguros; verificar inlining |
| Perfil "perfeito" em 100 Hz que nunca vê o tratador de temporizador | Mudar a frequência para valor sem relação com os temporizadores |
| Gravar milhões de eventos brutos por segundo em arquivo | Agregar por pilha no coletor |
| Sondas em todas as funções de um laço quente | Amostrar; instrumentar só a fronteira do módulo |
| Perfil com sobrecarga negativa tratado como "mais rápido com o profiler" | Reconhecer o efeito do observador e comparar com medição sem coletor |
| Decisão baseada em um único profiler que discorda dos demais | Cruzar métodos antes de agir |

## Exemplo agnóstico

```
// Amostrador de CPU: custo proporcional à frequência, não às chamadas
funcao amostrar(duracao, frequencia):                 // frequencia = 99, nao 100
    contagem = mapa<pilha, inteiro>()
    a_cada (1 / frequencia) por duracao:
        para cada thread executando:
            pilha = desenrolar(thread)                // ponteiro de quadro
            se pilha.tem_quadro_desconhecido():
                perdidas += 1                         // metrica de qualidade
            contagem[resolver_simbolos(pilha, id_build)] += 1
    retornar contagem, perdidas

// Qualidade do perfil antes de interpretar
funcao perfil_confiavel(c, perdidas, total):
    erro_pp = 100 * raiz(0.05 * 0.95 / total)         // erro para uma fração de 5%
    retornar perdidas/total < 0.05 e erro_pp < 1.0
```

## Referências

**Livros**

- Brendan Gregg, *BPF Performance Tools: Linux System and Application Observability*, caps. 6 (CPUs), 12 (Languages) e 18 (Tips and Tricks) — https://www.brendangregg.com/bpf-performance-tools-book.html — embasa: existência de cobertura de amostragem, de execução compilada, JIT e interpretada, e de problemas de pilhas e símbolos em produção (página oficial e sumário lidos). Amostra oficial do *Systems Performance*, 2ª ed. (sumário detalhado, prefácio e capítulo 3): https://ptgmedia.pearsoncmg.com/images/9780136820154/samplepages/9780136820154_Sample.pdf — embasa: o prefácio informa que o perf é incluído nos capítulos pela amostragem e pela análise de contadores de hardware, e o sumário lista seções de CPU Profiling e Frequency Sampling.

**Artigos/papers**

- Humphrey Burchell, Octave Larose, Sophie Kaleba, Stefan Marr, *Don't Trust Your Profiler* (MPLR 2023) — https://stefan-marr.de/downloads/mplr23-burchell-et-al-dont-trust-your-profiler.pdf — embasa: efeito do observador, viés de ponto seguro e seu alívio parcial, discordância entre profilers, variação de mais de 15 pontos, sobrecarga de 1% a 5,4% (pior caso 7,8%), sobrecarga negativa. O artigo de 2010 de Mytkowicz et al. (*Evaluating the Accuracy of Java Profilers*, PLDI 2010) é citado aqui apenas conforme relatado nesse estudo de 2023; o texto original não foi aberto.
- Google-Wide Profiling (Ren et al., IEEE Micro, 2010) — https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/36575.pdf — embasa: dificuldade de simbolização, binários sem símbolos em produção, guarda de binários com símbolos por identificador, código gerado em tempo de execução, resolução fora das máquinas.

**Blogs**

- Jean-Philippe Bempel, *It's All Relative* — https://jpbempel.github.io/2022/06/22/debug-non-safepoints.html — embasa: viés residual da última linha, metadados fora dos pontos seguros, inlining atribuído ao chamador, efeito dos laços sem ponto seguro.
- Brendan Gregg, *The Return of the Frame Pointers* — https://www.brendangregg.com/blog/2024-03-17/the-return-of-the-frame-pointers.html — embasa: custo do ponteiro de quadro (menos de 1% em geral, até 10% em casos), alternativas e suas limitações.
- Brendan Gregg, *CPU Flame Graphs* — https://www.brendangregg.com/FlameGraphs/cpuflamegraphs.html — embasa: frequência ímpar, quadros ausentes sem ponteiro de quadro, símbolos de código gerado, pilhas quebradas.
- Stefan Marr, *Don't (blindly) trust your profiler* — https://stefan-marr.de/2023/09/dont-blindly-trust-your-profiler/ — embasa: resultado de 30 execuções, diferenças de mais de 15 pontos percentuais entre execuções e discordância entre as seis ferramentas.

**Sites/guias de referência**

- Brendan Gregg, *Linux perf Examples* — https://www.brendangregg.com/perf.html — embasa: frequência 99 Hz, métodos de desenrolamento e seus limites, custo de gravar amostras brutas, deslize em amostragem por evento, comparação de custo com interceptação de chamadas.
- Manual do gprof (GNU binutils), *Implementation of Profiling* — https://sourceware.org/binutils/docs/gprof/Implementation.html — embasa: técnica híbrida (contagem de arestas instrumentada e amostragem do contador de programa), tempo medido só durante a execução.
