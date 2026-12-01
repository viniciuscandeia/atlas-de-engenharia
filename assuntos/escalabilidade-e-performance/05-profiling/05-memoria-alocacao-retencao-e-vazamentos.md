---
assunto: escalabilidade-e-performance
topico: 05-profiling/05-memoria-alocacao-retencao-e-vazamentos
resumo: Perfis de alocação e de memória retida, diferença entre taxa de alocação e crescimento de heap, como achar vazamentos e excesso de alocação, e o custo de cada técnica de rastreamento.
quando_ler: ao ver memória residente crescendo, pausas ou CPU alta em coleta de lixo, alta taxa de alocação ou ao planejar a investigação de um suspeito de vazamento
relacionados: [escalabilidade-e-performance/05-profiling/01-escolha-do-perfil-e-fluxo-de-trabalho, escalabilidade-e-performance/05-profiling/02-amostragem-instrumentacao-vieses-e-pilhas, escalabilidade-e-performance/05-profiling/03-flame-graphs-leitura-e-variacoes, escalabilidade-e-performance/08-eficiencia-de-processamento-e-memoria, escalabilidade-e-performance/26-antipadroes-e-limites-de-escalabilidade, concorrencia-e-estado, observabilidade-e-operacao, custo-e-eficiencia]
---
# Memória: alocação, retenção e vazamentos

## Conceitos

**Duas perguntas diferentes.**

| Pergunta | Grandeza | Sintoma | Ação típica |
|---|---|---|---|
| Quem aloca mais? | Bytes ou objetos alocados desde o início (inclui o que já virou lixo) | CPU alta em alocador ou em coleta de lixo, pausas, muita pressão de memória | Reduzir a taxa de alocação |
| Quem segura mais? | Bytes vivos (retidos) no instante do perfil | Memória residente crescendo, falta de memória, coleta demorada com heap grande | Reduzir retenção, corrigir vazamento |

**Custo de coleta de lixo e taxa de alocação.** Em coletores por rastreamento, o custo por ciclo cresce com o heap vivo (marcação e varredura), e a frequência de ciclos cresce com a taxa de alocação dividida pela folga de heap permitida. Quando se compõem as duas relações em regime estável, o heap vivo quase se cancela: o custo total de coleta fica proporcional à taxa de alocação, dividida pelo fator de folga do heap, vezes o custo por byte. Em exemplo numérico de um guia de runtime, 10 MiB/s de alocação com 10 MiB vivos dá cerca de 10% de CPU em coleta com heap total de 20 MiB; dobrar a folga reduz a CPU à metade (cerca de 5%) e eleva o heap total para 30 MiB. É modelo simplificado, mas explica por que reduzir alocação costuma ser a otimização de maior retorno nesses runtimes.

**Como o perfil de memória é construído.**

- Perfis de alocação são **amostrados por bytes**: em média, uma alocação a cada N bytes (por exemplo, a cada meio megabyte) é registrada com a pilha. Os totais por pilha são estimativas. Pilhas de alocações pequenas e frequentes aparecem com precisão menor em coletas curtas.
- O perfil de memória retida reflete o estado da **última coleta de lixo concluída** e omite alocações recentes para não enviesar em direção ao que ainda é lixo. Sem nenhuma coleta, mostra tudo.
- Um mesmo perfil costuma oferecer quatro vistas: bytes e objetos, cada uma em uso (retidos) ou alocados desde o início. A vista de contagem de objetos pode divergir da de bytes: em um exemplo, a maior parte das alocações vinha de um caminho de código e a maior parte dos bytes, de outro.
- Alocadores de memória registram memória virtual, não residente. As duas costumam correlacionar fortemente, mas não são idênticas: a memória só ocupa espaço físico quando é tocada.

**Despejo do grafo de objetos.** Instantâneo de todos os objetos alcançáveis, das referências entre eles e das raízes. Tamanho retido de um objeto é o que seria liberado se ele (e tudo que só ele mantém vivo) deixasse de ser alcançável; objeto alcançado por dois caminhos independentes não entra no tamanho retido de nenhum deles. A árvore de dominância agrupa os objetos em subárvores que são liberadas juntas, ordenadas por tamanho retido, e o caminho mais curto a partir de uma raiz mostra o detentor típico (um campo estático, uma lista de cache). É instantâneo, não gravação: não diz qual código alocou nem nada sobre tempo. Comparar um despejo de linha de base com outro após o uso mostra o que se acumula. Cobre só o heap gerenciado; alocações nativas pedem outro perfil.

