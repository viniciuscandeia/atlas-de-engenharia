---
assunto: escalabilidade-e-performance
topico: estruturas-de-dados-probabilisticas
resumo: "Estruturas que trocam exatidão por memória e velocidade com erro limitado: filtro de Bloom e variantes, HyperLogLog, count-min sketch, sketches de quantis, amostragem por reservatório e MinHash, com dimensionamento, fusão e erros de projeto."
quando_ler: "ao precisar contar únicos, frequência, percentis ou pertinência em escala onde guardar tudo é caro, ao agregar métricas entre nós ou janelas, ou ao dimensionar um filtro para pular leituras"
relacionados: [escalabilidade-e-performance/02-latencia-percentis-e-cauda, escalabilidade-e-performance/10-reducao-de-trabalho-no-caminho-da-requisicao, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, escalabilidade-e-performance/19-politicas-de-evicao-e-dimensionamento-de-cache, escalabilidade-e-performance/08-eficiencia-de-processamento-e-memoria]
---
# Estruturas de dados probabilísticas

## Conceitos

**Ideia central.** Uma estrutura probabilística (sketch, resumo) guarda um resumo de tamanho fixo ou quase fixo de um conjunto ou fluxo e responde a um tipo restrito de pergunta com erro que se conhece de antemão e se controla pelo tamanho. O ganho é memória sublinear (muitas vezes constante) e atualização em tempo constante. O custo é que a resposta é uma estimativa, e que a estrutura só responde às perguntas para as quais foi desenhada.

**Famílias e a pergunta que cada uma responde**

| Estrutura | Pergunta | Natureza do erro | Remove? | Funde? |
|---|---|---|---|---|
| Filtro de Bloom | "x pertence ao conjunto?" | falso positivo com taxa p; nunca falso negativo | não (variantes sim) | sim, união por OR bit a bit |
| Filtro de Bloom contador | idem, com remoção | idem; usa 3 a 4 vezes mais espaço | sim | sim, soma de contadores |
| Filtro cuckoo | idem, com remoção | falso positivo pelo tamanho da impressão digital | sim | não de forma trivial |
| Filtro xor | idem, conjunto fixo | falso positivo ~ 2^-f | não (imutável) | não |
| HyperLogLog | quantos elementos distintos? | erro relativo ~ 1,04/√m, simétrico | não | sim, máximo por registrador |
| Count-min sketch | quantas vezes x apareceu? | superestima; erro aditivo ≤ ε·N | só com contagens assinadas | sim, soma |
| Sketch de quantis (KLL, t-digest) | qual o valor no percentil q? | erro de posto (rank) ≤ ε | não | sim |
| Amostragem por reservatório | amostra uniforme de k itens | estatístico, sem viés | não | sim, com ponderação por tamanho |
| MinHash | quão semelhantes são A e B? (Jaccard) | desvio ~ 1/√k | não | sim, mínimo por posição |

**Dois tipos de erro, tratados de forma distinta**
- **Erro unilateral** (Bloom, count-min): a estrutura só erra para um lado. O Bloom nunca diz "ausente" para quem está presente; o count-min nunca subestima. Isso permite usá-las como pré-filtro seguro: a resposta "não" é definitiva, a resposta "sim" exige confirmação ou tolerância.
- **Erro bilateral** (HyperLogLog, quantis, MinHash): a estimativa pode ficar acima ou abaixo. O erro é descrito como intervalo de confiança, e o consumidor deve propagá-lo (mostrar "±", não só o valor).

**Fusão (mergeability).** Propriedade que torna sketches úteis em sistemas distribuídos: sketch(A) fundido com sketch(B) equivale a sketch(A ∪ B) (ou à soma dos fluxos) sem rever os dados brutos. Cada nó ou janela de tempo mantém seu sketch; a agregação final funde. Condição: os sketches precisam ter a mesma configuração (tamanho, número de hashes, semente da função de hash, versão do formato).

**Por que estimativas não se somam nem se calculam a média.** Contagens de únicos não são aditivas: um usuário que aparece em sete dias entra em sete contagens diárias, e a soma superestima os únicos da semana. Percentis não são médias: o p99 global não é função da média dos p99 por nó, porque depende de quantos eventos cada nó viu e da forma da distribuição inteira. O correto é fundir os sketches e consultar o resultado fundido.

