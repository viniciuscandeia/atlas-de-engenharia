---
assunto: "escalabilidade-e-performance"
topico: "elasticidade-e-autoscaling"
resumo: "Como ajustar capacidade à demanda de forma automática: laço de controle, escala reativa, por rastreamento de alvo, agendada, preditiva e por evento; escolha da métrica, tempo de reação × rampa de carga, estabilização contra oscilação, folga fixa, escala a zero, dependências que não escalam e falhas típicas."
quando_ler: "ao decidir se e como o sistema vai crescer e encolher sozinho, ao escolher a métrica que dirige a escala, ao dimensionar a folga fixa e os limites mínimo e máximo, ao ver o autoscaling oscilar ou reagir tarde, ao descobrir que escalar a camada de computação sobrecarregou o banco ou outra dependência"
relacionados: [escalabilidade-e-performance/01-fundamentos-de-desempenho-e-escalabilidade, escalabilidade-e-performance/03-leis-de-escalabilidade-e-teoria-de-filas, escalabilidade-e-performance/07-orcamento-de-latencia, escalabilidade-e-performance/11-escala-vertical-e-horizontal, escalabilidade-e-performance/12-servicos-stateless-e-externalizacao-de-estado, escalabilidade-e-performance/13-balanceamento-de-carga, escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/24-capacity-planning, escalabilidade-e-performance/26-antipadroes-e-limites-de-escalabilidade, resiliencia-e-tolerancia-a-falhas, mensageria-e-processamento-assincrono, custo-e-eficiencia, infraestrutura-e-runtime, observabilidade-e-operacao, banco-de-dados/17-replicacao-e-replicas-de-leitura]
---
# Elasticidade e autoscaling

## Conceitos

**Elasticidade** é a capacidade de acompanhar a demanda: acrescentar capacidade quando a carga sobe e retirá-la quando cai, sem intervenção humana, de modo que a capacidade fique perto da carga em cada instante. **Autoscaling** é o mecanismo que faz isso: um laço de controle realimentado que **mede** um sinal de carga, **decide** o tamanho desejado, **atua** (cria ou remove unidades) e **espera** o efeito aparecer antes de decidir de novo. Quem escolhe quantas instâncias existem é o laço, não o operador; por isso o projeto do laço (sinal, alvo, limites, atraso, estabilização) é o projeto da elasticidade.

A escala horizontal e vertical em si (o que significa clonar, dividir, esticar) está em [Escala vertical e horizontal](./11-escala-vertical-e-horizontal.md). Este tópico trata de **quando e quanto** escalar de forma automática. Pré-requisito: a camada elástica precisa ser clonável sem estado local ([Serviços stateless](./12-servicos-stateless-e-externalizacao-de-estado.md)).

**Estratégias de decisão**, em ordem crescente de antecipação:

| Estratégia | Como decide | Antecipa? | Ponto forte | Ponto fraco |
|---|---|---|---|---|
| Por limiar (regras/passos) | Se o sinal passa de X por Y segundos, soma ou subtrai uma quantidade fixa; depois fica inerte por um período | Não (reativa) | Simples e previsível | Limiares são por aplicação e exigem ajuste fino; mal ajustados, oscilam |
| Por rastreamento de alvo | Mantém o sinal perto de um valor-alvo, com tamanho proporcional: `desejado = ceil(prontas × sinal_das_prontas / sinal_alvo)` | Não (reativa) | Proporcional ao desvio, poucos parâmetros, comportamento de termostato | Só funciona com sinal que varia inversamente à capacidade |
| Agendada | Muda mínimo/máximo/tamanho em horários fixos | Sim (por calendário humano) | Cobre eventos conhecidos e ramp-ups previsíveis | Exige que alguém conheça o padrão; quebra quando o padrão muda |
| Preditiva | Prevê a carga a partir do histórico (padrões diários e semanais) e sobe antes dela | Sim (por padrão aprendido) | Esconde o tempo de inicialização longo | Não vê o que nunca aconteceu; precisa de histórico e de carga cíclica |
| Por evento/fila | Dimensiona pelo trabalho pendente (atraso de fila, itens por consumidor) | Parcial (a fila é carga já aceita) | Sinal direto para trabalho assíncrono | Tamanho absoluto da fila não é proporcional à frota (ver Regras) |

**Tempo de reação total.** Entre a carga subir e a capacidade nova atender há uma soma de atrasos em série:

```
T_reação = T_medição        (intervalo de publicação da métrica + janela de agregação)
         + T_decisão        (período do laço, mais persistência exigida do limiar)
         + T_provisionamento (alocar e iniciar a unidade)
         + T_inicialização   (carregar código, abrir conexões, aquecer caches, passar na verificação de prontidão)
         + T_registro        (entrar no balanceador e receber tráfego)
```

