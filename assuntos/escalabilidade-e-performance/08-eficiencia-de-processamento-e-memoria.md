---
assunto: "escalabilidade-e-performance"
topico: "eficiencia-de-processamento-e-memoria"
resumo: "Técnicas guiadas por medição para reduzir CPU e memória de uma instância: algoritmo e estrutura de dados, localidade, alocações e coleta de lixo, cópia e serialização, fluxo × carga integral, memoização, aquecimento e limites do ambiente."
quando_ler: "ao otimizar uso de CPU ou memória de um serviço, ao investigar pausas, picos de memória ou estrangulamento de CPU, ao escolher estrutura de dados para caminho quente, ao processar volumes grandes de dados em uma instância"
relacionados: [escalabilidade-e-performance/01-fundamentos-de-desempenho-e-escalabilidade, escalabilidade-e-performance/02-latencia-percentis-e-cauda, escalabilidade-e-performance/04-metodologias-de-analise-de-desempenho, escalabilidade-e-performance/05-profiling, escalabilidade-e-performance/06-benchmarking-e-medicao-de-desempenho, escalabilidade-e-performance/09-desempenho-de-rede-e-comunicacao, escalabilidade-e-performance/10-reducao-de-trabalho-no-caminho-da-requisicao, escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache, escalabilidade-e-performance/23-elasticidade-e-autoscaling, escalabilidade-e-performance/26-antipadroes-e-limites-de-escalabilidade]
---
# Eficiência de processamento e memória no processo

## Conceitos

**Escopo.** Este tópico trata do custo de CPU e de memória de *uma instância* (um processo). Reduzir esse custo aumenta a vazão por instância, derruba a latência de cauda causada por pausas e adia a necessidade de escalar horizontalmente. Onde medir fica em [05-profiling](./05-profiling/INDICE.md) e [06-benchmarking](./06-benchmarking-e-medicao-de-desempenho.md); a metodologia de achar o gargalo fica em [04-metodologias](./04-metodologias-de-analise-de-desempenho.md). Modelos de concorrência e pools de threads ficam em [concorrência e estado](../concorrencia-e-estado/); consultas e pool de conexões em [banco de dados](../banco-de-dados/INDICE.md); renderização no cliente em [arquitetura de clientes](../arquitetura-de-clientes/); escolha de modelo de computação e configuração de runtime em [infraestrutura e runtime](../infraestrutura-e-runtime/); custo de rede em [09-desempenho-de-rede-e-comunicacao](./09-desempenho-de-rede-e-comunicacao.md).

**Medição primeiro.** A maior parte do tempo de um programa se concentra em uma pequena fração do código. Otimizar o restante gasta esforço, adiciona complexidade e raramente move a métrica. A otimização legítima começa com um perfil, ataca o trecho dominante e termina com uma nova medição que confirma o ganho. Estimar antes (conta de guardanapo com ordens de grandeza) evita medir o que já se sabe que não importa.

**Hierarquia de memória.** A CPU é ordens de grandeza mais rápida que a memória principal. Para esconder a diferença, existem níveis de cache. Ordens de grandeza típicas de hardware recente (variam por modelo; confirme no alvo):

| Nível | Custo aproximado |
|---|---|
| Registrador | ≤ 1 ciclo |
| Cache L1 | 3 a 4 ciclos (~1 ns) |
| Cache L2 | 12 a 14 ciclos |
| Cache L3 | ~40 ciclos |
| Memória principal | 60 a 100 ns (centenas de ciclos) |

Um acesso que falha em todos os caches equivale ao tempo de executar centenas de instruções. Por isso a **contagem de instruções é um mau preditor de tempo** quando o programa é limitado por memória.

**Linha de cache.** A memória trafega em blocos de tamanho fixo (tipicamente 64 bytes). Tocar um byte traz a linha inteira. Dois efeitos decorrem disso: (1) **localidade espacial**: dados vizinhos acessados juntos são quase de graça; (2) **desperdício**: um nó que usa 16 dos 64 bytes da linha desperdiça 75% da largura de banda de memória que consumiu. A **localidade temporal** é o reuso de dados recentes antes que sejam expulsos.