**Função de hash.** Todas as estruturas de contagem e pertinência supõem que o hash espalha as chaves de modo uniforme e independente. Hash fraco (por exemplo, módulo, ou função com colisões estruturais em chaves sequenciais) quebra as garantias sem sinal visível. A garantia de erro é sobre a aleatoriedade do hash; entrada adversarial exige hash com semente secreta.

**Dimensionamento pelo erro aceitável.** Toda estrutura expõe parâmetros que convertem erro desejado em memória. Projete de trás para frente: decida o erro que o consumidor tolera, derive o tamanho, e só então verifique o orçamento de memória.

### Filtro de Bloom

Vetor de m bits, k funções de hash. Inserir x: ligar os bits h1(x)..hk(x). Consultar: todos os k bits ligados? Se algum está desligado, x certamente não foi inserido.

- Taxa de falso positivo com n itens: p ≈ (1 − e^(−k·n/m))^k.
- k ótimo: k = (m/n)·ln 2, que dá aproximadamente k = log2(1/p).
- Tamanho: m = −n·ln(p) / (ln 2)². Cerca de 9,6 bits por item para p = 1%, cerca de 14,4 bits para p = 0,1% (cada fator 10 a menos em p custa ~4,8 bits por item).
- Metade dos bits ligados é o ponto ótimo; acima disso a taxa sobe rápido, e um filtro cheio responde "talvez" para tudo.
- União de filtros idênticos em m, k e hashes: OR bit a bit, sem perda. Interseção por AND tem taxa de falso positivo maior que a de um filtro construído sobre a interseção real.
- Remoção: desligar bits causaria falsos negativos porque outros itens compartilham os bits. Alternativas: filtro contador (cada posição vira contador de 3 a 4 bits; remover decrementa), filtro cuckoo (guarda impressões digitais em tabela, aceita remoção e tem melhor localidade de memória), reconstrução periódica a partir da fonte de verdade, ou dois filtros em rotação por geração.
- Filtro xor (e variantes) para conjuntos imutáveis: construído de uma vez, consulta rápida, cerca de 1,23·log2(1/p) bits por chave, mais compacto que Bloom, mas sem inserção posterior.

### HyperLogLog

Cada elemento é hasheado; os primeiros b bits escolhem um registrador entre m = 2^b; no restante, conta-se a posição do primeiro bit 1 e o registrador guarda o máximo observado. A estimativa vem da média harmônica dos registradores com uma constante de correção.

- Erro padrão relativo ≈ 1,04/√m. Com m = 16384 registradores (6 bits cada, ~12 KB), cerca de 0,8%, independente da cardinalidade (de dezenas a bilhões).
- Cada bit de precisão a mais dobra m e reduz o erro por √2. Quadruplicar a memória divide o erro por 2.
- Fusão: máximo registrador a registrador, que dá exatamente o sketch da união. É idempotente e comutativa, então reaplicar ou fundir em qualquer ordem é seguro (o OR do filtro de Bloom também). Fusão por soma ou por amostra (count-min, quantis, reservatório) não tem essa propriedade e exige deduplicar as partes.
- Faixa pequena: com poucos elementos o estimador bruto é enviesado; implementações sérias usam contagem linear quando há registradores zerados, correção empírica de viés e representação esparsa que vira densa com o crescimento.
- Hash de 64 bits elimina a correção de faixa grande necessária com 32 bits.
- Não responde "o elemento x está no conjunto?" e não remove. Interseção por inclusão-exclusão (|A|+|B|−|A∪B|) amplifica o erro relativo e é imprecisa quando a interseção é pequena frente às uniões.

### Count-min sketch

Matriz de d linhas por w colunas de contadores, uma função de hash por linha. Atualizar x com peso c: somar c em T[i][hi(x)] para cada linha. Estimar: mínimo entre T[i][hi(x)].