Essa soma, não o tempo de "criar uma instância", é o que se compara à rampa da carga. Uma revisão acadêmica de 2014 cita até 15 minutos para acrescentar uma máquina virtual em nuvens da época (valor datado; hoje contêineres e instâncias leves levam de segundos a poucos minutos, mas a soma acima continua dominada pela inicialização e pelo aquecimento, não pela criação). Enquanto `T_reação` não passou, o sistema opera com a capacidade antiga sob a carga nova: quem absorve essa janela é a **folga fixa**, a proteção contra sobrecarga ([resiliência](../resiliencia-e-tolerancia-a-falhas/)) e a fila.

**Folga e limites.** O laço opera entre um **mínimo** (piso de disponibilidade e de folga para o primeiro pico) e um **máximo** (teto de custo, de cota e de segurança contra descontrole). A **utilização-alvo** é a folga contínua: alvo baixo dá folga e custa mais; alvo alto dá eficiência e deixa pouco ar para a rampa.

**Estabilização e histerese.** Sinais de carga são ruidosos e o efeito de uma ação demora a aparecer. Sem amortecimento, o laço reage ao ruído e ao próprio efeito atrasado, e a frota oscila (cria, remove, cria). Os amortecedores clássicos: **banda de tolerância** (ignorar desvios pequenos em torno do alvo), **janela de estabilização** (na descida, usar o maior valor recomendado em uma janela móvel, de modo que a redução só ocorre depois de a recomendação ficar baixa por todo o período), **limite de taxa de mudança** (no máximo X unidades ou X% por intervalo), **período de inércia/cooldown** (nenhuma decisão do mesmo tipo logo após uma ação) e **aquecimento** (unidade nova não conta nas métricas agregadas até ficar pronta). Subir deve ser rápido e descer deve ser lento: a assimetria é deliberada, porque faltar capacidade custa disponibilidade e sobrar custa só dinheiro.

**Escala vertical automática.** Em vez de mudar o número de unidades, ajusta recursos por unidade (memória, CPU). Serve onde o horizontal é inviável (processo único, estado em memória) ou para dimensionar corretamente cada réplica. Custos: mudar o tamanho pode reiniciar a unidade, e o dimensionamento muito justo troca folga por risco de estouro de memória ou de estrangulamento de CPU. Os dois se complementam: o vertical define o tamanho certo da unidade; o horizontal define quantas.

**Escala a zero e partida a frio.** Escalar a zero remove toda a capacidade quando não há demanda, e a primeira requisição paga a **partida a frio**: baixar o artefato, iniciar o runtime, executar a inicialização (carregar classes, compilar, abrir conexões, preencher caches), e só então responder. É o caso extremo do `T_reação` somado à latência da própria requisição. A passagem 0→1 costuma ser tratada por um mecanismo diferente da passagem 1→N, porque com zero instâncias não existe métrica de utilização para ler: o sinal tem de vir de fora (chegada de requisição, item em fila).

**Dependências que não escalam junto.** Escalar uma camada multiplica a demanda sobre tudo que ela chama: banco de dados, filas, serviços externos, serviço de identidade, limites de conexão, cota de terceiros. O gargalo desloca-se para a dependência menos elástica, e o autoscaling da camada de cima, sem limite coordenado, passa a ser um amplificador de carga sobre ela.

## Regras

**Sinal e alvo**

1. **DEVE** dirigir a escala por um sinal que reflita **saturação** da capacidade e varie **inversamente e de forma aproximadamente proporcional** ao número de unidades quando a carga se distribui entre elas (utilização do recurso gargalo, requisições por segundo por unidade, atraso ou backlog de fila por consumidor; requisições em voo por unidade só quando o tempo de serviço é dominado pelo recurso da própria unidade, ver regra 19). Porque: o rastreamento de alvo calcula o novo tamanho por proporção; um sinal que não cai quando a frota cresce faz o laço crescer até o teto ou ficar parado.
2. **EVITAR** como sinal de escala: contagem total de requisições recebidas pelo balanceador (não depende da frota), latência (sobe com a carga, mas não de forma proporcional e é dominada por causas que capacidade não resolve, como dependência lenta) e tamanho absoluto de fila (não considera quantos consumidores existem, e escala demais enquanto a fila drena). Porque: esses sinais enganam o laço de controle. Normalizar por unidade (backlog por instância em serviço, requisições por instância) conserta o caso da fila e do volume.
3. **DEVERIA** medir capacidade em recursos (CPU, memória, concorrência) e não em requisições por segundo fixas. Porque: o custo por requisição muda com o tempo, com o cliente e com a versão; uma constante de QPS por instância envelhece. Quando o recurso gargalo não é CPU (conexões, descritores, threads, banda), usar esse recurso como sinal, ou o sinal de CPU ficará baixo enquanto o sistema satura.
4. **DEVE** escolher o alvo a partir de um teste de carga que revele o ponto onde a latência degrada (o "joelho"), e fixar a utilização-alvo **abaixo** dele pela folga exigida pela rampa (ver Decisões). Porque: o alvo é a decisão de folga; chutar 70% ou 50% sem medir é decidir a disponibilidade no escuro. Ver [Latência](./02-latencia-percentis-e-cauda.md) e [Leis de escalabilidade e filas](./03-leis-de-escalabilidade-e-teoria-de-filas.md).
5. **DEVE** excluir do cálculo do sinal as unidades que ainda não estão prontas e as que estão doentes ou travadas, ou então tratá-las de forma conservadora (na subida, supor consumo zero das unidades novas; na descida, supor consumo cheio das que faltam). O multiplicador tem de contar o mesmo conjunto do sinal: média só das prontas vezes a frota inteira repete a subida a cada ciclo até o máximo. Porque: unidade sem pronta puxa a média para baixo e faz o laço achar que há folga; unidade travada conta como capacidade que não existe.
6. **DEVE** tratar **ausência de métrica** como condição de alerta e ter política explícita (não escalar para baixo sem dados; manter ou subir). Porque: sem pontos de dados o laço fica cego e deixa de agir justamente quando algo quebrou no monitoramento. Ver [Observabilidade e operação](../observabilidade-e-operacao/).

