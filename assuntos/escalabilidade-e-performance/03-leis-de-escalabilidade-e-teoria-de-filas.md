---
assunto: escalabilidade-e-performance
topico: leis-de-escalabilidade-e-teoria-de-filas
resumo: Modelos quantitativos (Amdahl, Gustafson, Lei Universal de Escalabilidade, Little, filas de um e vários servidores) para prever limites de vazão e explicar por que a latência explode perto da saturação.
quando_ler: ao estimar quanto ganho paralelismo ou novos nós trarão, ao escolher utilização-alvo, ao dimensionar concorrência a partir de vazão e latência, ao ajustar curvas a medições ou ao explicar um colapso de latência sob carga.
relacionados: [escalabilidade-e-performance/01-fundamentos-de-desempenho-e-escalabilidade, escalabilidade-e-performance/02-latencia-percentis-e-cauda, escalabilidade-e-performance/04-metodologias-de-analise-de-desempenho, escalabilidade-e-performance/06-benchmarking-e-medicao-de-desempenho, escalabilidade-e-performance/11-escala-vertical-e-horizontal, escalabilidade-e-performance/13-balanceamento-de-carga, escalabilidade-e-performance/23-elasticidade-e-autoscaling, escalabilidade-e-performance/24-capacity-planning, escalabilidade-e-performance/26-antipadroes-e-limites-de-escalabilidade]
---
# Leis de escalabilidade e teoria de filas aplicada

Fronteiras: filas de mensagens, brokers e back-pressure ficam em [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/); dimensionamento de pools de threads e modelos de concorrência ficam em [concorrência e estado](../concorrencia-e-estado/); load shedding e controle de sobrecarga ficam em [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/); o processo completo de planejamento de capacidade fica em [24-capacity-planning](./24-capacity-planning.md). Este tópico trata de fila como **modelo matemático de espera por recurso**.

## Conceitos

### Notação comum

- **λ** (lambda): taxa média de chegada de requisições (req/s). **μ** (mu): taxa média de atendimento de um servidor (req/s). **S = 1/μ**: tempo médio de serviço.
- **ρ = λ/μ** (um servidor) ou **ρ = λ/(cμ)** (c servidores idênticos): utilização, fração do tempo em que o servidor está ocupado. Só existe regime estável com **ρ < 1**; com ρ ≥ 1 a fila cresce sem limite.
- **W**: tempo médio no sistema (espera + serviço). **Wq**: tempo médio só de espera. **L**: número médio de requisições no sistema (em atendimento + na fila).
- **N**: carga (usuários ou geradores de carga concorrentes) ou número de processadores/nós, conforme o eixo da curva.
- **X(N)**: vazão medida com carga N. **C(N)**: capacidade relativa, X(N)/X(1).
- **ca², cs²**: coeficientes de variação ao quadrado dos intervalos entre chegadas e dos tempos de serviço (desvio-padrão/média, elevado ao quadrado). Exponencial tem c² = 1; tempo constante tem c² = 0; cargas reais com cauda pesada têm c² bem maior que 1.

### Lei de Amdahl (carga fixa)
Se uma fração **p** do trabalho paraleliza e **1 − p** é serial, o ganho com N unidades é

```
S(N) = 1 / ((1 − p) + p/N)        limite quando N → ∞:  1 / (1 − p)
```

Premissas: tamanho do problema fixo; a parte serial não encolhe; memória, E/S e coordenação não escalam junto. Teto: p = 0,5 dá no máximo 2×; p = 0,95 dá 20×; p = 0,99 dá 100×. Forma geral para qualquer melhoria: se uma parte que ocupa fração f do tempo fica s vezes mais rápida, o ganho total é 1/((1 − f) + f/s). Consequência prática: otimizar uma parte que ocupa 10% do tempo nunca rende mais que ~1,11× no total, por mais rápida que fique.

Amdahl **nunca prevê queda de vazão**: o ganho só satura. Quedas reais exigem um termo de coordenação (ver Lei Universal).

### Lei de Gustafson (tempo fixo, problema escalado)
Se o problema cresce com os recursos e o tempo serial **s** permanece aproximadamente constante, o ganho escalado é

```
S(N) = s + p·N = N − s·(N − 1)       (s + p = 1)
```

A inclinação é 1 − s e não satura. Não contradiz Amdahl: responde a outra pergunta (quanto trabalho a mais cabe no mesmo tempo, não quão mais rápido termina o mesmo trabalho). Aplica-se quando a carga cresce com a capacidade (mais usuários, mais dados, mais partições independentes); não se aplica quando o problema não tem versão maior útil, nem a algoritmos de custo não linear (dobrar a concorrência com custo cúbico aumenta o problema só ~26%).