**Prefetch (pré-busca).** O hardware detecta acessos sequenciais ou com passo regular e traz linhas antes do uso. Acesso aleatório ou por ponteiro derrota o prefetch: cada salto paga a latência completa e, ainda por cima, a busca pode trazer linhas inúteis. Medições clássicas mostram a mesma varredura custando em torno de 9 ciclos por elemento quando sequencial contra mais de 200 quando aleatória, num conjunto de trabalho maior que o cache.

**Simpatia mecânica (mechanical sympathy).** Projetar estruturas e laços conhecendo como o hardware busca, armazena e sincroniza dados. Consequências práticas: preferir memória contígua, agrupar campos usados juntos, separar campos quentes dos frios, evitar compartilhar linhas de cache entre threads que escrevem (falso compartilhamento) e reduzir indireções.

**Complexidade algorítmica × constante.** O algoritmo domina quando o tamanho de entrada cresce e o expoente muda (de O(n²) para O(n log n)). Para `n` pequeno, ou quando o trabalho dominante é E/S, a constante e a localidade dominam: uma busca linear em vetor contíguo pequeno vence uma árvore ou tabela dispersa porque faz menos saltos e usa o prefetch.

**Alocação e coleta de lixo.** Em runtimes com coleta automática, alocar no caminho rápido é barato (avanço de ponteiro em um buffer local da thread, da ordem de dezena de instruções). O custo real aparece depois: a **frequência de coletas é proporcional à taxa de alocação**. Cada coleta custa CPU (proporcional ao conjunto vivo), pode pausar a aplicação e polui caches. Modelo de custo:

- Memória usada ≈ conjunto vivo + dados novos alocados desde a última coleta.
- CPU por ciclo ≈ custo fixo pequeno + custo proporcional ao conjunto vivo.
- Mais folga de memória significa menos ciclos e menos CPU. Dobrar a folga aproximadamente dobra o excedente de memória e reduz à metade o CPU de coleta. É a troca fundamental **memória × CPU**.

**Vazão × pausa × footprint.** Coletores otimizam três objetivos que se contrapõem: vazão total (menor fração de tempo em coleta), latência (pausas curtas) e footprint (memória). Coletores paralelos que param o mundo costumam maximizar vazão com pausas longas; coletores concorrentes encurtam pausas ao custo de trabalho extra de fundo e barreiras na aplicação. Coletores geracionais exploram a **hipótese geracional fraca** (a maioria dos objetos morre jovem): coletas da geração jovem são baratas se pouco sobrevive. Efeito colateral: o custo de uma coleta jovem cresce com o tamanho da geração velha, que precisa ser varrida em busca de referências para a jovem.

**Compilação e aquecimento.** Runtimes com compilação em tempo de execução começam interpretando, coletam perfil e compilam o código quente. Nos primeiros segundos ou minutos, latência e CPU são piores e dados de teste mentem. Otimizações especulativas podem ser desfeitas (desotimização) quando uma suposição falha, por exemplo quando um ponto de chamada deixa de ser monomórfico.

**Cópia e serialização.** Serializar, desserializar, comprimir e copiar buffers consomem CPU, memória e largura de banda, e geram lixo. Em muitos serviços de negócio, parsing e cópias de payloads dominam o perfil de CPU. Ler apenas os campos necessários, em vez de materializar o documento inteiro, pode render ordens de grandeza (relatos públicos de filtros que leem só um campo mostram ganhos de dezenas de vezes sobre bibliotecas que constroem a árvore completa).

**Fluxo × carga integral.** Carregar todo o dado em memória custa memória proporcional à entrada, pressiona a coleta de lixo e pode derrubar o processo. Processar em fluxo (blocos de tamanho fixo, com contrapressão) mantém a memória aproximadamente constante. A **contrapressão** faz o produtor parar quando o consumidor não acompanha; sem ela, o buffer cresce sem limite. Em um experimento público de compressão de arquivo grande, o pico de memória residente foi de ~88 MB com contrapressão contra ~1,5 GB sem ela.

**Avaliação preguiçosa e memoização local.** Preguiçosa: adiar o cálculo até que o resultado seja necessário, evitando trabalho descartado. Memoização: guardar resultado de função pura para entradas repetidas. Local (por requisição ou por processo) evita a complexidade de cache compartilhado; para cache entre instâncias veja [15-fundamentos-e-camadas-de-cache](./15-fundamentos-e-camadas-de-cache.md).