**Atraso, estabilização e oscilação**

7. **DEVE** conhecer e medir `T_reação` ponta a ponta (da carga subir até a unidade nova receber tráfego com latência normal) e comparar com a rampa de carga esperada. Porque: é o único número que diz se escala reativa basta ou se é preciso folga fixa, agenda ou predição.
8. **DEVE** informar ao laço o tempo de aquecimento da unidade nova e impedir que a descida aconteça enquanto houver subida em curso. Porque: contar unidades ainda frias como capacidade, ou reduzir no meio de uma subida, é a receita de oscilação e de falta de capacidade.
9. **DEVE** tornar a **descida mais lenta e mais cautelosa que a subida**: janela de estabilização longa na redução, limite de taxa de remoção (por exemplo, no máximo metade da frota por intervalo, ou uma fração por minuto), banda de tolerância em torno do alvo. Porque: uma remoção errada derruba disponibilidade e dispara subida logo em seguida (efeito sanfona), com cada ida e volta pagando partida e aquecimento.
10. **DEVERIA** dimensionar a janela de estabilização da descida pelo **ciclo da carga**, não por um valor padrão: se há pico a cada poucos minutos, minutos bastam; se o pico é diário, a frota não deve cair abaixo do necessário para o próximo pico antes dele. Porque: reduzir agressivamente logo depois de um pico e precisar da capacidade de novo é a falha típica; a janela mais longa do sistema documentado em estudo de produção chega a dias.
11. **DEVE** adotar a banda de tolerância (histerese) quando o tamanho é pequeno, aceitando que a utilização observada fique longe do alvo com poucas unidades (arredondar para cima ao subir, recusar remover se o remanescente ultrapassaria o alvo). Porque: com 2 ou 3 unidades, remover uma muda a utilização em dezenas de pontos percentuais e o laço oscila entre dois tamanhos.
12. **EVITAR** múltiplas políticas que dirijam o mesmo recurso sem regra de composição clara. Quando houver mais de uma (por exemplo, rastreamento de alvo mais agendada mais preditiva), o tamanho deve ser o **máximo** entre elas na subida e a descida só ocorrer quando **todas** concordarem. Porque: a disponibilidade tem prioridade, e políticas que se contradizem geram oscilação.

**Folga, limites e proteção**

13. **DEVE** manter **folga fixa** além do autoscaling: mínimo ≥ capacidade para absorver o crescimento de carga durante `T_reação` e a perda de um domínio de falha (zona, rack, célula). Porque: o autoscaling reage depois; a folga é o que sustenta o sistema nesse intervalo. Ver [Capacity planning](./24-capacity-planning.md).
14. **DEVE** definir mínimo e máximo explícitos, com o máximo respaldado por cota (de conta, de rede, de dependências) e por orçamento, e **alertar quando a frota chega ao máximo**. Porque: o máximo é a proteção contra descontrole (laço defeituoso, vazamento que consome CPU sem trabalho útil), mas se for atingido em silêncio o sistema volta a ser estático sem ninguém perceber.
15. **DEVE** prover um **interruptor** (kill switch) para desligar o autoscaling e fixar o tamanho manualmente, simples, rápido e documentado. Porque: quando o laço amplifica uma falha (descontrole, dependência travada), a primeira ação do operador é congelá-lo.
16. **DEVE** distribuir a capacidade entre domínios de falha e rebalanceá-la, com mínimo por domínio. Porque: sem rebalanceamento, uma zona cresce muito mais que as outras e o isolamento de falhas se perde.
17. **DEVE** coordenar escala e descarte seletivo de carga (load shedding): o limiar de descarte deve ficar **acima** do de escala, e o sinal de escala não pode ser suprimido pelo próprio descarte. Porque: se o descarte mantém a CPU baixa, o sinal que dirige a escala nunca dispara; e a CPU deixa de indicar a distância até o limite de capacidade. Se o limiar não puder ficar acima, usar como sinal a taxa **oferecida** por unidade pronta (aceitas mais rejeitadas) dividida pela capacidade medida por unidade. Descarte e proteção em si: [Resiliência](../resiliencia-e-tolerancia-a-falhas/).

**Dependências e interações**