### Lei Universal de Escalabilidade (LUE/USL)
Modelo de capacidade com dois custos de coordenação além do trabalho útil:

```
C(N) = N / (1 + α·(N − 1) + β·N·(N − 1))          capacidade relativa
X(N) = γ·N / (1 + α·(N − 1) + β·N·(N − 1))        vazão absoluta
N_pico = √((1 − α) / β)
```

- **γ**: inclinação ideal (vazão com N = 1, quando α = β = 0). Só escala o eixo vertical; não muda N_pico.
- **α** (contenção, também escrito σ): custo de enfileirar em recurso compartilhado/serializado (travas, canal único, serialização). Com β = 0 a vazão tende a 1/α (equivale a Amdahl).
- **β** (coerência, também escrito κ): custo de manter estado consistente entre os participantes por troca ponto a ponto (invalidação de cache, replicação síncrona, consenso, `todos falam com todos`). Cresce com N², por isso gera **retrogradação**: passado N_pico a vazão **cai** com mais carga ou mais nós.
- Com β = 0 e γ = 1 reduz-se a Amdahl. A LUE é equivalente ao limite síncrono de vazão de um modelo de fila fechado (reparador de máquinas) com taxa de serviço dependente do estado; Amdahl e Gustafson são casos particulares.
- Leitura de diagnóstico: α dominante indica serialização (atacar o ponto único); β dominante indica comunicação/consistência entre pares (reduzir fan-out, particionar, afrouxar consistência).

### Lei de Little
```
L = λ · W
```
Em qualquer sistema estacionário (ou subsistema), o número médio de itens dentro é a taxa efetiva de chegada vezes o tempo médio de permanência. Não exige hipótese sobre a distribuição de chegadas, a distribuição de serviço ou a ordem de atendimento; exige apenas estabilidade (regime estacionário e ergódico). Vale por componente: só a fila, só os servidores, ou o sistema todo. Vale para médias, não para percentis. λ é a taxa **efetiva**: se há perda ou rejeição, conta só o que entrou. Em intervalos finitos de medição, itens presentes no início e no fim da janela distorcem a estimativa.

Uso típico: **concorrência = vazão × latência**. Como concorrência é difícil de observar diretamente e vazão e latência são fáceis, a lei fornece a terceira grandeza. Concorrência alta também sinaliza consumo de recursos limitados (conexões, memória, threads) e contenção.

### Utilização e espera: relação não linear
Um servidor, chegadas aleatórias independentes, serviço exponencial (modelo M/M/1):

```
L  = ρ / (1 − ρ)
W  = 1 / (μ − λ) = S / (1 − ρ)
Wq = ρ / (μ − λ) = S · ρ / (1 − ρ)
distribuição do tempo no sistema: exponencial com taxa (μ − λ)  →  p95 = ln(20) · W ≈ 3,0 · W
```

Valores derivados (múltiplos de S):

| ρ | L | W/S | Wq/S | p95 do tempo no sistema / S |
|---|---|---|---|---|
| 0,50 | 1 | 2 | 1 | 6 |
| 0,70 | 2,3 | 3,3 | 2,3 | 10 |
| 0,80 | 4 | 5 | 4 | 15 |
| 0,90 | 9 | 10 | 9 | 30 |
| 0,95 | 19 | 20 | 19 | 60 |
| 0,99 | 99 | 100 | 99 | 300 |

Mecanismo: com ρ alto, a probabilidade de a chegada encontrar o servidor ocupado e uma fila já formada tende a 1, e a fila só drena quando há folga (1 − ρ). A derivada de ρ/(1 − ρ) explode: perto de 0,9, subir 0,05 de utilização dobra a espera. Pequenas quedas de μ (regressão de desempenho, vizinho ruidoso, GC mais longo) ou pequenos aumentos de λ perto da saturação causam saltos enormes de latência. Eficiência ganha reduz ρ e derruba latência de cauda de forma desproporcional, mas o crescimento de carga a consome de volta.

### Variabilidade: mesma média, espera diferente
Aproximação de Kingman para uma fila G/G/1 (precisa perto da saturação):

```
Wq ≈ [ρ / (1 − ρ)] · [(ca² + cs²) / 2] · S
```

Três fatores: utilização (explode perto de 1), variabilidade (soma de chegadas e serviço) e escala (S). Com chegadas aleatórias (ca² = 1) e serviço exponencial (cs² = 1) recupera-se M/M/1. Com chegadas aleatórias e serviço arbitrário o resultado é a forma de Pollaczek–Khinchine: Wq = [ρ/(1 − ρ)] · [(1 + cs²)/2] · S. Efeito de cs² em Wq/S (chegadas aleatórias):