**Limites do ambiente.** O ambiente de execução (contêiner, orquestrador) impõe limites que distorcem o desempenho observado:

- **Cota de CPU.** O processo recebe uma cota de tempo de CPU por período de contabilização (por exemplo, 100 ms). Threads paralelas consomem a cota várias vezes mais rápido que o relógio; ao esgotá-la, **todas as threads param até o próximo período**. O sintoma é latência de cauda com picos regulares, com a CPU *média* aparentemente baixa. Períodos menores dão latência mais consistente e menos rajada; maiores permitem rajadas. Contadores de períodos estrangulados e tempo estrangulado são o sinal direto.
- **Limite de memória.** Ao atingir o teto rígido sem poder recuperar memória, o processo é encerrado à força. Existe também um limiar brando que não mata, mas **estrangula e força recuperação intensa**, com efeito de latência. A memória contabilizada inclui cache de arquivos, buffers de sockets e estruturas do núcleo, não só a pilha do runtime.
- **Número de CPUs visível.** Runtimes dimensionam paralelismo e threads de coleta pelo número de CPUs que enxergam. Se enxergam as do hospedeiro e não a cota, criam paralelismo excessivo e se estrangulam.
- **Espiral de coleta.** Com limite de memória próximo do conjunto vivo, o coletor roda quase continuamente e o programa avança pouco. Um limite brando cuja coleta é limitada a uma fração da CPU evita travar, ao custo de estourar o limite; um limite muito baixo degrada em vez de falhar rápido.

## Regras