18. **DEVE** calcular antes de ligar o autoscaling o que a dependência suporta no **máximo** da frota: `máx_instâncias × conexões_por_instância ≤ min(pool útil da dependência, limite de conexões com folga)`, em que o pool útil vem do hardware dela ([acesso a dados](../banco-de-dados/11-acesso-a-dados-pela-aplicacao.md), regra 16), e o mesmo para taxa de chamadas, cota de terceiros e concorrência. Limitar o máximo da camada elástica ao que a dependência absorve, ou escalar a dependência junto, ou protegê-la com filas e limites. Porque: a dependência é o que satura primeiro; escalar a frente sem coordenar só aumenta a carga sobre o ponto mais frágil. Ver [Escala vertical e horizontal](./11-escala-vertical-e-horizontal.md) e [Replicação e réplicas de leitura](../banco-de-dados/17-replicacao-e-replicas-de-leitura.md).
19. **DEVE** garantir que, quando a dependência trava, o laço não responda criando mais unidades presas esperando-a: bloquear a **subida** (manter o tamanho e alertar) quando a fração de erros ou de prazos vencidos da dependência passar de um limiar; não usar concorrência como sinal em serviço que passa a maior parte do tempo esperando dependência, porque ela sobe justamente nesse estado; e ter prazo máximo em toda chamada, para que a unidade não segure recursos para requisição abandonada. Porque: com a dependência saturada, mais unidades não aumentam a vazão, só adicionam requisições presas e impedem a recuperação.
20. **DEVERIA** contar com o efeito de **cache frio** nas unidades novas: elas chegam sem cache e geram rajada de leituras ao armazenamento de origem. Aquecer antes de receber tráfego, entrar no balanceador de forma gradual (partida lenta) ou usar cache compartilhado. Porque: a subida de capacidade pode derrubar o backend por miss em massa ([Cache: modos de falha](./18-stampede-e-modos-de-falha-de-cache.md)). Sobre balanceamento de unidade nova, ver [Balanceamento de carga](./13-balanceamento-de-carga.md).
21. **DEVE** drenar na descida: tirar a unidade do balanceador, esperar as requisições em voo terminarem e só então encerrá-la; para consumidores de fila, proteger itens em processamento contra remoção ou devolvê-los à fila. Porque: remover unidade com trabalho em andamento gera erro visível ao usuário e trabalho duplicado. O detalhe do desligamento gracioso está em [Infraestrutura e runtime](../infraestrutura-e-runtime/); o dimensionamento de consumidores e a contrapressão em [Mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/).

**Antecipação**

22. **DEVERIA** usar escala **agendada** para eventos conhecidos (campanhas, horário comercial, fechamento, lançamento), definindo o mínimo e não o tamanho exato, e deixando a escala reativa acrescentar acima dele. Porque: o calendário é o dado mais barato e mais confiável sobre picos previsíveis.
23. **DEVERIA** usar escala **preditiva** quando a carga é cíclica (diária e semanal) **e** a inicialização é longa o bastante para o usuário perceber a escala reativa. Rodar primeiro em modo só-previsão, comparar com o realizado e só então deixar atuar; manter a reativa como piso, porque a preditiva só sobe e não cobre pico novo. Porque: ela esconde o atraso de inicialização, mas não vê padrões que nunca ocorreram (evento mensal, anual, pico único) nem picos curtos de poucos minutos.
24. **DEVE** repassar a previsão de **longo prazo** (meses, trimestres, crescimento orgânico) ao planejamento de capacidade, não ao autoscaling. Porque: o laço reage ao curto prazo; limites mínimo e máximo, cota e orçamento dependem de [Capacity planning](./24-capacity-planning.md). O custo de superprovisionamento e a otimização financeira ficam em [Custo e eficiência](../custo-e-eficiencia/).

**Escala a zero e partida a frio**