| ρ | cs² = 0 (constante) | cs² = 1 (exponencial) | cs² = 4 | cs² = 16 |
|---|---|---|---|---|
| 0,70 | 1,2 | 2,3 | 5,8 | 19,8 |
| 0,80 | 2,0 | 4,0 | 10,0 | 34,0 |
| 0,90 | 4,5 | 9,0 | 22,5 | 76,5 |

Leitura: com serviço de tempo constante a espera é a metade da exponencial; com cs² = 16 (mistura de requisições curtas e raras requisições longas) é ~8,5× maior, **na mesma média e na mesma utilização**. Variabilidade multiplica o termo de utilização, então o efeito é maior perto da saturação. Fontes de variabilidade: mistura de tipos de requisição, cauda pesada de tamanhos, rajadas de chegada (tarefas agendadas em horários redondos, retentativas sincronizadas), pausas de runtime, chegadas em lote.

### Vários servidores e fila compartilhada (M/M/c)
c servidores idênticos atendendo uma fila única: ρ = λ/(cμ) < 1. A probabilidade de esperar é a fórmula C de Erlang:

```
C(c, ρ) = [ (cρ)^c / c! · 1/(1 − ρ) ] / [ Σ_{k=0..c−1} (cρ)^k / k!  +  (cρ)^c / c! · 1/(1 − ρ) ]
Wq = C(c, ρ) / (cμ − λ)         W = Wq + 1/μ
```

Com c = 1, C = ρ e Wq = ρ/(μ − λ) (M/M/1). Efeito econômico: **com a mesma utilização por servidor, mais servidores em um pool único dão menos espera**. Em ρ = 0,5, a probabilidade de a requisição ter de esperar é ~13% com c = 5 e ~3,6% com c = 10. Wq/S derivado (chegadas aleatórias, serviço exponencial):

| ρ | c = 1 | c = 2 | c = 5 | c = 10 | c = 20 |
|---|---|---|---|---|---|
| 0,80 | 4,0 | 1,78 | 0,55 | 0,20 | 0,06 |
| 0,90 | 9,0 | 4,26 | 1,52 | 0,67 | 0,28 |

Maior ρ para manter Wq ≤ S (espera média não superior ao serviço): c = 1 → 0,50; c = 2 → 0,71; c = 5 → 0,86; c = 10 → 0,93; c = 20 → 0,96; c = 50 → 0,98. A maior parte do ganho aparece em pools pequenos a moderados, não só em escala enorme. São valores para o pool **íntegro**, não alvos de operação: com c ≥ 10 nesses valores, perder um único servidor leva ρ a 1 ou mais e a fila cresce sem limite.

**Alvo que sobrevive à falha.** Perder x de c servidores com a mesma carga leva ρ a ρ·c/(c − x). Logo ρ_alvo ≤ ρ_meta(c − x)·(c − x)/c. Para Wq ≤ S e x = 1: c = 2 → 0,25; c = 5 → 0,67; c = 10 → 0,83; c = 20 → 0,91; c = 50 → 0,96. Se o maior domínio de falha derruba mais de um servidor, use esse x: com c = 12 em três zonas (x = 4), o alvo é 0,61. Alvo alto em pool grande também tolera menos erro de previsão: partindo de Wq = S, 5% a mais de carga leva Wq a cerca de 3·S com c = 10 e à instabilidade com c = 20 ou 50.

### Fila única × filas por servidor
Filas independentes por servidor (cada requisição fixa o servidor ao chegar) deixam servidores ociosos enquanto outros acumulam fila: equivale a c filas M/M/1, bem pior que um M/M/c com o mesmo ρ. Por isso balanceamento com fila compartilhada ou despacho para o menos carregado supera atribuição aleatória/rotativa quando o tamanho do trabalho varia (ver [13-balanceamento-de-carga](./13-balanceamento-de-carga.md)).

> Nota (posição minoritária): a regra "fila única vence" vale para trabalho **fungível** (qualquer servidor atende qualquer requisição). Quando o trabalho é **pré-comprometido** com um tipo de servidor (classes de requisição que não são intercambiáveis, p. ex. consultas curtas e operações longas), a fila única causa bloqueio na cabeça da fila: o item na frente que precisa de um recurso ocupado impede os de trás, mesmo com outros recursos livres. Nesse caso filas separadas por classe podem ter desempenho melhor.

### Sistemas abertos × fechados