- Dimensões: w = ⌈e/ε⌉, d = ⌈ln(1/δ)⌉. Garantia: estimativa ≥ contagem real, e estimativa ≤ real + ε·N com probabilidade 1 − δ, onde N é o total de eventos (soma de pesos) já inseridos.
- Viés: sempre para cima (colisões só somam). O erro é aditivo e proporcional a N, não à contagem do item: itens raros têm erro relativo enorme, itens frequentes têm erro relativo pequeno. Por isso serve para itens pesados e é ruim para cauda longa.
- Atualização conservadora: só incrementar os contadores que estão no mínimo atual; reduz o erro na prática, mantém a garantia de nunca subestimar e a fusibilidade, mas perde a linearidade (a fusão deixa de ser exatamente a do fluxo concatenado).
- Fusão: soma elementar de duas matrizes de mesmas dimensões e hashes. Soma **não** é idempotente: fundir duas vezes a mesma parte dobra as contagens. Sketch linear permite também subtração para janelas deslizantes por buckets.
- Itens mais frequentes (heavy hitters): o sketch sozinho não lista itens, só responde por chave. Mantenha, ao lado dele, uma estrutura pequena com os K candidatos (heap mínimo ou mapa limitado); a cada evento, estime a contagem do item e o promova se ultrapassar o menor candidato. Existem algoritmos dedicados de itens frequentes (contadores com substituição) com garantias de erro e fusão próprias, que listam candidatos sem estrutura auxiliar.

### Sketches de quantis

Resumem a distribuição de um fluxo de valores e respondem a qualquer percentil.

- KLL: erro aditivo uniforme em posto (rank). Pedir o p50 devolve um valor cujo posto real está em 50% ± ε. Parâmetro único de tamanho controla ε e memória. Totalmente fusível.
- t-digest: agrupa valores em centroides, com centroides pequenos nas caudas, o que dá precisão muito alta nos percentis extremos (p99,9) e menor no meio. Fusível. As garantias formais são mais fracas que as do KLL.
- Sketches de erro relativo em posto (multiplicativo) concentram precisão nas caudas com garantia formal e também fundem.
- Erro em posto não é erro em valor: se a distribuição é muito esparsa perto do percentil, um posto levemente errado pode significar valor muito diferente. Valide em dados reais de cauda.
- Alternativa para métrica operacional: histograma com faixas de largura fixa ou exponencial. Fusão por soma, erro relativo limitado pela largura da faixa, fácil de serializar. Para o significado de percentil e de cauda como métrica, veja [latência, percentis e cauda](./02-latencia-percentis-e-cauda.md); aqui o foco é como calculá-los em fluxo e agregá-los.

### Amostragem por reservatório e MinHash

- **Reservatório (algoritmo R):** guarde os primeiros k itens; para o i-ésimo item (i > k), sorteie j em [1, i]; se j ≤ k, substitua o item na posição j. A cada instante a amostra é uniforme sobre os i itens vistos, sem saber o tamanho do fluxo. Variantes: saltos (menos sorteios), chaves aleatórias com os k menores (também fusível: união das duas listas e manter os k menores) e amostragem ponderada.
- **MinHash:** a assinatura de um conjunto é, para cada uma das k funções de hash, o mínimo do hash sobre os elementos. A probabilidade de duas assinaturas coincidirem em uma posição é o índice de Jaccard J(A,B); a fração de posições iguais estima J com desvio ~ 1/√k (k = 400 dá desvio ≤ ~0,05). Fusão (união): mínimo posição a posição. Combinada com hash sensível à localidade (agrupar assinaturas por faixas), encontra pares semelhantes sem comparar todos os pares.

## Regras