25. **DEVE** decidir explicitamente se o serviço tolera partida a frio antes de permitir escala a zero. Se a latência da primeira requisição importa (caminho interativo, SLO apertado), **EVITAR** escala a zero e manter ao menos uma unidade quente. Porque: a partida a frio soma segundos ou mais à primeira resposta e a requisição pode expirar.
26. **DEVE**, quando houver escala a zero, definir o sinal de ativação externo (chegada de demanda, item em fila), um período mínimo de retenção da última unidade (para não desligar e religar a cada intervalo de silêncio) e um mecanismo que **segure** requisições enquanto a primeira unidade sobe, em vez de rejeitá-las. Porque: a decisão 0→1 não tem métrica de utilização, e sem retenção ou espera o sistema oscila entre zero e um.
27. **DEVERIA** reduzir o custo da partida a frio no próprio artefato: menos trabalho na inicialização, carga preguiçosa só do que for usado, conexões estabelecidas fora do caminho crítico, e, onde a plataforma permitir, retomar a partir de uma imagem da memória já inicializada. Cuidado com o estado que a imagem congela: geradores de números aleatórios precisam ser reinicializados e conexões abertas antes da captura podem estar mortas e compartilhar estado de protocolo. Porque: reduz `T_inicialização` para toda escala, não só a de zero.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A carga cresce devagar em relação a `T_reação`, e a folga fixa cobre o crescimento nesse intervalo | Escala reativa por rastreamento de alvo | Acrescentar folga fixa, agenda ou predição (abaixo) |
| O sinal cai quando se adicionam unidades (utilização, requisições por unidade, atraso por consumidor; concorrência por unidade só sem espera por dependência) | Rastreamento de alvo sobre esse sinal | Normalizar por unidade, ou compor um sinal; se não der, regras por limiar com passos |
| Trabalho assíncrono por fila | Escalar por backlog por consumidor, com alvo = latência aceitável ÷ tempo médio de processamento por item | Escalar pela idade do item mais antigo, com limite máximo de consumidores |
| Pico conhecido (data, horário, campanha) | Agenda que define o **mínimo**, com a reativa acima | Folga fixa maior e teste de carga antes do evento |
| Carga cíclica diária/semanal e inicialização longa | Preditiva (primeiro só-previsão) com reativa como piso | Agendada, ou reduzir `T_inicialização` |
| Pico novo, único ou curto demais para a reação | Folga fixa + descarte seletivo + fila; aceitar degradação controlada | Capacidade reservada para o pico, com custo explícito |
| Dependência a jusante não escala (limite de conexões, cota de terceiro, banco com um escritor) | Teto na frota elástica calculado pela dependência, mais fila ou limite de taxa entre elas | Escalar a dependência antes e juntos; reavaliar o desenho |
| Latência da primeira requisição importa | Mínimo ≥ 1 unidade quente; sem escala a zero | Escala a zero com retenção, ativação externa e requisição retida |
| Uso intermitente, tolera segundos de espera, custo sensível | Escala a zero | Mínimo de uma unidade |
| Recurso gargalo é memória/estado e o horizontal não é viável | Ajuste vertical automático com margem contra estouro | Dividir o estado ([escala horizontal](./11-escala-vertical-e-horizontal.md)) |
| Frota muito pequena (2 a 4 unidades) | Banda de tolerância, mínimo por domínio de falha, passos de 1 unidade | Evitar proporcionalidade fina; fixar o tamanho |
| Descarte seletivo ativo | Limiar de descarte acima do de escala | Sinal de taxa oferecida por unidade pronta; sem nenhum dos dois, a escala nunca verá a carga |
| Dependência a jusante lenta ou com erros acima do limiar | Bloquear a subida, manter o tamanho e alertar | Subir só se a saturação medida é da própria unidade |

**Regra derivada para a folga** (dedução a partir das fontes, não fórmula de nenhuma delas):

```
g        = crescimento relativo da carga por minuto na pior rampa esperada
T        = T_reação em minutos (medido de ponta a ponta)
U_joelho = utilização em que a latência passa a degradar (teste de carga)
D        = número de domínios de falha (zonas)

U_alvo ≤ U_joelho / (1 + g × T)            # cobre a rampa durante a reação
U_alvo ≤ U_joelho × (D - 1) / D / (1 + g × T)   # e a perda de um domínio
```

Exemplo numérico: joelho em 80%, rampa de 5% por minuto, `T` = 8 min: `U_alvo ≤ 0,80 / 1,40 ≈ 57%`. Com 3 zonas, `≈ 38%`. Se esse alvo for caro demais, as únicas saídas honestas são reduzir `T` (menos inicialização, predição, agenda), reduzir `g` (amortecer a rampa na origem, fila) ou aceitar degradação controlada.

> Nota (posição minoritária): a revisão acadêmica de referência conclui que reativas não bastam e que a pesquisa deve focar em técnicas proativas. A prática de produção dominante nas fontes operacionais é o oposto: reativa como piso confiável, proativa (agenda, predição) como complemento, e folga fixa. A predição que só sobe, com a reativa tomando o máximo, preserva as duas posições.

> Nota (posição minoritária): a janela de estabilização da descida varia de alguns minutos (padrão típico de orquestradores de contêineres) a **dias** (jobs de produção no sistema de dimensionamento automático de um grande operador, onde a maioria dos jobs defere a descida por dois ou três dias). Não há contradição: a janela deve igualar o ciclo da carga e o custo de errar a descida.

> Nota (posição minoritária): latência como sinal de escala é desaconselhada por uma fonte (não proporcional à frota) e permitida por outra, que aceita sinais customizados como o percentil 95 do tempo de tratamento. A posição dominante é usar latência como **verificação** do alvo e do SLO, não como entrada proporcional do laço.

## Checklist

**Ao planejar**

- [ ] A camada a escalar é clonável sem estado local, e o tempo de inicialização foi medido.
- [ ] `T_reação` medido ponta a ponta e comparado à pior rampa esperada de carga.
- [ ] Sinal de escala escolhido porque varia inversamente com o número de unidades; normalizado por unidade quando necessário.
- [ ] Utilização-alvo derivada do ponto de degradação medido e da folga exigida pela rampa e pela perda de um domínio.
- [ ] Mínimo, máximo, cota e orçamento definidos; máximo calculado pelo que as dependências suportam.
- [ ] Política de descida: janela de estabilização, limite de taxa e drenagem definidos; janela compatível com o ciclo da carga.
- [ ] Agenda para eventos conhecidos; predição só se a carga for cíclica e a inicialização, longa.
- [ ] Decisão explícita sobre escala a zero e sobre a latência da partida a frio.
- [ ] Interruptor para desligar o autoscaling e fixar o tamanho.
- [ ] Interação com descarte seletivo, balanceador, cache e pool de conexões analisada.