- **Aberto**: chegadas independentes das conclusões, taxa λ imposta de fora (tráfego público). A carga não cede quando o sistema piora; a fila pode crescer sem limite.
- **Fechado**: população fixa de N clientes; cada um só emite nova requisição depois da resposta anterior (+ tempo de reflexão). Autolimitado: a carga cai quando a latência sobe.
- **Parcialmente aberto**: sessões chegam de fora (aberto) e cada sessão faz uma sequência de requisições. Com poucas requisições por sessão (≲ 5) comporta-se como aberto; com muitas (≳ 10) como fechado; os limiares variam de ~5 a ~20 com a variabilidade do serviço.
- Com a mesma carga média, o fechado mostra tempos de resposta **muito menores** que o aberto (diferença de uma ordem de grandeza ou mais) e converge ao aberto só com população muito grande (centenas a ~1000 clientes). Variabilidade do serviço afeta fortemente o aberto e pouco o fechado. Em exemplo de mistura bimodal, o p99 do fechado ficou abaixo de 1 ms e o do aberto acima de 25 ms.
- Em sobrecarga, o aberto pode colapsar (retentativas por timeout somam-se à chegada-base e a fila não esvazia, mesmo com ρ de 0,8 antes das retentativas); o fechado se autolimita, a menos que retentativas o tornem efetivamente aberto.
- Modelar com o tipo errado subestima gravemente a latência e o benefício de escalonamento. Think time não deve decidir o tipo; o que decide é se as chegadas dependem de conclusões.

## Regras