1. **DEVE** medir antes de otimizar e remedir depois. Perfile CPU, alocações e memória sob carga representativa; só trate trechos que o perfil mostra dominantes. Porque: a maior parte do código não afeta a métrica e otimização sem medição só adiciona complexidade.
2. **DEVE** estimar ordem de grandeza antes de implementar (tamanho dos dados × passes × custo por acesso). Porque: elimina de antemão designs inviáveis e evita microbenchmarks sem propósito.
3. **DEVE** começar pelo algoritmo e pela estrutura de dados quando o perfil mostrar crescimento super-linear com a entrada. Porque: mudar a classe de complexidade supera qualquer ajuste de constante.
4. **DEVE** definir o critério de sucesso (métrica primária, limiar de ganho, intervalo de observação) *antes* de olhar os resultados. Porque: escolher a análise depois de ver os dados infla falsos positivos.
5. **DEVE** tratar um ganho pequeno que acrescenta complexidade como não aprovado, a menos que as barras de erro excluam zero. Porque: a complexidade tem custo permanente de manutenção.
6. **DEVE** fazer uma troca de cada vez (uma mudança isolada por medição). Porque: mudanças combinadas impedem atribuir causa.
7. **DEVE** comparar microbenchmarks com dados "quentes" (residentes em cache) e "frios" (maiores que o cache). Porque: o mesmo código pode custar 15 vezes mais com cache frio, e produção quase sempre é fria.
8. **DEVERIA** preferir estruturas contíguas (vetores, tabelas de endereçamento aberto) a estruturas de nós ligados em caminhos quentes. Porque: cada ponteiro seguido é um possível acesso a memória principal e derrota o prefetch.
9. **DEVERIA** corrigir a estrutura de dados antes de trocar o alocador ou usar arenas. Porque: arenas ajudam depois que a estrutura já é eficiente, não antes.
10. **DEVERIA** compactar dados quentes: remover preenchimento e campos não usados, usar tipos estreitos quando a faixa de valores permite e separar campos quentes de frios. Porque: mais dados úteis por linha de cache reduz a largura de banda de memória consumida.
11. **DEVERIA** usar disposição em colunas (estrutura de vetores) quando o laço percorre poucos campos de muitos registros. Porque: cada linha de cache buscada passa a conter só dados usados.
12. **DEVERIA** pré-dimensionar coleções quando o tamanho final é conhecido e iterar por referência em vez de copiar elementos. Porque: evita realocações e cópias repetidas.
13. **DEVERIA** preferir objetos locais de vida curta e armazenamento em linha para coleções pequenas a alocações individuais. Porque: reduz alocações, pressão sobre o coletor e saltos de ponteiro.
14. **DEVERIA** reduzir a *taxa de alocação* nos poucos pontos que o perfil de alocação aponta como dominantes, antes de ajustar o coletor. Porque: a frequência de coletas é proporcional à taxa de alocação; menos lixo ajuda vazão e latência juntos.
15. **DEVERIA** ajustar o coletor só depois de reduzir alocação, e somente com métricas de pausa em histograma (percentis), não média. Porque: ajustes de coletor sem medição de cauda costumam falhar sem aviso; veja [02-latencia-percentis-e-cauda](./02-latencia-percentis-e-cauda.md).
16. **DEVERIA** dimensionar a memória com folga sobre o conjunto vivo (da ordem de 2 a 3 vezes, validada por medição) quando latência importa. Porque: menos ciclos de coleta por segundo e menos pausas.
17. **DEVERIA** processar em fluxo, com blocos limitados e contrapressão, qualquer entrada cujo tamanho não seja limitado e pequeno. Porque: memória constante é a única garantia contra o estouro por entrada grande.
18. **DEVERIA** ler e materializar só os campos necessários de formatos serializados, e evitar passes duplos de serialização e cópias intermediárias de buffers. Porque: parsing e cópia dominam o CPU de muitos serviços de negócio.
19. **DEVERIA** aquecer a instância (e excluir o aquecimento das medições de regime) antes de receber tráfego de produção. Porque: código ainda não compilado e caches frios inflam a latência inicial e distorcem benchmarks.
20. **DEVERIA** configurar o runtime com os limites reais do ambiente (CPUs da cota, teto de memória com folga para memória fora da pilha gerenciada) e monitorar estrangulamento e eventos de memória. Porque: valores do hospedeiro causam paralelismo excessivo e encerramento por falta de memória.
21. **DEVERIA** dimensionar threads e coleta de lixo pela cota de CPU e não pelo número de núcleos do hospedeiro. Porque: a cota, não o número de núcleos, determina quando o processo é estrangulado.
22. **EVITAR** reutilizar objetos e buffers (pools) por reflexo. Quando indicado pelo perfil, garanta posse exclusiva, limpe o conteúdo ao devolver e limite o tamanho. Porque: reuso causa vazamento de dados entre requisições, uso após devolução e, em coletores geracionais, pode custar mais por manter objetos velhos apontando para novos.
23. **EVITAR** carregar coleções ilimitadas inteiras em memória (listas de resultados, corpos de requisição, arquivos). Porque: memória proporcional à entrada é falha de disponibilidade em potencial.
24. **EVITAR** memoização sem limite de tamanho e sem política de saída. Porque: vira vazamento de memória lento e invisível.
25. **EVITAR** otimizações de baixo nível (instruções vetoriais manuais, alinhamento à mão, evitar chamadas virtuais, ajuste fino de flags do coletor) em código de negócio sem perfil que as justifique. Porque: o ganho é pequeno diante do custo de E/S e de rede, e degrada a legibilidade e a portabilidade.
26. **EVITAR** finalizadores e liberação de recursos não relacionados à memória dependentes do coletor. Porque: o momento da execução é imprevisível; use fechamento explícito.
27. **EVITAR** medir CPU média para concluir que não há estrangulamento. Porque: a cota pode se esgotar em poucos milissegundos de cada período e a média esconde.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O tempo cresce mais que linear com a entrada | Troque algoritmo ou estrutura (índice, ordenação, tabela de dispersão, estrutura de busca apropriada) | Otimize a constante só se o perfil apontar o trecho |
| `n` pequeno e dados contíguos | Busca linear em vetor ou tabela de endereçamento aberto | Estrutura de nós só se inserção/remoção no meio for dominante e medida |
| Laço lê poucos campos de muitos registros | Disposição em colunas, campos quentes separados dos frios | Mantenha registros; priorize clareza |
| Perfil mostra alta taxa de alocação em poucos pontos | Remover alocação (objetos locais, armazenamento em linha, pré-dimensionamento, reuso de estruturas locais da requisição) | Não mexa; ajuste o coletor só se as pausas forem o problema medido |
| Pausas do coletor violam o orçamento de latência (veja [07-orcamento-de-latencia](./07-orcamento-de-latencia.md)) | Reduzir alocação, aumentar folga de memória, escolher coletor concorrente de baixa pausa | Se a vazão é o objetivo (lote, sem usuário esperando), coletor de alta vazão com pausas longas |
| Uso de memória alto, latência aceitável | Reduzir folga e aceitar mais CPU de coleta | Mantenha a folga |
| Entrada ilimitada ou maior que ~10% da memória disponível | Processar em fluxo com contrapressão e blocos limitados | Carga integral só se a entrada tiver teto pequeno validado na borda |
| Operação precisa de visão global (ordenar tudo, agregar por chave de alta cardinalidade) | Algoritmo externo (partições em disco, agregação por faixas) ou delegar ao armazenamento | Em memória, com teto explícito e rejeição acima dele |
| Resultado de função pura é recalculado com as mesmas entradas | Memoização local com tamanho máximo e política de saída | Cache compartilhado só se várias instâncias repetem o cálculo (veja [15-fundamentos-e-camadas-de-cache](./15-fundamentos-e-camadas-de-cache.md)) |
| Cálculo caro nem sempre é usado | Avaliação preguiçosa | Calcule direto se quase sempre usado |
| Pool de objetos parece atraente | Medir alocação e coleta antes e depois; usar só se o ganho for claro e o objeto caro de criar | Alocar e deixar o coletor recuperar |
| Latência tem picos periódicos com CPU média baixa | Verificar contadores de estrangulamento; aumentar cota, reduzir threads paralelas ou encurtar o período | Investigar pausas de coleta e E/S |
| Processo é encerrado sem erro de aplicação | Verificar teto de memória do ambiente vs. memória total contabilizada (inclui cache de arquivos e buffers) | Procurar vazamento no próprio runtime |
| Latência alta só nos primeiros minutos | Aquecimento antes de entrar no balanceador; excluir da medição | Se persiste, é gargalo real |
| Serialização domina o perfil de CPU | Ler só campos necessários, formato binário compacto, evitar conversões duplas | Mantenha o formato legível se a interoperabilidade pesa mais e o custo é aceitável |
| Instância atinge limite mesmo após otimizar | Escalar (veja [11-escala-vertical-e-horizontal](./11-escala-vertical-e-horizontal.md)) | Continue otimizando só o que o perfil mostrar |