**Ao revisar**

- [ ] Teste de carga com rampa realista mostrou a frota crescendo a tempo, sem estourar latência nem erro.
- [ ] Teste de pico instantâneo (degrau) mostrou o que absorve o intervalo antes da escala: folga, fila ou descarte.
- [ ] Teste de queda (pico, depois recuo e novo pico) mostrou ausência de oscilação e de remoção precoce.
- [ ] Alerta quando a frota atinge o máximo, quando falta métrica e quando o laço mudou de tamanho mais de N vezes por hora.
- [ ] Dependências observadas durante a escala: conexões, taxa, cota, latência a jusante.
- [ ] Unidades novas passam pela verificação de prontidão e pela entrada gradual antes de contarem na média.
- [ ] Remoção de unidade drena requisições em voo e itens de fila.
- [ ] Revisão periódica dos alvos: o custo por requisição e o padrão de tráfego mudaram?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Frota vai ao máximo e fica lá, e a latência não melhora | Sinal errado (não varia com a frota) ou gargalo em dependência: trocar o sinal, escalar o gargalo real |
| Frota sobe e desce em ciclos de poucos minutos (oscilação) | Janela de estabilização na descida, banda de tolerância, aquecimento contado, política de taxa |
| Escala "por tamanho da fila" cria excesso de consumidores enquanto a fila drena | Normalizar por consumidor: backlog por instância ÷ backlog aceitável |
| Média de utilização baixa, mas o sistema lento (unidades novas frias ou doentes na média) | Excluir não prontas e travadas do sinal; verificação de prontidão |
| Dependência a jusante cai quando a camada escala | Teto pela dependência; escalar a dependência; fila ou limite de taxa |
| Dependência travada e a frota cresce com requisições presas | Prazo em toda chamada; bloqueio da subida por erro da dependência; não usar concorrência como sinal; interruptor |
| Descarte seletivo mantém CPU baixa e a escala nunca dispara | Limiar de descarte acima do de escala, ou sinal de taxa oferecida por unidade pronta |
| Um pico leva a frota ao máximo em poucos ciclos, embora metade bastasse | Multiplicador conta só as prontas; enquanto há unidade aquecendo, não pedir mais que o já pedido |
| Redução agressiva depois do pico e falta de capacidade no pico seguinte | Janela de descida pelo ciclo da carga; mínimo agendado antes do próximo pico |
| Primeiro usuário após período ocioso espera segundos (partida a frio) | Manter unidade quente; reduzir inicialização; reter requisição na partida |
| Tudo escala ao mesmo tempo no começo do dia e o cache de origem derrete | Aquecimento, entrada gradual, escala agendada escalonada |
| Predição "acertou" no dia comum e errou no evento incomum | Agenda para o evento; reativa como piso; revisar a previsão periodicamente |
| Máximo foi atingido semanas atrás e ninguém viu | Alerta de frota no teto; revisão de cota e orçamento |
| Uma zona concentra a maior parte da frota | Rebalanceamento entre domínios, mínimo por domínio |
| Sinal de escala depende de métrica com atraso de minutos e o laço age sobre dado velho | Métrica de resolução fina; contar `T_medição` em `T_reação` |
| Frota de 2 instâncias pula entre 2 e 3 a cada ciclo | Banda de tolerância; fixar tamanho; passo de uma unidade |

## Exemplo agnóstico

Camada de aplicação sem estado, em três domínios de falha, atrás de um balanceador, com banco de 48 núcleos que aceita no máximo 600 conexões. Pior rampa observada: 5% por minuto; `T_reação` medido: 8 min (2 de medição e decisão, 1 de provisionamento, 4 de inicialização e aquecimento, 1 de registro). Joelho de utilização medido: 80%.