**Vazamento e crescimento.** Crescimento de memória pode ser vazamento (memória que o programa deixou de poder usar mas ainda referencia ou ainda não liberou), configuração (cache ou fila sem limite), carga (mais dados legítimos) ou fragmentação. Os perfis mostram onde a memória foi alocada, não por que ela segue retida; separar vazamento de crescimento exige análise adicional.

**Técnicas de coleta e custo.**

| Técnica | O que mostra | Custo reportado |
|---|---|---|
| Rastrear todas as chamadas do alocador, com pilha | Máximo detalhe de alocação e liberação | Alto: um programa de scripts rodou 4 vezes mais lento e um servidor de banco perdeu 33% de vazão em medições do autor; só para coletas curtas fora de produção |
| Amostragem de alocações por bytes (embutida no runtime) | Alocação e retenção estimadas por pilha | Baixo; é o método padrão em runtimes que o oferecem |
| Rastrear a expansão do heap (chamadas raras de crescimento) | Caminhos que ampliam o heap | Baixo; cada caminho pode ser crescimento real, vazamento ou ruído do alocador |
| Rastrear mapeamentos de memória | Caminhos que reservam memória; atenção, pois a liberação também ocorre | Baixo, mas inundado por processos curtos |
| Rastrear falhas de página | Caminhos que passam a ocupar memória física | Baixo, porque as faltas de página são relativamente raras |
| Despejo do grafo de objetos (heap dump) | Instantâneo das referências entre objetos: tamanho retido, árvore de dominância, caminho mais curto a partir de uma raiz | Pausa e arquivo grande; não mostra quem alocou, nem tempo |

## Regras

1. **DEVE** distinguir "taxa de alocação" de "memória retida" antes de escolher o perfil. Porque: a primeira indica custo de CPU e pausas, e a segunda indica ocupação e vazamento; o remédio é diferente.
2. **DEVE** investigar vazamento com dois ou mais perfis de memória retida separados no tempo, coletados após coleta de lixo, e comparar a diferença. Porque: um instantâneo único não distingue retenção estável de crescimento.
3. **DEVE** confirmar que o crescimento é contínuo (não um plateau após aquecimento de cache ou de pool). Porque: plateaus são capacidade, não vazamento.
4. **DEVE** usar a vista em bytes para ocupação e a vista em objetos para pressão do alocador, olhando as duas. Porque: bytes e contagens apontam caminhos diferentes.
5. **DEVE** comparar com uma instância saudável ou com uma versão anterior que não cresce, quando existir. Porque: a diferença de caminhos é um sinal direto.
6. **DEVE** manter linha de base periódica (por exemplo, perfil diário em produção) de memória retida e de alocação. Porque: permite datar o início de um caminho que passou a crescer.
7. **DEVERIA** preferir técnicas de custo baixo (amostragem por bytes, expansão do heap, faltas de página) em produção e reservar o rastreamento de cada alocação para ambientes de teste e coletas curtas. Porque: o rastreamento integral custa de quatro vezes em tempo a um terço da vazão.
8. **DEVERIA** reduzir alocação nos trechos quentes pelo perfil de alocação: reaproveitar buffers, pré-dimensionar coleções, evitar estruturas intermediárias, manter valores na pilha quando a linguagem permite (análise de escape). Porque: custo de coleta é proporcional à taxa de alocação.
9. **DEVERIA** observar a fração de CPU gasta no alocador e em assistência de coleta; valores acima de cerca de 15% e 5% foram usados por um guia de runtime como sinais de alocação intensa e de aplicação mais rápida que o coletor. São heurísticas de um runtime, não limites universais. Porque: dão um critério inicial para agir.
10. **DEVERIA** complementar com despejo de grafo de objetos quando o perfil por local de alocação não explica por que a memória segue retida: ordenar por tamanho retido, agrupar por tipo quando nenhum objeto sozinho domina, procurar pontos de acúmulo (um pai que retém muitos filhos pequenos) e seguir o caminho mais curto a partir de uma raiz para achar quem segura. Porque: o perfil mostra onde alocou, não quem referencia; o despejo mostra quem referencia, mas não quem alocou.
11. **EVITAR** concluir "vazamento" por memória residente alta no pico. Porque: o coletor retém memória livre para reutilização e o sistema operacional não a recupera de imediato.
12. **EVITAR** rastrear cada alocação em produção para "achar o vazamento". Porque: o custo é inaceitável além de coletas muito curtas.
13. **EVITAR** reduzir alocação em trechos frios ou de baixo valor. Porque: o ganho é proporcional à fração de alocação do trecho.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Memória residente cresce sem estabilizar | Dois perfis de memória retida separados no tempo e a diferença | Se estabiliza, tratar como capacidade (limitar cache e pool) |
| CPU alta no alocador ou em coleta | Perfil de alocação (bytes e objetos) e reduzir taxa | Se o heap vivo é muito grande e a coleta é longa, reduzir retenção |
| Crescimento sem ferramenta de perfil no runtime | Rastrear expansão do heap ou faltas de página (custo baixo) | Se só rastreamento de alocador integral está disponível, coleta curta em ambiente de teste |
| Memória do processo cresce, o heap do runtime não | Investigar memória fora do heap (código nativo, buffers de sistema, fragmentação) | Se cresce o heap, perfil de retenção |
| Suspeita de vazamento e perfil por alocação não basta | Despejo de grafo de objetos para o caminho de retenção | Se o despejo é caro, repetir os perfis com janela maior |
| Quer datar o início do problema | Perfis diários e comparação com a linha de base | Se não há linha de base, comparar com uma instância saudável |
| Carga aumentou e a memória acompanha | Dimensionar capacidade e custo ([custo-e-eficiencia](../../custo-e-eficiencia/)) | Se a memória cresce sem carga, vazamento |