> Nota (posição minoritária): reuso de objetos e buffers. A orientação dominante é reduzir alocações em caminhos quentes medidos, e isso inclui reuso de buffers. Uma posição minoritária, de especialistas em runtimes com coleta geracional madura, é que alocar e descartar objetos curtos frequentemente supera pools, porque alocação é barata e o reuso pode manter objetos velhos referenciando novos, encarecendo coletas. Conciliação: decida por medição no seu runtime; pools valem para objetos caros (buffers grandes, conexões, estruturas de inicialização cara), não para objetos pequenos.

> Nota (posição minoritária): ajuste de layout de ponteiros para o coletor (agrupar ponteiros no início das estruturas, índices em vez de ponteiros). Guias de runtimes o descrevem como válido, mas alertam que prejudica a legibilidade e pode não resistir a versões futuras. Adote só com perfil de varredura do coletor que o justifique.

> Nota (contrapeso a "resolver com mais hardware", lei de Wirth): a observação de que "o software está ficando mais lento mais rápido do que o hardware está ficando mais veloz" é associada a *A Plea for Lean Software* (Niklaus Wirth, IEEE Computer, 1995), que a credita a Martin Reiser; Wirth aponta como causas o hardware cada vez mais rápido e clientes que não distinguem o essencial do dispensável, e propõe método disciplinado e retorno ao essencial. O atlas só abriu uma fonte (a Wikipédia); o artigo original não foi aberto de fonte oficial. É **tendência observada, não lei**: a própria fonte a trata como regra empírica, sem dados quantitativos, e variantes com taxa fixa por 18 meses são informais. Uso aqui: antes de comprar capacidade, medir onde o tempo e a memória vão ([04](./04-metodologias-de-analise-de-desempenho.md), [06](./06-benchmarking-e-medicao-de-desempenho.md)); hardware adicional compra tempo, não elimina o trabalho desnecessário.

## Checklist

**Ao planejar**