1. **DEVE** definir por escrito, antes de escolher a estrutura, o erro aceitável e o lado do erro (falso positivo, superestimativa, erro relativo ou de posto) e quem consome a resposta. Porque: sem esse contrato, o sketch vira fonte de números que ninguém sabe interpretar; e há decisões (cobrança, segurança, conformidade) em que nenhuma aproximação serve.
2. **DEVE** usar estrutura exata quando a resposta alimenta cobrança, autorização, contabilidade ou obrigação legal, e quando o conjunto cabe em memória a custo razoável. Porque: a economia do sketch não compensa um erro irreversível, e o exato pequeno é mais simples.
3. **DEVE** tratar a resposta positiva de um filtro de pertinência como "talvez" e confirmar na fonte de verdade quando o custo do falso positivo importar. A resposta negativa só é definitiva se toda chave gravada na fonte já estiver no filtro consultado: inserir no filtro **antes** de confirmar a gravação; filtro local só para conjunto imutável ou distribuído junto com o dado; filtro vazio ou em carga responde "talvez". Porque: o filtro só garante a resposta negativa, e só sobre o que recebeu.
4. **DEVE** dimensionar o filtro de Bloom pela taxa de falso positivo p e pelo número máximo esperado de itens n, usando m = −n·ln(p)/(ln 2)² e k = log2(1/p). Porque: subdimensionar por n faz o filtro saturar e a taxa real disparar.
5. **DEVE** definir a política de crescimento ou reconstrução do filtro quando n real se aproxima do n projetado (reconstruir de uma fonte, rotacionar gerações ou usar filtro escalável em camadas). Durante a reconstrução, inserir as chaves novas nos dois filtros e só então trocar. Porque: filtro padrão não cresce; passado o ponto de projeto, p sobe sem alarme.
6. **DEVE** fundir sketches para agregar entre nós, partições e janelas, nunca somar contagens de únicos nem fazer média de percentis. Porque: únicos não são aditivos e percentis não são lineares; ambos produzem resultado errado sem aparentar erro.
7. **DEVE** garantir configuração idêntica (parâmetros de tamanho, função e semente de hash, versão do formato) em todos os sketches a fundir, e gravar esses metadados no cabeçalho da serialização. Porque: fundir sketches incompatíveis produz lixo silencioso.
8. **DEVE** usar função de hash de qualidade, com saída larga (64 bits ou mais para contagem de únicos) e semente fixa e versionada. Porque: hash ruim ou curto enviesa estimativas e invalida a garantia de erro.
9. **DEVE** reiniciar ou rotacionar sketches por janela de tempo quando a pergunta é "no período"; para janelas móveis, manter sketches por bucket e fundir os buckets vigentes. Porque: sketches de cardinalidade e frequência só crescem; sem janela, a pergunta vira "desde sempre".
10. **DEVERIA** expor o intervalo de erro junto com a estimativa em painéis e APIs (por exemplo, "1,20 M ± 0,8%"). Porque: evita que alguém compare duas estimativas e interprete diferença dentro do ruído como mudança real.
11. **DEVERIA** usar HyperLogLog para contagem de únicos acima de milhares de itens e contagem exata abaixo disso (conjunto pequeno ou modo esparso). Porque: abaixo desse porte o conjunto exato custa quase o mesmo e não tem erro.
12. **DEVERIA** usar count-min sketch apenas para itens pesados, com contagens bem acima de ε·N, e confirmar candidatos antes de agir (limitar, bloquear, cobrar). Porque: o erro é aditivo e domina as contagens baixas.
13. **DEVERIA** validar cada sketch contra a resposta exata em uma amostra ou em teste de carga, com dados reais, antes de ir à produção. Porque: distribuições reais (assimétricas, com chaves sequenciais) revelam falhas que a teoria não mostra.
14. **DEVERIA** persistir sketches serializados em formato versionado e estável (e não em estrutura de memória da linguagem), com testes de compatibilidade entre versões. Porque: o sketch vive mais que o processo e é lido por outros componentes.
15. **EVITAR** remover de filtro de Bloom padrão zerando bits, e evitar filtro contador sem plano para estouro de contador. Porque: gera falsos negativos (em um) ou perde remoção (no outro).
16. **EVITAR** interseção e diferença de HyperLogLog como métrica principal. Porque: o erro relativo explode quando a interseção é pequena perto das uniões.
17. **EVITAR** reportar métrica de sketch como exata em relatório contábil ou de conformidade. Porque: o consumidor assume exatidão e decide com base nela.
18. **EVITAR** criar sketches por chave em quantidade ilimitada (um sketch por usuário, por exemplo) sem teto e política de expiração. Porque: a soma de muitos sketches "pequenos" vira o maior consumidor de memória.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A resposta alimenta cobrança, autorização ou obrigação legal | Estrutura exata | Considere sketch com erro documentado |
| Quer pular leitura cara quando o item provavelmente não existe | Filtro de Bloom ou xor (conjunto fixo) na frente do armazenamento | Leia direto se a taxa de acerto já é alta |
| O conjunto é imutável e lido muito mais do que escrito | Filtro xor ou similar construído em lote | Filtro de Bloom ou cuckoo se há inserções |
| Precisa remover itens do filtro | Filtro cuckoo ou contador; ou reconstruir por geração | Bloom padrão se basta recriar a cada ciclo |
| n final é desconhecido | Filtro escalável em camadas ou reconstrução periódica | Dimensione por n máximo com folga de 2x |
| Quer contar únicos (usuários, IPs, consultas) | HyperLogLog | Conjunto exato se a cardinalidade é pequena |
| Precisa de únicos por dia e por semana ou por dimensão arbitrária | Um sketch por (dimensão, dia) e fundir na consulta | Não some contagens exatas diárias |
| Quer a frequência de cada chave | Count-min sketch com ε·N bem menor que o limiar de interesse | Contador exato por chave se o número de chaves é pequeno |
| Quer a lista dos K itens mais frequentes | Algoritmo de itens frequentes, ou count-min com heap de candidatos | Contagem exata em lote offline |
| Placar com ordem exata (premiação, desempate visível) | Estrutura ordenada exata por pontuação | Sketch com candidatos se a cardinalidade inviabilizar a exata e o erro perto do corte for aceitável |
| Quer limitar taxa por chave de cardinalidade enorme | Count-min com janela e limiar conservador (aceitar leve superestimativa) | Contador exato por chave em armazenamento rápido se a cardinalidade permite |
| Quer percentis de métrica em fluxo, entre nós | Sketch de quantis fusível (KLL) ou histograma fusível | Nunca média de percentis |
| O foco é cauda extrema (p99,9 e acima) | t-digest ou sketch de erro relativo | KLL se prioriza garantia uniforme em posto |
| Quer uma amostra uniforme de eventos para análise | Reservatório | Amostragem determinística por hash da chave, se precisa de consistência entre sistemas |
| Quer achar itens semelhantes ou quase duplicados | MinHash com agrupamento por faixas | Comparação exata se o conjunto é pequeno |
| Duplicados exatos de mensagens | Fora deste tópico: veja [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/) | Use sketch só como pré-filtro, nunca como decisão final |