> Nota: a fonte sobre memória adverte que, ao rastrear só a expansão do heap ou as falhas de página, cada caminho apontado pode ser crescimento legítimo, vazamento, efeito inocente ou atividade assíncrona do alocador. Use esses métodos de baixo custo para listar candidatos e confirme com a diferença de perfis de retenção ou com análise de retenção.

## Checklist

**Ao planejar**

- [ ] O sintoma foi classificado: taxa de alocação ou retenção.
- [ ] Há perfil de retenção e de alocação disponíveis em produção a custo baixo.
- [ ] A coleta de perfis de retenção ocorre após ciclos de coleta de lixo.
- [ ] Existe linha de base periódica e instância saudável para comparação.
- [ ] Rastreamento integral do alocador está limitado a ambiente de teste.

**Ao revisar**

- [ ] Foram comparados ao menos dois perfis separados no tempo.
- [ ] O crescimento é contínuo e não um aquecimento de cache.
- [ ] Bytes e objetos foram vistos; o caminho apontado é o de maior retenção em bytes.
- [ ] A redução de alocação mirou trechos de alta fração, e o ganho foi medido (CPU em coleta, pausas).
- [ ] Limites de cache, fila e pool foram verificados antes de declarar vazamento.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Memória sobe até 80% do limite, vazamento" sem série temporal | Verificar se estabiliza e comparar perfis de retenção |
| Rastreamento de cada alocação em produção | Amostragem por bytes ou expansão do heap |
| Um único perfil de retenção usado para afirmar vazamento | Dois perfis separados no tempo e a diferença |
| Otimização de alocação em função que não está no perfil de alocação | Mirar os maiores caminhos em bytes e em objetos |
| Contagem de objetos usada para achar o que ocupa memória | Usar bytes; olhar contagem só para pressão do alocador |
| Cache sem limite nem política de saída | Limitar capacidade e definir saída |
| Coleção global acumulando entradas por requisição | Escopo de vida limitado, remoção explícita |
| Perfil de retenção coletado logo após picos de alocação, sem coleta | Aguardar coleta ou considerar o estado da última coleta |

## Exemplo agnóstico