- [ ] Há métrica primária definida (CPU por requisição, pico de memória, percentil de latência) e limiar de sucesso antes de começar.
- [ ] Há estimativa de ordem de grandeza (dados × passes × custo de acesso) para o caminho candidato.
- [ ] O tamanho máximo de cada entrada, resultado e coleção em memória está definido e validado na borda.
- [ ] Entradas sem teto estão desenhadas como fluxo com contrapressão.
- [ ] Os limites reais do ambiente (CPUs da cota, memória, período de estrangulamento) estão documentados e configurados no runtime.
- [ ] O orçamento de latência de pausa foi derivado do orçamento de latência do serviço.
- [ ] O plano de aquecimento antes de receber tráfego existe, quando o runtime compila em execução.
- [ ] O perfil de produção ou de carga representativa está disponível (CPU, alocação, memória), não só testes unitários.

**Ao revisar**

- [ ] A otimização cita o perfil que a motivou e a medição posterior (antes × depois, com intervalo).
- [ ] A medição inclui dados frios e valores de cauda, não só média e caso quente.
- [ ] Nenhuma coleção ilimitada, corpo de requisição ou arquivo é lido inteiro em memória.
- [ ] Laços quentes não alocam por iteração, não copiam elementos sem necessidade e pré-dimensionam coleções.
- [ ] Pools e caches locais têm tamanho máximo, política de saída e limpeza ao reutilizar.
- [ ] Memoização tem chave completa (todas as entradas relevantes) e função realmente pura.
- [ ] Serialização lê só o necessário e não há conversão dupla de formato.
- [ ] Teto de memória deixa folga para memória não gerenciada pelo runtime (cache de arquivos, buffers, pilhas).
- [ ] Há alerta em estrangulamento de CPU, eventos de memória do ambiente e tempo de pausa em percentis.
- [ ] Nenhuma otimização de baixo nível sem perfil que a justifique.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Otimização "por intuição" sem perfil; código ilegível e métrica inalterada | Perfilar, reverter, atacar só o trecho dominante |
| Microbenchmark mostra ganho de 10×, produção não muda | Reproduzir com dados frios, tamanho real e carga mista; revisar viés de medição |
| Resultado "surpreendentemente bom" aceito sem questionamento | Validar com segunda medição e experimento controlado; ganho enorme costuma ser erro de medição |
| Lista de milhões de itens montada para depois filtrar | Filtrar no produtor e iterar em fluxo |
| Leitura completa de arquivo ou corpo de requisição para processar linha a linha | Leitura em blocos com contrapressão |
| Produtor ignora sinal de "buffer cheio" e continua escrevendo | Respeitar contrapressão; limitar tamanho do buffer |
| Estrutura de nós ligados percorrida em laço quente; alto índice de faltas de cache | Vetor contíguo ou tabela de endereçamento aberto; medir faltas |
| Registro grande com muitos campos frios percorrido para ler um campo | Separar campos quentes/frios ou usar colunas |
| Várias threads escrevendo em contadores adjacentes (falso compartilhamento) | Alinhar/preencher por linha de cache ou acumular por thread e somar ao final |
| Pausas longas e frequentes; alocação de objetos temporários por iteração | Remover alocação no laço; reutilizar estruturas locais; só depois ajustar o coletor |
| Heap sempre próximo do teto com CPU alta em coleta | Aumentar o teto, reduzir conjunto vivo ou reduzir alocação; não mascarar com limite artificial |
| Teto de memória do coletor igual ao teto do ambiente | Deixar folga para memória fora do coletor; senão o processo é encerrado |
| Pool de objetos com dados de uma requisição vazando para outra | Limpar ao devolver, posse exclusiva, ou remover o pool |
| Cache local (memoização) crescendo sem fim | Tamanho máximo, política de saída, métrica de tamanho |
| Serialização de todo o objeto para ler um campo | Leitura parcial ou campo extraído no produtor |
| Conversão repetida entre formatos internos (texto → objeto → texto → objeto) | Um formato por fronteira, conversão uma vez |
| CPU média em 30% mas latência com picos de 100 ms periódicos | Checar estrangulamento; reduzir paralelismo ou subir cota |
| Número de threads/coletores baseado em núcleos do hospedeiro | Usar as CPUs da cota do processo |
| Latência ruim após cada implantação, boa depois | Aquecimento antes de entrar no balanceador |
| Finalizador libera arquivo ou conexão | Fechamento explícito e determinístico |
| Troca de algoritmo ignorada porque "a constante é melhor" para `n` que cresce | Medir com `n` de produção e crescimento projetado |