```
# 1. Orçamento de conexões da dependência (regra 18)
pool_útil  = 48 × 2 = 96                        # ponto de partida pelo hardware; validar por teste (banco-de-dados/11, regra 16)
pool_total = min(96, 600 × 0,8) = 96            # o limite configurado é teto, não alvo
conexões_por_instância = 4
máx_instâncias ≤ 96 / 4 = 24                    # para crescer além disso: intermediário de conexões

# 2. Alvo pela regra derivada
U_alvo = 0,80 / (1 + 0,05 × 8) × (3 - 1) / 3 ≈ 0,38
# Alvo muito caro. Alternativa: reduzir T (inicialização em 4 → 2 min) e usar agenda.
# Com T = 6: 0,80 / 1,30 × 2/3 ≈ 0,41 ; aceito 0,45 mais descarte para o excedente raro.

# 3. Política
política "rastreamento de alvo":
  sinal         = utilização média de CPU das instâncias PRONTAS     # excluir não prontas
  alvo          = 0,45
  tolerância    = ±10% do alvo                                       # banda
  aquecimento   = 4 min       # instância nova não conta no sinal nem no multiplicador, e bloqueia descida
  subida        = sem espera, no máximo o dobro do tamanho que a frota tinha no início do minuto
  descarte      = a partir de 0,70 de CPU     # acima do alvo (0,45), abaixo do joelho (0,80): a escala vê a carga antes
  bloqueio      = sem subida se > 10% das chamadas ao banco falham ou vencem o prazo
  descida       = estabilização 30 min (maior recomendação da janela),
                  máx. 20% da frota por 5 min,
                  drenagem do balanceador 60 s antes de encerrar

limites:
  mínimo = max(6, 2 por domínio)            # perda de um domínio ainda deixa 4
  máximo = 24                               # pelo orçamento de conexões
  alerta quando tamanho = máximo por 10 min
  interruptor: congela a política e fixa tamanho manual

agenda:
  dias úteis 07:30 → mínimo 12              # sobe antes do pico das 09:00; a reativa soma acima
  evento "campanha X" 2026-12-10 → mínimo 20

# 4. Consumidores de fila (sinal por consumidor)
backlog_aceitável_por_consumidor = latência_aceitável / tempo_médio_por_item
                                 = 10 s / 0,1 s = 100 itens
backlog_por_consumidor           = itens_na_fila / consumidores_em_serviço
                                 = 1500 / 10 = 150
desejado = ceil(10 × 150 / 100) = 15
mínimo 2, máximo limitado pela dependência a jusante

# 5. Laço (pseudocódigo)
a cada 15 s:
  # doentes não entram em nenhuma das duas contagens: são substituídas, não escaladas
  prontas = instâncias prontas; aquecendo = instâncias subindo dentro do prazo de aquecimento
  úteis   = prontas + aquecendo
  se úteis < mínimo: subir ao mínimo                             # vale mesmo sem sinal ou com subida bloqueada
  se prontas == 0: manter tamanho; alertar; próximo ciclo        # sem média possível; não é "carga zero"
  sinal = média(utilização das prontas, janela 1 min)
  # pronta sem métrica: conta como 0 se o resultado for subir, como 100% do alvo se for descer
  se sinal ausente: manter tamanho; alertar se > 2 ciclos; próximo ciclo
  # tráfego zero é sinal = 0, medido e válido: leva ao mínimo pela descida normal

  desejado = ceil(prontas × sinal / alvo)                        # NÃO úteis × sinal: contaria a mesma falta de novo
  se |sinal/alvo - 1| ≤ tolerância: desejado = úteis
  se aquecendo > 0: desejado = max(desejado, úteis)              # espera o que já pediu; sobe mais só se faltar
  desejado = clamp(mínimo, máximo, desejado)
  registrar recomendação                                         # já dentro dos limites
  se desejado > úteis:
      se dependência acima do limiar de falha: manter; alertar
      senão: tamanho_novo = min(desejado, 2 × tamanho_no_início_do_minuto, máximo)
  senão:                                                         # descida nunca aumenta a frota
      tamanho_novo = max(min(úteis, maior recomendação dos últimos 30 min), limite de 20% por 5 min, mínimo)

# 10 prontas a 90%: desejado 20. Durante os 4 min de aquecimento, as mesmas 10 a 90% continuam dando 20.
```

Teste obrigatório antes de produção: degrau de 5% por minuto por 20 min (frota cresce sem erro?), degrau instantâneo de +30% (quem absorve: folga, fila ou descarte?), pico-recuo-pico em 40 min (sem oscilação nem remoção precoce), dependência lenta (frota não cresce em torno dela).

## Referências

**Livros**

- Betsy Beyer, Niall Murphy, David Rensin, Kent Kawahara, Stephen Thorne (orgs.), *The Site Reliability Workbook*, cap. 11 "Managing Load" — https://sre.google/workbook/managing-load/ — embasa: armadilhas do autoscaling (instâncias doentes distorcendo a média, dependência que escala menos, descontrole por defeito, laço de realimentação com balanceamento e descarte), práticas recomendadas (sinal observado pelo balanceador, limites mínimo e máximo, interruptor, análise de dependências, limiar de descarte acima do de escala, rebalanceamento entre zonas) e a distinção escala × descarte.
- Betsy Beyer, Chris Jones, Jennifer Petoff, Niall Murphy (orgs.), *Site Reliability Engineering*, cap. 21 "Handling Overload" — https://sre.google/sre-book/handling-overload/ — embasa: medir capacidade em recursos (CPU) e não em requisições por segundo, prazo e limite de tentativas contra amplificação por retentativa. O capítulo não trata autoscaling.

**Artigos/papers**