1. **DEVE** tratar a lei de Amdahl como teto, não como previsão: ganho máximo = 1/(1 − p). Medir ou estimar a fração serial antes de prometer escala por paralelismo. Porque: p = 0,95 limita a 20× mesmo com milhares de unidades.
2. **DEVE** usar a Lei Universal de Escalabilidade (e não Amdahl) quando a medição mostrar vazão que satura e depois cai. Porque: só um termo de coerência (β) produz retrogradação; Amdahl só satura.
3. **DEVE** distinguir problema de tamanho fixo (Amdahl) de problema que cresce com a capacidade (Gustafson) antes de escolher o modelo. Porque: a mesma serialização limita o primeiro e é tolerável no segundo, e escolher errado superestima ou subestima o ganho.
4. **DEVE** calcular o ponto de pico N_pico = √((1 − α)/β) e manter a operação (carga ou número de nós em coordenação ativa) bem abaixo dele. Porque: acima do pico adicionar nós ou concorrência reduz vazão, e a própria tentativa de corrigir piora o quadro.
5. **DEVE** ajustar a LUE por regressão não linear sobre vazão medida X(N), com γ, α e β estimados juntos, e com **pelo menos 6 pontos** de N distribuídos em ambos os lados do joelho esperado. Porque: poucos pontos ou só a região linear dão α e β instáveis.
6. **DEVE** tratar o ajuste como modelo dos dados, não como curva por todos os pontos: ponto que destoa do modelo manda investigar a medição ou o sistema (pico de carga, gerador de carga saturado, estado quente/frio) antes de trocar de modelo. Porque: a LUE explica o comportamento; resíduo grande indica problema de medição ou outro gargalo.
7. **DEVE** extrapolar só até uma faixa limitada além do maior N medido e revalidar com nova medição ao passar dela. Porque: o modelo supõe que o mecanismo dominante de α e β não muda; um novo gargalo (rede, disco) invalida a extrapolação.
8. **DEVE** usar a lei de Little para relacionar concorrência, vazão e latência: concorrência = λ × W; latência = concorrência / vazão; vazão máxima = concorrência máxima / latência. Porque: é a única relação exata entre as três grandezas e dispensa hipótese de distribuição.
9. **DEVE** aplicar Little com consistência de fronteira: mesma região do sistema para L, λ e W, e λ efetivo (descontando rejeições). Porque: misturar fronteiras (p. ex. L só nos servidores e W incluindo a fila) invalida a conta.
10. **DEVE** aplicar Little a médias em estado estacionário e tratar o resultado como ordem de grandeza em tráfego não estacionário. Porque: ciclos diários, picos e janelas curtas distorcem L, λ e W.
11. **DEVE** planejar com utilização-alvo derivada de meta de latência, tamanho do pool, variabilidade e perda do maior domínio de falha, e nunca com um número único para todos os componentes: ρ_alvo ≤ ρ_meta(c − x)·(c − x)/c. Porque: o fator ρ/(1 − ρ) multiplica variabilidade e escala de serviço, e o ρ que atende à meta com o pool íntegro leva a fila ilimitada na primeira instância perdida (ver tabela de decisões e [planejamento de capacidade](./24-capacity-planning.md)).
12. **DEVE** tratar utilização acima de ~0,8 em servidor único (ou acima do ponto derivado para o pool) como região de risco de latência de cauda, mesmo que a média pareça aceitável. Porque: perto da saturação pequenas variações de λ ou μ geram saltos grandes, e a cauda reage antes da média.
13. **DEVE** medir e registrar a variabilidade do tempo de serviço (cs²) e das chegadas (ca²), não só a média. Porque: mesma média com cs² = 16 gera ~8,5× a espera de cs² = 1 na mesma utilização.
14. **DEVERIA** reduzir variabilidade antes de comprar capacidade: limitar tamanho máximo de requisição, separar classes curtas e longas, suavizar chegadas (jitter em tarefas periódicas), impor timeouts. Porque: o termo (ca² + cs²)/2 é um multiplicador direto da espera.
15. **DEVERIA** preferir um pool compartilhado maior (fila única ou despacho para o menos carregado) a vários pools pequenos, quando o trabalho é fungível. Porque: a probabilidade de esperar cai fortemente com c na mesma utilização (13% com c = 5 contra 3,6% com c = 10 em ρ = 0,5).
16. **DEVERIA** separar filas por classe quando o trabalho é pré-comprometido com tipos de recurso diferentes, ou quando classes longas bloqueiam curtas. Porque: bloqueio na cabeça da fila reduz utilização efetiva e aumenta espera (nota minoritária acima).
17. **DEVE** escolher o modelo de carga (aberto, fechado, parcialmente aberto) conforme a origem real das chegadas e usá-lo em testes de carga e análise. Porque: resultados de modelo fechado aplicados a tráfego aberto subestimam latência de cauda e escondem o colapso por retentativas.
18. **DEVE** gerar carga de teste em malha aberta (chegadas em cronograma independentes das respostas) quando a produção é aberta, e registrar latência desde o instante agendado. Porque: gerador em malha fechada pausa durante lentidão e subestima cauda (omissão coordenada).
19. **EVITAR** extrapolar vazão linearmente a partir de poucos nós. Porque: α e β só aparecem em N maior; a linearidade inicial é enganosa.
20. **EVITAR** confiar em média de latência para decidir folga de capacidade. Porque: a média esconde o efeito de cauda; usar percentis ([02-latencia-percentis-e-cauda](./02-latencia-percentis-e-cauda.md)) junto com utilização.
21. **EVITAR** adicionar nós para tratar queda de vazão sem antes verificar se o sistema já passou de N_pico. Porque: com β > 0, mais nós aumentam coerência e pioram o resultado.
22. **EVITAR** retentativas imediatas e sem limite em modelo aberto. Porque: elas aumentam λ justamente quando μ efetivo caiu, empurrando ρ acima de 1 e impedindo a recuperação (mitigação em [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Problema de tamanho fixo e fração serial conhecida | Estime teto com Amdahl: 1/(1 − p) | Se o problema cresce com os recursos, use Gustafson: S = N − s(N − 1) |
| Vazão medida satura e depois cai com N | Ajuste a LUE; compare α e β; opere abaixo de N_pico | Se só satura (sem queda), α domina: procure o ponto de serialização; Amdahl basta |
| β dominante | Reduza comunicação entre pares: particionar, reduzir fan-out, afrouxar consistência, agrupar escritas | α dominante: reduzir seção serial, dividir o recurso compartilhado, remover trava única |
| Precisa estimar concorrência ou tamanho de recurso (conexões, memória em voo) | Little: concorrência = vazão × latência (use latência sob a carga-alvo, não a latência ociosa) | Se não há medição de latência sob carga, medir antes (a latência ociosa subestima) |
| Latência sobe e a utilização passa de ~0,8 em recurso único | Reduza ρ (mais capacidade, menos carga, menos trabalho por requisição) | Se ρ é baixo e a latência é alta, o gargalo é outro recurso ou há variabilidade/bloqueio: analisar variabilidade e filas por classe |
| Escolher utilização-alvo | Derive: espera média Wq ≤ k·S (k = 1 é referência) com a tabela M/M/c **para c − x servidores**, multiplique por (c − x)/c e ajuste pela variabilidade com (1 + cs²)/2 | Sem dados de pool e de variabilidade, assuma o servidor único exponencial e fique em ρ ≲ 0,5 a 0,7 como heurística conservadora |
| Pool com c ≥ 10 servidores fungíveis | Alvo de utilização maior é viável, já descontada a perda de um servidor (Wq ≤ S, exponencial: ~0,83 com c = 10; ~0,91 com c = 20) | Pool de c = 1 a 2: manter ρ ≲ 0,5 a 0,7 |
| Tempo de serviço muito variável (cs² ≫ 1) | Reduza variância (limites de tamanho, classes separadas) e baixe a utilização-alvo proporcionalmente | Serviço quase constante (cs² ≈ 0): espera média é a metade do exponencial e permite utilização-alvo maior |
| Trabalho fungível entre servidores | Fila única ou despacho ao menos carregado | Trabalho pré-comprometido por tipo: filas por classe |
| Tráfego vem de clientes externos independentes | Modele como aberto; teste em malha aberta | População fixa que espera resposta (p. ex. pool interno limitado): modelo fechado |
| Sessões com poucas requisições (≲ 5) | Trate como aberto | Muitas requisições por sessão (≳ 10): trate como fechado; intermediário: parcialmente aberto |
| Vai extrapolar capacidade de medições | Ajuste LUE com ≥ 6 pontos, valide extrapolação com nova medição | Sem pontos suficientes, não extrapole: meça mais pontos de N |

> Nota (posição minoritária): não há fonte consultada que fixe um número universal de utilização-alvo; valores como 70% a 80% circulam como prática, mas aqui são tratados como **heurística derivada** das fórmulas acima, não como regra de fonte. Para pools grandes de recursos fungíveis, alvos bem mais altos (0,9 ou mais) são defensáveis pelo modelo M/M/c; para servidores únicos e serviço variável, alvos mais baixos são necessários.

> Nota (posição minoritária): os modelos de fila clássicos supõem chegadas de Poisson e serviço exponencial, o que a prática reconhece como "razoável mas errado" (serviço real aproxima-se mais de log-normal ou de cauda pesada). Os efeitos qualitativos (não linearidade, ganho de pooling, penalidade da variabilidade) permanecem; os números absolutos devem ser calibrados com medição.

## Checklist
**Ao planejar**

- [ ] Definido se o problema é de tamanho fixo (Amdahl) ou escalado (Gustafson).
- [ ] Estimada ou medida a fração serial e identificados os pontos de serialização e de comunicação entre pares.
- [ ] Definido o tipo de carga: aberta, fechada ou parcialmente aberta, com base na origem das chegadas.
- [ ] Meta de latência (média e percentil) e variabilidade esperada do serviço registradas.
- [ ] Utilização-alvo derivada por componente (c, cs², meta de latência), não um número único global.
- [ ] Concorrência-alvo calculada por Little (vazão × latência sob carga) para conexões, memória em voo e limites de recurso.
- [ ] Plano de medição com pelo menos 6 pontos de N para ajustar a LUE.
- [ ] Teste de carga em malha aberta quando a produção é aberta.

**Ao revisar**

- [ ] Little usado com a mesma fronteira para L, λ e W, e com λ efetivo.
- [ ] Média apenas para Little e modelos de média; percentis para meta de latência.
- [ ] Ajuste da LUE tem resíduos examinados; parâmetros α, β, γ e N_pico reportados com intervalo de confiança quando possível.
- [ ] Extrapolação limitada e sinalizada como estimativa; revalidada ao ultrapassar a faixa medida.
- [ ] Utilização em picos (não só média diária) abaixo do alvo; margem para falha de nós (ρ após perder um servidor).
- [ ] Efeito de retentativas e rajadas sobre λ avaliado.
- [ ] Filas por classe ou fila única justificadas pelo tipo de trabalho (fungível ou pré-comprometido).
- [ ] Mudança de μ (regressão de desempenho) simulada na fórmula perto da saturação.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Promessa de "10× com 10× mais nós" sem medição | Medir X(N), ajustar LUE, reportar eficiência X(N)/(N·X(1)); aplicar Amdahl como teto |
| Vazão cai ao adicionar nós ou threads | Verificar β e N_pico; reduzir coordenação entre pares; não adicionar mais nós |
| Utilização de CPU em 95% "porque está barato" e latência p99 irregular | Reduzir ρ até a espera esperada atender a meta; ρ/(1 − ρ) é 19 em 0,95 |
| Dimensionamento de pool de conexões ou de trabalhadores por chute | Calcular por Little (vazão × latência sob carga) e validar com medição |
| Latência ociosa usada na conta de Little | Usar latência sob a carga-alvo; a latência sobe com a concorrência |
| Planejamento por média de tempo de serviço, ignorando cauda | Medir cs² e usar a aproximação com (ca² + cs²)/2; separar classes longas e curtas |
| Teste de carga com N clientes fixos para prever tráfego público | Usar malha aberta com chegadas agendadas; registrar latência desde o instante agendado |
| Fila cresce sem limite após lentidão curta, com ρ médio < 1 | Retentativas e carga aberta; limitar retentativas com orçamento e backoff; ver resiliência |
| Muitos pools pequenos e isolados por serviço sem necessidade | Consolidar em pool compartilhado quando fungível; ganho vem de c maior |
| Filas por servidor com atribuição aleatória e tamanhos de trabalho heterogêneos | Fila compartilhada ou despacho ao menos carregado; ver balanceamento |
| Ajuste da LUE com 3 ou 4 pontos e extrapolação para 10× o maior N | Mais pontos (≥ 6) cobrindo o joelho; extrapolar só pouco além do medido |
| Declaração "linear até 1000 nós" baseada em teste com Gustafson em carga de tamanho fixo | Reavaliar com Amdahl; Gustafson só vale se o problema realmente cresce com N |

## Exemplo agnóstico
Serviço com custo de coordenação medido: ajuste da LUE e uso de Little e de fila para fixar limite e utilização-alvo.

```
# 1) Medição de vazão (req/s) com N geradores concorrentes, malha aberta onde cabe
N:   1     4     8     16     32     64
X:  1000  3650  6460 10190  13190 13045

# 2) Ajuste por regressão não linear de X(N) = γN / (1 + α(N−1) + βN(N−1))
#    resultado (ilustrativo): γ=1000, α=0,03, β=0,0005
N_pico = sqrt((1 − α) / β) = sqrt(0,97 / 0,0005) ≈ 44
X(N_pico) ≈ 13 600 req/s          # pico previsto
teto Amdahl (β=0) = 1/α ≈ 33× → 33 000 req/s   # pico real é ~2,4× menor por coerência
X(128) ≈ 9 900 req/s              # retrogradação: mais carga, menos vazão

decisão: operar com N ≤ ~32 (eficiência X/(N·γ) ≈ 0,41); reduzir β antes de crescer

# 3) Little: concorrência necessária
alvo λ = 2000 req/s, latência sob carga W = 50 ms
L = λ × W = 2000 × 0,05 = 100 requisições em voo
limite do recurso = 200 em voo → vazão máxima = 200 / 0,05 = 4000 req/s

# 4) Utilização-alvo derivada (pool de c servidores fungíveis, serviço exponencial, chegadas aleatórias)
S = 20 ms; meta: espera média Wq ≤ S
c = 2  → ρ_max ≈ 0,71          c = 10 → ρ_max ≈ 0,93      # pool íntegro
alvo que mantém a meta sem 1 servidor: ρ_max(c − 1)·(c − 1)/c → c = 2: 0,25      c = 10: 0,83
se cs² = 4:  Wq ≈ ((1 + 4)/2) / ((1 + 1)/2) = 2,5× maior no mesmo ρ → reduzir ρ-alvo
              ou aplicar limite de tamanho de requisição para trazer cs² de volta a ~1

# 5) Função de verificação (pseudocódigo)
função espera_media_aprox(rho, S, ca2, cs2):
    se rho >= 1: retorna INFINITO
    retorna (rho / (1 − rho)) * ((ca2 + cs2) / 2) * S

função prob_espera_erlang_c(c, rho):
    a = c * rho
    soma = Σ_{k=0..c−1} a^k / k!
    topo = a^c / c! / (1 − rho)
    retorna topo / (soma + topo)
# auto-teste: prob_espera_erlang_c(5, 0,5) ≈ 0,13 ; prob_espera_erlang_c(10, 0,5) ≈ 0,036
```

## Referências
**Livros**

- Mor Harchol-Balter, *Performance Modeling and Design of Computer Systems: Queueing Theory in Action* (Cambridge University Press, 2013), sumário completo: Parte III cap. 6 (Lei de Little e outras leis operacionais) e cap. 7 (análise what-if para sistemas fechados); Parte IV cap. 13 (M/M/1); Parte V cap. 14 e 15 (M/M/k e provisionamento de capacidade); Parte VI cap. 20 e 23 (alta variabilidade, caudas pesadas, M/G/1); cap. 2 (sistemas abertos e fechados) — https://www.cs.cmu.edu/%7Eharchol/PerformanceModeling/book.html (aberta apenas a página do autor com o sumário; o texto dos capítulos não foi lido) — embasa: onde cada tópico (Little, abertos × fechados, M/M/1, M/M/k, variabilidade) é tratado em profundidade; o conteúdo das regras vem das demais fontes abertas.
- Neil J. Gunther, *Guerrilla Capacity Planning* (Springer, 2007), cap. 4 a 6 (Lei Universal de Escalabilidade) — (não aberto: citado por conhecimento consolidado; a página da editora exigiu autenticação) — embasa: LUE como método prático de planejamento; fórmula e interpretação confirmadas na página do autor e no artigo de divulgação abaixo.

**Artigos/papers**

- Neil J. Gunther, *A General Theory of Computational Scalability Based on Rational Functions* (2008) — https://arxiv.org/abs/0808.1431 (aberto apenas o resumo) — embasa: LUE como função racional, equivalência ao limite síncrono de um modelo de fila fechado (reparador de máquinas) e Amdahl e Gustafson como casos particulares.
- Bianca Schroeder, Adam Wierman, Mor Harchol-Balter, *Open Versus Closed: A Cautionary Tale* (NSDI 2006) — https://www.usenix.org/legacy/event/nsdi06/tech/full_papers/schroeder/schroeder_html/index.html — embasa: definições de sistema aberto, fechado e parcialmente aberto; diferenças de tempo de resposta, efeito da variabilidade e limiares de escolha do modelo.
- Gene M. Amdahl (1967), John L. Gustafson (1988) e John D. C. Little (1961) são os artigos originais; **não foram abertos**. As fórmulas acima vêm das páginas de referência abaixo.

**Blogs**

- Marc Brooker, post sobre utilização e latência — https://brooker.co.za/blog/2021/08/05/utilization.html — embasa: ρ = λ/μ, L = ρ/(1 − ρ) para M/M/1, não linearidade e conclusão de que latência de percentil alto é bom indicador antecipado de sobrecarga; o post não fixa utilização-alvo.
- Marc Brooker, post sobre a lei de Little — https://brooker.co.za/blog/2018/06/20/littles-law.html — embasa: concorrência = taxa de chegada × tempo médio, observabilidade, e ressalvas (latência depende da carga, chegada depende da latência, médias escondem cauda, não estacionariedade).
- Marc Brooker, post sobre sistemas abertos e fechados — https://brooker.co.za/blog/2023/05/10/open-closed/ — embasa: tempos de resposta menores em fechado, caudas maiores em aberto, omissão coordenada, colapso em sobrecarga com retentativas, malha aberta em testes.
- Marc Brooker, post sobre pools com balanceamento e Erlang C — https://brooker.co.za/blog/2020/08/06/erlang/ — embasa: M/M/c, probabilidade de esperar (≈13% com 5 servidores e ≈3,6% com 10 em ρ = 0,5), ganho de pooling, condição de estabilidade λ/(cμ) < 1.
- Marc Brooker, post sobre fila única × duas filas — http://brooker.co.za/blog/2025/03/25/two-queues/ — embasa: fila única × filas separadas; vence a fila única com trabalho fungível, perde com trabalho pré-comprometido.

**Sites/guias de referência**

- Performance Dynamics, *Universal Scalability Law* — http://www.perfdynamics.com/Manifesto/USLscalability.html — embasa: fórmulas C(N) e X(N) com α, β, γ; N_pico = √((1 − α)/β); retrogradação; ajuste por regressão não linear com pelo menos 6 pontos; redução a Amdahl com β = 0 e γ = 1.
- High Scalability, *Guerrilla Capacity Planning and the Law of Universal Scalability* — https://highscalability.com/guerrilla-capacity-planning-and-the-law-of-universal-scalabi/ — embasa: LUE sem necessidade de tempos de serviço de baixo nível; parâmetros de contenção e atraso de coerência.
- Wikipedia, *Amdahl's law* — https://en.wikipedia.org/wiki/Amdahl%27s_law — embasa: fórmula 1/((1 − p) + p/s), tetos numéricos, premissas e ressalvas (memória e E/S).
- Wikipedia, *Gustafson's law* — https://en.wikipedia.org/wiki/Gustafson%27s_law — embasa: ganho escalado S = N − s(N − 1), tempo fixo × tamanho fixo, limitações.
- Wikipedia, *Little's law* — https://en.wikipedia.org/wiki/Little%27s_law — embasa: L = λW, premissas (estacionariedade, ergodicidade), aplicação a subsistemas e λ efetivo com perdas.
- Wikipedia, *M/M/1 queue* — https://en.wikipedia.org/wiki/M/M/1_queue — embasa: L, W, Wq e distribuição exponencial do tempo no sistema; percentil derivado a partir da distribuição.
- Wikipedia, *M/M/c queue* — https://en.wikipedia.org/wiki/M/M/c_queue — embasa: fórmula C de Erlang, Wq = C/(cμ − λ) e condição de estabilidade.
- Wikipedia, *Kingman's formula* — https://en.wikipedia.org/wiki/Kingman%27s_formula — embasa: aproximação G/G/1 com termos de utilização, variabilidade e tempo de serviço; Pollaczek–Khinchine como caso de chegadas aleatórias (derivado aqui com ca² = 1, pois a página do M/G/1 não escreve a fórmula).
- Wikipedia, *M/G/1 queue* — https://en.wikipedia.org/wiki/M/G/1_queue — embasa: definição de ρ e condição de estabilidade do M/G/1 (fórmulas de média não aparecem na página).