## Exemplo agnóstico

Processar arquivo de eventos de tamanho ilimitado, somando valores por chave, sem estourar memória e sem alocar por linha.

```
# Ruim: carga integral + alocação por linha
function somar_ruim(caminho):
    linhas = ler_arquivo_inteiro(caminho)        # memória ∝ arquivo
    totais = {}
    para linha em dividir(linhas, "\n"):
        campos = dividir(linha, ",")             # aloca lista e textos por linha
        totais[campos[0]] += converter(campos[2])
    retornar totais

# Melhor: fluxo, buffer fixo, só os campos necessários
function somar(fonte, limite_chaves):
    buffer = novo_buffer(64 KiB)                 # alocado uma vez, posse exclusiva; > maior registro aceito
    totais = tabela_endereco_aberto(capacidade = limite_chaves / FATOR_DE_CARGA)   # ex.: 0,7; sobra posição livre
    resto = 0                                    # bytes do registro cortado na leitura anterior
    repetir:
        lidos = fonte.ler(buffer, a_partir_de = resto)     # a leitura bloqueia: contrapressão natural
        fim   = lidos == 0
        # varre registros terminados em "\n"; no fim da fonte, aceita o último sem terminador
        para registro em varrer_completos(buffer[0 .. resto + lidos], ultimo = fim):   # sem criar objetos
            chave = registro.campo_visao(0)      # visão sobre o buffer, sem copiar
            valor = registro.campo_numero(2)     # converte direto do buffer
            se nao totais.contem(chave) e totais.tamanho == limite_chaves:
                falhar("cardinalidade acima do teto")   # teto explícito, antes de inserir; não OOM
            totais.somar(chave, valor)           # copia a chave só na 1ª inserção
        se fim: retornar totais
        resto = mover_para_o_inicio(buffer, bytes_apos_o_ultimo_registro_completo)
        se resto == tamanho(buffer): falhar("registro maior que o buffer")

# Medição antes de aceitar a mudança
metrica_primaria = "pico de memória e CPU por GiB processado"
criterio = "redução >= 30% com intervalo de confiança que exclua zero"
rodar(somar_ruim, somar) em: arquivo_frio_maior_que_cache, 3 tamanhos, N repetições
registrar: média, p99, pico de memória, tempo de coleta, taxa de alocação
```

Dimensionamento a partir da estimativa de coleta (mesmo modelo para qualquer runtime com coleta automática):

```
taxa_alocacao      = 100 MiB/s
conjunto_vivo      = 400 MiB
folga              = 400 MiB                    # heap total ≈ 800 MiB
intervalo_coletas  = folga / taxa_alocacao = 4 s
cpu_por_coleta     = conjunto_vivo / taxa_marcacao      # ex.: 400 MiB / 1 GiB/s·cpu = 0,4 s·cpu
sobrecarga_cpu     = 0,4 / 4 = 10%
# dobrar a folga (800 MiB): intervalo 8 s, sobrecarga ~5%, memória +400 MiB
# reduzir alocação à metade tem o mesmo efeito sem custo de memória
```

## Referências

**Livros**

- Randal E. Bryant e David R. O'Hallaron, *Computer Systems: A Programmer's Perspective*, 3ª ed., capítulos "Optimizing Program Performance" e "The Memory Hierarchy" — https://csapp.cs.cmu.edu/ — embasa: hierarquia de memória, localidade e otimização guiada por medição. (não aberto: citado por conhecimento consolidado; abri apenas a página oficial do livro, que confirma o escopo; as regras de localidade são confirmadas pelas fontes abertas abaixo)
- Richard Jones, Antony Hosking e Eliot Moss, *The Garbage Collection Handbook*, 2ª ed. — https://gchandbook.org/ — embasa: coletores concorrentes, paralelos e geracionais e a tensão entre vazão e pausa. (não aberto: citado por conhecimento consolidado; abri apenas a página oficial; confirmado pelas fontes abertas de Shipilëv, Thompson e do guia de coleta abaixo)
- Brendan Gregg, *Systems Performance: Enterprise and the Cloud*, 2ª ed., capítulos 6 (CPUs) e 7 (Memory) — https://www.brendangregg.com/systems-performance-2nd-edition-book.html — embasa: metodologia de CPU e memória em sistemas reais. (não aberto: citado por conhecimento consolidado; abri a página oficial, com índice de capítulos e amostra de figura; o conteúdo dos capítulos não foi lido; confirmado pelas demais fontes abertas)