- Tania Lorido-Botran, Jose Miguel-Alonso, Jose A. Lozano, *A Review of Auto-scaling Techniques for Elastic Applications in Cloud Environments* (Journal of Grid Computing, 2014) — https://www3.cs.stonybrook.edu/~anshul/courses/cse591_s16/autoscaling_survey.pdf (cópia de pré-publicação distribuída em material de curso) — embasa: taxonomia (limiar, controle, aprendizado por reforço, teoria de filas, séries temporais), definição de regras por limiar com persistência e inércia, cooldown contra oscilação, atraso de aquisição de máquina (valor de 2014), reativa × proativa.
- Krzysztof Rzadca et al., *Autopilot: Workload Autoscaling at Google* (EuroSys 2020) — https://homepages.dcc.ufmg.br/~cunha/teaching/20221/cloudcomp/readings/10-readings/rzadca20autopilot.pdf (cópia em material de curso) — embasa: escala horizontal e vertical combinadas, recomendação bruta por utilização-alvo, suavização (descida diferida pelo máximo recomendado na janela, decaimento lento, adiamento de mudanças pequenas, limite de crescimento pela fração de unidades inicializando), janela de descida de dias na prática, trade-off entre folga e estouro de memória.

**Blogs**

- Amazon Builders' Library, *Using load shedding to avoid overload* — https://builder.aws.com/content/3Eun1EEyX6p2e3VYNyRLSJzLuMV/using-load-shedding-to-avoid-overload — embasa: descarte mal configurado pode desligar a escala reativa; CPU deixa de indicar distância do limite quando há descarte; limites dimensionados para perder uma zona; amplificação por retentativas.
- Marc Brooker, *Metastability and Distributed Systems* — https://brooker.co.za/blog/2021/05/24/metastable.html — embasa: laço sustentador de falha (sobrecarga, retentativa, cache), folga como proteção.
- Marc Brooker, *Resource Management in Aurora Serverless* — https://brooker.co.za/blog/2024/07/29/aurora-serverless.html — embasa: escala vertical no próprio local, sinais de pressão (CPU, memória, conjunto de trabalho), controle por unidade de quão rápido cada carga cresce, previsibilidade acima de escala máxima, degradação graciosa quando o otimizador global não responde.
- Marc Brooker, *Lambda Snapstart, and snapshots as a tool for system builders* — https://brooker.co.za/blog/2022/11/29/snapstart.html — embasa: componentes da partida a frio e retomada a partir de imagem da memória, com os cuidados com aleatoriedade, conexões e movimentação de dados.

**Sites/guias de referência**

- Documentação do Kubernetes, *Horizontal Pod Autoscaling* — https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/ — embasa: laço periódico (padrão de 15 s), fórmula proporcional, tolerância padrão de 10%, tratamento de unidades não prontas e de métrica ausente, janela de estabilização da descida (padrão de 300 s), políticas de taxa de mudança, escala a zero com métrica externa ou de objeto, oscilação.
- AWS, *Target tracking scaling policies for Amazon EC2 Auto Scaling* — https://docs.aws.amazon.com/autoscaling/ec2/userguide/as-scaling-target-tracking.html — embasa: critério de métrica (proporcional à capacidade), métricas que não funcionam (contagem no balanceador, latência, tamanho absoluto de fila), aquecimento, arredondamento, descida mais gradual, composição de várias políticas, ausência de dados.
- AWS, *Scaling cooldowns for Amazon EC2 Auto Scaling* — https://docs.aws.amazon.com/autoscaling/ec2/userguide/ec2-auto-scaling-scaling-cooldowns.html — embasa: cooldown × aquecimento, bloqueio de descida durante subida, atrasos por drenagem e por ganchos de ciclo de vida.
- AWS, *Scaling policy based on Amazon SQS* — https://docs.aws.amazon.com/autoscaling/ec2/userguide/as-using-sqs-queue.html — embasa: backlog por instância, backlog aceitável = latência aceitável ÷ tempo por item, exemplo numérico, proteção de itens em processamento na descida.
- AWS, *Predictive scaling for Amazon EC2 Auto Scaling* — https://docs.aws.amazon.com/autoscaling/ec2/userguide/ec2-auto-scaling-predictive-scaling.html e https://docs.aws.amazon.com/autoscaling/ec2/userguide/predictive-scaling-policy-overview.html — embasa: histórico mínimo, só-previsão antes de atuar, pré-lançamento, preditiva só sobe, composição pelo máximo com a dinâmica, premissa de frota homogênea.
- Google Cloud, *Scaling based on predictions* — https://docs.cloud.google.com/compute/docs/autoscaler/predictive-autoscaling — embasa: padrões diários e semanais, não prevê eventos mensais, anuais ou únicos nem picos curtos, reativa como piso, requisito de histórico.
- Knative, *KPA-specific settings* — https://knative.dev/docs/serving/autoscaling/kpa-specific/ — embasa: janela estável e janela curta de "pânico" para rajadas, sem descida durante a rajada, limites de taxa de subida e descida.
- Knative, *Configuring scale to zero* — https://knative.dev/docs/serving/autoscaling/scale-to-zero/ — embasa: período de retenção da última unidade, período de graça, opção de desligar escala a zero.
- KEDA, *Scaling Deployments* — https://keda.sh/docs/latest/concepts/scaling-deployments/ — embasa: separação 0↔1 (ativação) × 1↔N, limiar de ativação, comportamento em falha do gatilho, pausa e interruptor, desligamento gracioso de trabalho longo.