> Nota (posição minoritária): parte da literatura prática recomenda histogramas de faixa fixa em vez de sketches de quantis para métricas operacionais, por serem triviais de fundir e interpretar. A posição dominante em bibliotecas modernas é o sketch de quantis, porque não exige escolher faixas de antemão. Os dois são válidos; o essencial é que ambos fundem antes de consultar.

> Nota (posição minoritária): alguns textos chamam o erro do t-digest de "relativo" e comparam diretamente com o KLL. As comparações empíricas medem erro em posto para ambos; as garantias formais do t-digest são menos fortes. Não tome os dois como equivalentes em pior caso.

## Checklist

**Ao planejar**
- [ ] A pergunta aceita aproximação? O consumidor e a decisão tomada foram identificados e o erro tolerado está escrito (valor e direção).
- [ ] Verificou-se a alternativa exata e seu custo real (memória, E/S, latência) antes de escolher o sketch.
- [ ] Parâmetros foram derivados do erro-alvo (m e k, registradores, ε e δ, parâmetro de compressão) e a memória resultante cabe no orçamento.
- [ ] n máximo (itens, chaves, eventos) foi estimado, com folga, e há plano para quando for superado.
- [ ] Hash escolhido (largura, semente, versão) e documentado; sementes iguais em todos os nós.
- [ ] Granularidade de janela definida (por hora, dia) e política de fusão para consultas por período arbitrário.
- [ ] Formato de serialização com cabeçalho versionado (tipo, parâmetros, semente, versão) e limite de tamanho por sketch.
- [ ] Limite de número de sketches simultâneos (por chave, por locatário) e política de expiração.
- [ ] Método de validação contra a verdade exata em amostra ou teste de carga.