**Artigos/papers**

- Ulrich Drepper, *What Every Programmer Should Know About Memory*, partes 1 e 2 (2007) — https://lwn.net/Articles/250967/ e https://lwn.net/Articles/252125/ — embasa: hierarquia de memória, linha de cache, custos em ciclos, prefetch, efeito do conjunto de trabalho e acesso aleatório × sequencial, coerência entre threads.
- Donald Knuth, *Structured Programming with go to Statements* (1974) — https://dl.acm.org/doi/10.1145/356635.356640 — embasa: otimizar só o trecho crítico apontado por medição. (não aberto: citado por conhecimento consolidado; as duas tentativas de acesso retornaram bloqueio ou PDF ilegível; o princípio é confirmado pela fonte aberta de metodologia de medição do Abseil)

**Blogs**

- Martin Thompson, *Mechanical Sympathy* — https://mechanical-sympathy.blogspot.com/ — embasa: linha de cache de 64 bytes, perda de ~500 instruções por falta de cache, acesso sequencial e prefetch, alocação por avanço de ponteiro com frequência de coleta proporcional à taxa de alocação, folga de memória de 2 a 3 vezes o conjunto vivo, compromisso vazão × latência × footprint em coleta, reuso de objetos nem sempre vantajoso.
- Aleksey Shipilëv, *JVM Anatomy Quarks* — https://shipilev.net/jvm/anatomy-quarks/ , https://shipilev.net/jvm/anatomy-quarks/3-gc-design-and-pauses/ e https://shipilev.net/jvm/anatomy-quarks/4-tlab-allocation/ — embasa: coletores paralelos × concorrentes e pausas, alocação em buffer local da thread (~10 instruções), custo de alocação junto ao de coleta.
- Daniel Lemire, blog — https://lemire.me/blog/ — embasa: custo de parsing, leitura apenas dos campos necessários, ordens de grandeza entre implementações de decodificação, dependências entre instruções.

**Sites/guias de referência**

- Wikipédia, *Wirth's law* — https://en.wikipedia.org/wiki/Wirth%27s_law — embasa: enunciado, atribuição a Reiser no artigo de 1995 de Wirth, causas apontadas, variantes (lei de Gates, lei de May) e a ressalva de que são regras empíricas sem dados quantitativos. Artigo original (IEEE Computer 28(2), 1995) não aberto: a página oficial devolveu 403.

- Abseil, *Performance Hints / Fast Tips* — https://abseil.io/fast/ , https://abseil.io/fast/62 , https://abseil.io/fast/83 e https://abseil.io/fast/88 — embasa: largura de banda de memória e linhas de cache, indireções, estruturas contíguas, separar campos quentes de frios, dados quentes × frios, metodologia de medição definida antes dos dados.
- Guia de coleta de lixo da linguagem Go — https://tip.golang.org/doc/gc-guide — embasa: modelo de custo de coleta (memória × CPU), dobrar a folga reduz CPU de coleta à metade, limite de memória brando, risco de espiral de coleta, perfil de alocação antes de ajustar.
- Documentação do núcleo Linux, controle de largura de banda de CPU — https://www.kernel.org/doc/html/latest/scheduler/sched-bwc.html — embasa: cota e período, estrangulamento, consumo paralelo da cota, contadores de estrangulamento.
- Documentação do núcleo Linux, cgroup v2 — https://www.kernel.org/doc/html/latest/admin-guide/cgroup-v2.html — embasa: teto rígido de memória e encerramento por falta de memória, limiar brando de estrangulamento, memória contabilizada incluindo cache de arquivos e buffers de sockets, cota de CPU e estatísticas de estrangulamento.
- Guia de contrapressão em fluxos do Node.js — https://nodejs.org/en/learn/modules/backpressuring-in-streams — embasa: contrapressão, buffer ilimitado e memória (~88 MB × ~1,5 GB), alto custo de coleta sem contrapressão.