```
// Detecção de vazamento por diferença entre perfis de retenção
funcao candidatos_a_vazamento(perfis, intervalo, minimo_crescimento):
    // perfis[i] = mapa<pilha_de_alocacao, bytes_retidos>, coletados após coleta de lixo
    crescimento = {}
    para pilha em chaves(perfis.ultimo):
        serie = [p.obter(pilha, 0) para p em perfis]
        se monotona_crescente(serie) e (serie.ultimo - serie.primeiro) > minimo_crescimento:
            crescimento[pilha] = serie.ultimo - serie.primeiro
    retornar ordenar_por_valor_decrescente(crescimento)

// Excesso de alocação: custo proporcional à taxa
funcao custo_de_coleta(taxa_alocacao, folga_heap, custo_por_byte):
    retornar taxa_alocacao / folga_heap * custo_por_byte   // heap vivo se cancela no regime estável

// Ação: reaproveitar buffer em trecho quente
antes:  para cada requisicao: buffer = novo_buffer(64_KiB); processar(buffer)
depois: buffer = obter_de_pool(); processar(buffer); devolver(buffer)   // medir o efeito em CPU de coleta
```

## Referências

**Livros**

- Brendan Gregg, *Systems Performance: Enterprise and the Cloud*, 2ª ed., cap. 7 (Memory) — https://www.brendangregg.com/systems-performance-2nd-edition-book.html — embasa: existência de capítulo dedicado a memória e a técnicas de análise (apenas a página oficial e o sumário foram lidos). Amostra oficial da editora: https://ptgmedia.pearsoncmg.com/images/9780136820154/samplepages/9780136820154_Sample.pdf — embasa: o índice remissivo lista flame graphs de bytes de alocação e de falhas de página.
- Brendan Gregg, *BPF Performance Tools*, cap. 7 (Memory) — https://www.brendangregg.com/bpf-performance-tools-book.html — embasa: existência de ferramentas de rastreamento de memória; apenas a página oficial e o sumário foram lidos.

**Artigos/papers**

- Google-Wide Profiling (Ren et al., IEEE Micro, 2010) — https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/36575.pdf — embasa: coleta contínua de perfis de alocação de heap por processo, junto com CPU e contenção, e uso de perfis para comparação ao longo do tempo.

**Blogs**

- Brendan Gregg, *Memory Flame Graphs* (Memory Leak and Growth Flame Graphs) — https://www.brendangregg.com/FlameGraphs/memoryflamegraphs.html — embasa: quatro técnicas de rastreamento e seu custo (4 vezes mais lento, perda de 33% de vazão), memória virtual contra residente, bytes contra contagem, comparação com instância saudável, linhas de base diárias.
- Equipe da linguagem Go, *Profiling Go Programs* — https://go.dev/blog/pprof — embasa: amostragem de alocação por bytes (uma a cada cerca de meio megabyte), vistas de objetos e bytes, laço de reduzir alocações e medir.

**Sites/guias de referência**

- Eclipse Memory Analyzer, *Finding a Memory Leak* — https://help.eclipse.org/latest/topic/org.eclipse.mat.ui.help/reference/findingmemoryleak.html — embasa: roteiro de análise (visão geral, grandes blocos, conteúdo, quem os mantém vivos), árvore de dominância ordenada por tamanho retido, agrupamento por tipo, pontos de acúmulo, caminhos até as raízes.
- Perfetto, *Heap Dump Explorer* — https://perfetto.dev/docs/visualization/heap-dump-explorer — embasa: tamanho retido, árvore de dominância, caminho mais curto a partir de uma raiz, despejo como instantâneo sem sítio de alocação, contra perfil de alocação.
- Guia do coletor de lixo da linguagem Go — https://go.dev/doc/gc-guide — embasa: relação entre taxa de alocação, folga de heap e custo de coleta, exemplo numérico, heurísticas de 15% e 5%, análise de escape.
- Documentação do pacote de perfis da linguagem Go (`runtime/pprof`) — https://pkg.go.dev/runtime/pprof — embasa: perfil de heap refletindo a última coleta concluída, vistas em uso e alocadas, perfil de alocações desde o início.