**Ao revisar**
- [ ] Nenhum lugar soma contagens de únicos de janelas ou partições, nem faz média de percentis.
- [ ] Respostas positivas de filtros são tratadas como "talvez" onde o falso positivo importa.
- [ ] Todos os sketches fundidos têm configuração idêntica; a fusão rejeita configurações diferentes.
- [ ] Taxa real de falso positivo ou fração de bits ligados é monitorada; há alerta antes de passar de 50% dos bits.
- [ ] Painéis e APIs exibem o erro junto da estimativa.
- [ ] Sketches são reiniciados ou rotacionados conforme a janela; sem acúmulo indefinido.
- [ ] Contagens baixas no count-min não são usadas para decisões de bloqueio sem confirmação.
- [ ] Testes cobrem distribuições reais (chaves sequenciais, cauda longa, itens repetidos em massa).
- [ ] Testes de compatibilidade de serialização entre versões.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Únicos semanais igual à soma dos únicos diários | Um sketch por dia e fusão na consulta (união) |
| p99 global calculado como média dos p99 por nó | Fundir sketches de quantis (ou histogramas) e consultar o resultado |
| Taxa de falso positivo do filtro muito acima da projetada, mais leituras desnecessárias | Filtro saturou: reconstruir com n maior, ou usar camadas; monitorar fração de bits ligados |
| Remoção de item do filtro seguida de "ausente" para item que existe (falso negativo) | Usar filtro contador ou cuckoo; ou reconstruir; nunca zerar bits compartilhados |
| Contagem de únicos com saltos ou viés estranho em chaves sequenciais | Trocar para hash de qualidade e largura de 64 bits; validar uniformidade |
| Fusão de sketches de nós diferentes devolve valores absurdos | Semente ou parâmetros diferentes: padronizar, versionar e validar no cabeçalho antes de fundir |
| Count-min indica chave "pesada" quando é cauda longa | ε·N maior que as contagens de interesse: aumentar largura, usar atualização conservadora, confirmar antes de agir |
| Itens raros com contagem alta por colisão | Mesma causa: o erro é aditivo; usar contagem exata para o subconjunto de interesse |
| Sketch de únicos "desde sempre" cresce e a pergunta vira "total histórico" sem ninguém notar | Rotacionar por janela e fundir apenas as janelas relevantes |
| Percentil extremo (p99,9) impreciso em sketch com erro uniforme | Usar sketch com precisão de cauda, ou histograma com faixas finas nas caudas |
| Interseção de HyperLogLog dá número negativo ou instável | Evitar inclusão-exclusão; reformular a pergunta ou usar estrutura que suporte interseção |
| Memória explode com um sketch por usuário ou por chave | Teto, expiração, ou um sketch por grupo e não por chave |
| Sketches antigos ilegíveis após atualizar a biblioteca | Formato versionado e estável, com testes de compatibilidade |
| Relatório contábil usa número aproximado como exato | Trocar por cálculo exato ou rotular com erro e vetar uso contábil |
| Hash controlável pelo atacante (chave de entrada) degrada filtro ou count-min | Hash com semente secreta e rotação de semente |

## Exemplo agnóstico

Cenário: serviço de telemetria recebe eventos (usuario, rota, latencia_ms) em vários nós. Meta: únicos por dia e por semana, rotas mais acessadas, p99 de latência por rota, e um filtro para pular leitura de chaves inexistentes.

```
-- Parâmetros derivados do erro tolerado
HLL:      precisao_bits = 14            -- m = 16384 registradores, erro ≈ 1,04/sqrt(m) ≈ 0,8%
CMS:      eps = 0,001; delta = 0,01     -- w = ceil(e/eps) = 2719; d = ceil(ln(1/delta)) = 5
BLOOM:    n_max = 50_000_000; p = 0,01  -- m = -n*ln(p)/(ln2)^2 ≈ 479e6 bits (~57 MiB); k = 7
KLL:      k = 200                        -- erro de posto ≈ 1,65%
HASH:     funcao64(semente = SEMENTE_V1) -- mesma em todos os nós; versionada no cabeçalho

-- Em cada nó: sketches por bucket de 1 hora
ao_receber(evento):
    b = bucket_de(evento.tempo, horas = 1)
    h = hash64(evento.usuario)
    hll[b].add(h)                              -- únicos por hora
    cms[b].update(evento.rota, peso = 1)       -- frequência por rota
    candidatos[b].atualizar(evento.rota, cms[b].estimar(evento.rota), K = 100)
    kll[b][evento.rota].update(evento.latencia_ms)   -- com teto de rotas por bucket

-- Fechamento do bucket: serializar com cabeçalho e enviar ao agregador
enviar({no, bucket, tipo, versao, parametros, semente, bytes})   -- pode ser reenviado

-- Agregador: guarda uma parte por (nó, bucket); reenvio substitui, não soma; funde só na consulta
ao_receber_parte(p):  partes[(p.no, p.bucket, p.tipo)] = p
-- nó que reinicia no meio do bucket abre parte nova, com identificador de execução em `no`

-- Fusão: rejeita configuração diferente
funde(lista):
    exigir todos(s.parametros == lista[0].parametros e s.semente == lista[0].semente)
    HLL:  registrador[i] = max(a[i], b[i])
    CMS:  T[i][j] = a[i][j] + b[i][j]
    KLL:  fundir compactadores de mesmo nível, recompactar
    BLOOM: bits = a OR b

-- Consultas
unicos_semana = hll_fundido(buckets das últimas 168 horas).estimar()   -- nunca soma diária
top_rotas     = fundir candidatos, reestimar cada um no cms fundido, ordenar, confirmar topo
p99_rota      = kll_fundido(rota, janela).quantil(0,99)                -- nunca média de p99
exibir "únicos: 1,20 M ± 0,8%"

-- Filtro na frente do armazenamento
ler(chave):
    se bloom.pronto e nao bloom.contem(chave): retornar AUSENTE   -- definitivo: toda chave gravada já entrou
    retornar armazenamento.ler(chave)                    -- "talvez", ou filtro em carga: confirma na fonte
gravar(chave, valor):
    bloom.inserir(chave); se reconstruindo: bloom_novo.inserir(chave)   -- antes da fonte
    armazenamento.gravar(chave, valor)
monitorar: fracao_bits_ligados(bloom) < 0,5; se >= 0,5, reconstruir com n maior

-- Lixo evitado: p99 = media(p99_por_no); unicos_semana = soma(unicos_dia)
```

O nó só descarta o sketch de um bucket fechado depois da confirmação do agregador. Janelas móveis usam a fusão dos buckets vigentes. Para o count-min, subtrair o bucket mais antigo só vale se as atualizações forem lineares (sem atualização conservadora).

## Referências

**Livros**
- Leskovec, Rajaraman, Ullman, *Mining of Massive Datasets*, capítulo 4 (Mining Data Streams) e capítulo 3 (Finding Similar Items) — https://www.cambridge.org/core/books/mining-of-massive-datasets/mining-data-streams/B903CC35456F1DC93B0F9B9742876F30 — (não aberto o texto completo: aberto apenas o resumo oficial do capítulo; regras citadas por conhecimento consolidado, capítulos 3 e 4) — embasa: filtragem de fluxos (Bloom), contagem de distintos e amostragem de fluxos; as fórmulas de Bloom e MinHash foram confirmadas nas fontes abertas abaixo.
- Gakhov, *Probabilistic Data Structures and Algorithms for Big Data Applications* — (não aberto: citado por conhecimento consolidado) — embasa: visão geral das famílias de estruturas, capítulos sobre pertinência, cardinalidade, frequência e similaridade.

**Artigos/papers**
- Cormode, Karnin, Liberty, Thaler, Veselý, *Relative Error Streaming Quantiles* — https://arxiv.org/abs/2004.01668 — embasa: sketch de erro multiplicativo em posto para caudas, fusível e sem conhecer o tamanho do fluxo; contraste com erro aditivo do KLL.
- Cormode & Muthukrishnan, *An Improved Data Stream Summary: The Count-Min Sketch* (2005), conforme descrito em https://en.wikipedia.org/wiki/Count%E2%80%93min_sketch — embasa: dimensões w e d, garantia, viés para cima, linearidade e atualização conservadora (o artigo original não foi aberto; as fórmulas foram verificadas no resumo da enciclopédia).
- Heule, Nunkesser, Hall, *HyperLogLog in Practice* (2013) — https://arxiv.org/pdf/1302.4254 — (aberto, mas o conteúdo veio como PDF binário ilegível; regras de hash de 64 bits, correção de viés e representação esparsa confirmadas em https://en.wikipedia.org/wiki/HyperLogLog) — embasa: melhorias do HyperLogLog++.
- Bloom, *Space/Time Trade-offs in Hash Coding with Allowable Errors* (1970) — não aberto (acesso negado ou indisponível); fórmulas confirmadas em https://en.wikipedia.org/wiki/HyperLogLog e https://en.wikipedia.org/wiki/Bloom_filter.
- Philippe Flajolet, Éric Fusy, Olivier Gandouet, Frédéric Meunier, *HyperLogLog: the analysis of a near-optimal cardinality estimation algorithm*, AofA 2007 — https://algo.inria.fr/flajolet/Publications/FlFuGaMe07.pdf — embasa: estimativa de cardinalidade em passagem única com memória fixa, erro padrão relativo de cerca de 1,04/√m, exemplo de cardinalidades acima de 10^9 com precisão típica de 2% em 1,5 kB, paralelização.

**Blogs**
- Google Cloud, *Using HLL to speed up count distinct on massive datasets* — https://cloud.google.com/blog/products/data-analytics/using-hll-speed-count-distinct-massive-datasets — embasa: contagens exatas de únicos não somam entre janelas; fusão de sketches para janelas móveis; tamanho constante dos sketches.

**Sites/guias de referência**
- Apache DataSketches, KLL Sketch — https://datasketches.apache.org/docs/KLL/KLLSketch.html — embasa: parâmetro K como controle de acurácia e tamanho, erro de posto, operação de fusão.
- Apache DataSketches, KLL vs t-digest — https://datasketches.apache.org/docs/QuantilesStudies/KllSketchVsTDigest.html — embasa: erro em posto (e não em valor) para ambos, diferença de garantias formais.
- Apache DataSketches, Frequent Items — https://datasketches.apache.org/docs/Frequency/FrequencySketches.html — embasa: algoritmos de itens frequentes com atualização ponderada.
- Redis, documentação de estruturas probabilísticas — https://redis.io/docs/latest/develop/data-types/probabilistic/ (página-índice) e subpáginas https://redis.io/docs/latest/develop/data-types/probabilistic/bloom-filter/, https://redis.io/docs/latest/develop/data-types/probabilistic/hyperloglogs/, https://redis.io/docs/latest/develop/data-types/probabilistic/count-min-sketch/, https://redis.io/docs/latest/develop/data-types/probabilistic/top-k/ — embasa (guia de implementação; segunda fonte, não independente dos papers): ausência de falso negativo no filtro de Bloom, taxa de falsos positivos crescente acima da capacidade, ~9,6 bits por item a 1%; HyperLogLog em até 12 kB com erro padrão de 0,81% e união por mesclagem; sketch de frequência superestima por colisões, limiar de ruído e mesclagem; top-K com sketch e heap de K itens, dispensando conjunto ordenado separado quando K é pequeno.
- Wikipedia, Bloom filter — https://en.wikipedia.org/wiki/Bloom_filter — embasa: fórmulas de taxa de falso positivo, k ótimo e tamanho, filtros contador, cuckoo e xor, união e interseção, saturação.
- Wikipedia, HyperLogLog — https://en.wikipedia.org/wiki/HyperLogLog — embasa: erro 1,04/√m, fusão por máximo, correções de faixa, melhorias da versão ++.
- Wikipedia, Count–min sketch — https://en.wikipedia.org/wiki/Count%E2%80%93min_sketch — embasa: w = ⌈e/ε⌉, d = ⌈ln 1/δ⌉, viés, linearidade, atualização conservadora.
- Wikipedia, Reservoir sampling — https://en.wikipedia.org/wiki/Reservoir_sampling — embasa: algoritmo R, variantes por saltos e ponderadas.
- Wikipedia, MinHash — https://en.wikipedia.org/wiki/MinHash — embasa: estimativa de Jaccard, erro 1/√k, variante de hash único, uso com hash sensível à localidade.
- t-digest (repositório do autor) — https://github.com/tdunning/t-digest — embasa: precisão nas caudas, fusibilidade, parâmetro de compressão.
