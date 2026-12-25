---
assunto: dominios-especializados
topico: jogos-e-simulacao
resumo: "Projeto de software que avança um estado de mundo em passos de tempo sob orçamento fixo por ciclo: laço fixo, ECS e dados, memória por quadro, determinismo, sincronização em rede, anti-trapaça, persistência e simulação por eventos discretos."
quando_ler: "ao projetar um jogo, um mundo compartilhado em rede, um simulador (por passo ou por eventos) ou qualquer sistema que precise reproduzir uma execução ou manter vários clientes concordando sobre um estado que muda continuamente"
relacionados: [dominios-especializados/01-fundamentos-e-criterio-de-entrada, dominios-especializados/02-sistemas-de-tempo-real, dominios-especializados/03-embarcados-e-iot]
---
# Jogos e simulação

## Conceitos

**Simulação interativa** é um programa que avança um estado de mundo em passos de tempo e apresenta o resultado, sob um orçamento fixo por ciclo (por exemplo, 16,6 ms para 60 ciclos por segundo). Perder o orçamento é um defeito visível, não só lentidão. Teoria de escalonamento e garantias de prazo ficam em [Sistemas de tempo real](./02-sistemas-de-tempo-real.md); aqui trata-se do que é específico de mundos simulados.

**Modelo mental central: três relógios separados.**

- Relógio de **simulação**: avança em passos de duração constante (`dt`). É a verdade do mundo.
- Relógio de **apresentação**: taxa variável de quadros desenhados. Só lê a simulação, nunca a altera.
- Relógio de **rede**: taxa de envio e recebimento, independente dos dois anteriores.

**Passo fixo com acumulador.** Cada quadro soma o tempo real decorrido a um acumulador. Enquanto o acumulado for maior ou igual a `dt`, executa-se um passo de simulação e subtrai-se `dt`. O resto (`alpha = acumulador / dt`) é a fração entre o estado anterior e o atual, usada para interpolar na apresentação. Passo variável (usar o tempo do quadro como `dt`) muda o comportamento numérico conforme a taxa de quadros: molas explodem, corpos atravessam paredes, execuções divergem entre máquinas.

**Espiral da morte.** Se simular um passo custa mais que `dt` de tempo real, o acumulador cresce mais rápido do que é consumido, exigindo mais passos por quadro, o que atrasa ainda mais. Defesas: limitar o tempo de quadro consumido e o número de passos por quadro (o jogo desacelera em vez de travar) e manter folga de desempenho.

**Entidade-componente-sistema (ECS).** Entidade é um identificador. Componente é dado puro, sem comportamento. Sistema é uma função aplicada a todas as entidades que têm determinado conjunto de componentes. Armazenamento típico: tabelas por combinação de componentes (rápidas para iterar, caras para mudar a composição) ou um conjunto esparso por componente (rápido para adicionar e remover, mais lento para consultas com vários componentes). **Projeto orientado a dados** é o princípio mais geral: estruturar o código pela forma e pela transformação dos dados, não por objetos que modelam o domínio. O ganho vem de **localidade de cache**: a CPU traz blocos (linhas de cache, na ordem de 64 bytes) da memória, e percorrer arrays contíguos de um só tipo de dado evita esperas de centenas de ciclos.

**Determinismo de simulação.** Mesmo estado inicial + mesmas entradas + mesmo `dt` = mesmo estado final, bit a bit. Habilita repetição (replay), teste de regressão, sincronização por entradas e reversão com reexecução.

**Modelos de sincronização em rede** (a decisão mais estrutural do domínio):

1. **Passo travado determinístico (lockstep):** só entradas trafegam; cada máquina simula tudo. Banda independe do número de objetos.
2. **Servidor autoritativo com instantâneos:** o servidor simula; clientes enviam entradas e recebem estado (completo ou delta) que interpolam.
3. **Servidor autoritativo com predição no cliente:** como o item 2, mais simulação local especulativa da própria entidade, reconciliada quando o estado oficial chega.
4. **Reversão com reexecução (rollback):** variante de determinismo em que cada ponta simula sem esperar, prevendo as entradas do outro; se a previsão falhar, restaura um estado salvo e reexecuta os passos com a entrada correta.

**Predição + reconciliação + interpolação + compensação de latência** resolvem problemas diferentes e se complementam:

- *Predição* (própria entidade): aplica a entrada localmente de imediato; cada entrada leva um número de sequência.
- *Reconciliação*: o estado do servidor informa até qual entrada foi processado; o cliente adota o estado oficial e reaplica as entradas ainda não confirmadas.
- *Interpolação de entidades remotas*: exibe os outros alguns instantes no passado, entre dois estados recebidos; movimento suave ao custo de atraso visual.
- *Compensação de latência no servidor*: ao resolver uma ação de precisão (disparo), o servidor reconstrói o mundo no instante que o atirador via e valida ali.

Artefatos: predição errada causa correção visível (puxão); interpolação mostra os outros no passado; compensação faz o alvo ser atingido depois de já ter se protegido, a poucos ms (o custo aceito para o atirador não errar o que mirou).

**Gestão de interesse.** Cada cliente só recebe e processa o que lhe é relevante (área de interesse, por grade, árvore espacial ou regiões), reduzindo banda e superfície de trapaça.

**Simulação fora de jogos.** *Por eventos discretos*: uma lista de eventos futuros, ordenada por tempo (fila de prioridade); o relógio salta direto para o próximo evento, pois nada muda entre eventos. *Por passo de tempo*: o estado é atualizado a cada fatia. Eventos discretos é mais rápido quando o sistema é esparso em mudanças; passo de tempo serve a processos contínuos (equações diferenciais) e a mundos onde tudo muda a cada instante. Aleatoriedade vem de gerador pseudoaleatório com semente, o que permite reexecutar exatamente. Resultados de métricas vêm de várias réplicas independentes com intervalo de confiança, descartando o período de aquecimento.

## Regras

### Laço principal e orçamento

1. **DEVE** simular em passo fixo com acumulador e desacoplar a apresentação. Porque: passo variável quebra estabilidade numérica, determinismo e sincronização em rede.
2. **DEVE** limitar o tempo de quadro consumido pelo acumulador (por exemplo, descartar o excedente acima de ~250 ms) e o número de passos por quadro. Porque: impede a espiral da morte após pausas, trocas de janela e picos.
3. **DEVE** interpolar (ou extrapolar com cuidado) o estado apresentado usando `alpha`. Porque: sem isso o movimento treme quando `dt` não é múltiplo do intervalo de quadro.
4. **DEVE** escolher `dt` pequeno o bastante para fidelidade e maior que o custo de um passo na pior máquina-alvo. Porque: abaixo disso a simulação nunca alcança o tempo real.
5. **DEVE** definir um orçamento explícito por subsistema (entrada, simulação, rede, preparação de desenho, desenho, áudio) somando menos que o ciclo, com folga, e medir o pior quadro, não a média. Porque: o usuário percebe o pior quadro e o ritmo irregular, não a média.
6. **DEVERIA** separar taxa de quadros apresentados do ritmo de entrega (ritmo de quadros): quadros igualmente espaçados a 30 batem quadros irregulares a 45. Porque: irregularidade é percebida como engasgo.
7. **DEVERIA**, sob estouro, degradar de forma graduada: reduzir qualidade de apresentação, depois frequência de subsistemas não críticos (IA, efeitos), e só por último a simulação. Porque: a simulação é a verdade do mundo e do determinismo.
8. **EVITAR** que a simulação leia relógio de parede, taxa de quadros ou estado da apresentação. Porque: cria dependência de máquina e de renderização.

### Estado, ECS e dados

9. **DEVE** só adotar ECS/projeto orientado a dados quando houver muitas entidades homogêneas processadas todo passo, ou composição de comportamento muito variada (muitas combinações de capacidades). Porque: o ganho é de localidade e de composição; para poucas dezenas de objetos o custo de aprender e de integração não compensa.
10. **DEVE** medir antes de reestruturar dados por cache (perfil de falhas de cache). Porque: otimizar código pouco executado só complica.
11. **DEVERIA** preferir composição a herança para comportamentos combináveis. Porque: hierarquias profundas engessam novas combinações.
12. **DEVERIA** separar dados quentes (lidos todo passo) de frios (raros). Porque: cada entidade ocupa menos linhas de cache.
13. **DEVE** declarar explicitamente a ordem de execução dos sistemas e o que cada um lê e escreve. Porque: ordem implícita gera atraso de um passo e comportamento não reprodutível; leituras/escritas declaradas permitem paralelizar sistemas sem conflito por tarefas dentro do quadro.
14. **DEVERIA** aplicar mudanças estruturais (criar/destruir entidade, adicionar/remover componente) em buffer de comandos ao fim da fase, não durante a iteração. Porque: invalida iteradores e depende de ordem.
15. **EVITAR** estruturas especializadas (árvores, grafos espaciais) forçadas dentro do armazenamento de componentes. Porque: ECS não é o ponto forte delas; mantenha-as ao lado, referenciadas por identificador.
16. **EVITAR** ponteiros crus entre entidades. Porque: entidades morrem; use identificador com geração (índice + contador) e valide no uso.

### Memória

17. **DEVE** pré-alocar no carregamento e não alocar nem liberar no caminho quente (passo e desenho). Porque: alocadores gerais têm custo imprevisível e fragmentam.
18. **DEVERIA** usar arena por quadro (ponteiro que avança, reinicia em bloco ao fim do quadro) para dados temporários e pool de tamanho fixo com lista livre para objetos de vida curta e muito criados (partículas, projéteis). Porque: criar e destruir custa O(1) e não fragmenta.
19. **DEVE** definir a política para pool cheio (recusar, substituir o menos relevante, ou crescer fora do caminho quente) e inicializar totalmente o objeto reutilizado. Porque: pool subdimensionado falha e objeto reaproveitado carrega valor antigo.
20. **DEVERIA**, em ambientes com coleta de lixo, zerar referências ao devolver ao pool e evitar alocação por quadro (concatenação de texto, funções anônimas, coleções temporárias). Porque: pausas do coletor viram quadros perdidos.

### Entrada, eventos e comandos

21. **DEVE** amostrar a entrada uma vez por passo de simulação e traduzi-la em **comando** (estrutura pequena e serializável: passo, número de sequência, estado dos controles). Porque: o mesmo objeto serve para predição, envio, repetição e teste.
22. **DEVERIA** enviar estado dos controles amostrado por passo, não eventos de apertar/soltar. Porque: garante que a mesma entrada vale no mesmo passo em todas as pontas.

### Determinismo

23. **DEVE** tratar determinismo como requisito de arquitetura decidido no início, quando o modelo for lockstep, rollback, repetição por entradas ou teste por repetição. Porque: não se adiciona depois.
24. **DEVE** usar uma única fonte de aleatoriedade da simulação, com semente, cujo estado faz parte do estado salvo; aleatoriedade da apresentação usa outra fonte. Porque: consumir a fonte da simulação por algo visual dessincroniza.
25. **DEVE** iterar em ordem estável (nunca em ordem de endereço, de hash não ordenado ou de término de tarefa concorrente) e resolver empates por identificador. Porque: ordem de iteração é a causa mais comum de divergência.
26. **DEVE**, quando o determinismo for exigido **entre máquinas**, fixar modo de ponto flutuante (precisão, arredondamento, tratamento de denormais) na inicialização e verificar a cada passo; usar o mesmo binário e arquitetura, desabilitar fusão multiplicação-soma e aproximações de inversa, e usar funções transcendentais próprias; ou usar aritmética de ponto fixo/inteira. Porque: compiladores, arquiteturas e bibliotecas matemáticas arredondam de forma diferente; entre versões de depuração e produção também.
27. **EVITAR** paralelismo cuja ordem de combinação altera o resultado (somas de ponto flutuante em ordem de término) e solvers cujo número de iterações depende do desempenho da máquina. Porque: quebram a reprodutibilidade.
28. **DEVERIA** incluir cálculo periódico de soma de verificação do estado em todas as pontas e abortar com dump ao divergir. Porque: divergência silenciosa é detectada tarde e é quase impossível de depurar depois.

### Rede

29. **DEVE** partir de que o cliente não é confiável: o servidor valida e decide tudo que afeta outros jogadores. Porque: um cliente adulterado pode declarar vida, posição ou ações impossíveis.
30. **DEVE**, em jogo de ação com estado contínuo, em que o dado novo substitui o antigo, usar transporte não confiável e sem ordenação para estado e entradas, com numeração de sequência e confirmações no cabeçalho, e confiabilidade seletiva só para eventos que não podem se perder (reenviados pela aplicação com identificador próprio). Porque: retransmissão e entrega em ordem pausam o fluxo, e o dado mais novo costuma ser o único útil. Em jogo por turnos ou de ritmo lento, canal confiável e ordenado basta. Confira antes que transporte cada plataforma-alvo oferece: em navegador não há datagrama cru.
31. **DEVE** incluir em cada pacote de entradas todas as entradas ainda não confirmadas. Porque: perda de um pacote não causa espera nem retransmissão.
32. **DEVE** manter no cliente que prediz um histórico de entradas desde a última confirmada, e reaplicá-lo sobre cada estado oficial. Porque: é a reconciliação.
33. **DEVE** interpolar entidades remotas com atraso de renderização suficiente para as perdas seguidas que decidiu tolerar: (perdas + 1) × intervalo de envio + margem de jitter. Para duas perdas, 3 intervalos (a 10 envios por segundo, 300 ms + margem). Porque: com menos, o buffer esvazia e aparece engasgo.
34. **DEVERIA** suavizar correções de predição com um desvio de erro visual que decai ao longo do tempo (rápido para erros grandes, suave para pequenos), sem alterar a simulação. Porque: evita o puxão.
35. **DEVERIA** deixar o cliente simular à frente do servidor por meia ida e volta mais um passo de colchão, e ajustar o ritmo de simulação (um pouco mais rápido ou lento) conforme o servidor reporta falta ou sobra de entradas. Porque: as entradas chegam antes de serem necessárias sem acúmulo de atraso.
36. **DEVERIA** quantizar o estado replicado (faixas limitadas, inteiros, rotação com o maior componente omitido) e codificar em delta contra uma linha de base **confirmada** pelo receptor; objetos que pararam são reenviados com prioridade até a confirmação. Porque: reduz banda em ordens de grandeza sem depender de estado perdido.
37. **DEVERIA** priorizar com acumulador de prioridade por objeto e por cliente, preenchendo cada pacote até um orçamento de bytes ajustável pela condição da rede. Porque: objetos importantes vão primeiro e todos acabam sendo atualizados.
38. **DEVERIA** reduzir a taxa de envio quando a rede piora (modo bom/modo ruim com retorno cauteloso). Porque: datagrama cru não tem controle de congestionamento próprio. Se o transporte escolhido já o tiver, ajuste a taxa pelo sinal dele.
39. **DEVE** limitar a compensação de latência a um máximo calibrado por jogo (200 ms, por exemplo) e derivar o instante no servidor, do último instantâneo que o cliente confirmou, não de carimbo declarado por ele. Porque: sem teto, jogadores com latência alta ou forjada punem os demais.
40. **DEVE** implementar gestão de interesse por cliente em mundos grandes e não enviar o que o jogador não poderia perceber. Porque: reduz banda, CPU e a informação disponível a quem trapaceia (revelar posições ocultas).

### Persistência e sessões

41. **DEVE** versionar explicitamente formatos de salvamento, de repetição e de protocolo de rede e manter migrações. Porque: dados salvos sobrevivem a muitas versões de código.
42. **DEVERIA** separar estado salvável (identificadores, valores) de estado derivado/recriável (caches, ponteiros, recursos carregados). Porque: salvar só o necessário simplifica migração e restauração.
43. **DEVE**, para repetição por entradas, atrelar a repetição à versão exata do código da simulação (ou gravar instantâneos periódicos mais eventos). Porque: qualquer mudança de regra invalida a reprodução por entradas.
44. **DEVERIA** gravar repetição por instantâneos periódicos mais entradas, permitindo busca no tempo e tolerância a pequenas mudanças. Porque: avançar desde o início é lento e frágil.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Estado enorme, comandos pequenos (muitas unidades, tempo real estratégico), conexões de qualidade parecida, simulação determinística garantida | Passo travado determinístico (só entradas trafegam) | Instantâneos do servidor |
| Ação com muitos jogadores, conexões heterogêneas, entradas e saída livres, trapaça relevante | Servidor autoritativo com instantâneos e interpolação | Passo travado se o estado não couber na banda |
| Resposta imediata do próprio personagem é crítica e o movimento é reproduzível nas duas pontas | Servidor autoritativo + predição + reconciliação | Só interpolação, aceitando atraso de entrada |
| Poucos participantes (tipicamente 2), estado pequeno e salvável, simulação determinística e barata de reexecutar (jogos de luta) | Reversão com reexecução | Servidor autoritativo com predição |
| Simulação não é barata de reexecutar muitos passos por quadro | Não usar rollback; usar predição limitada a parte do estado | Reduzir o escopo reexecutado |
| Ações de precisão em tempo (disparo) com latência dos jogadores variável | Compensação de latência no servidor, com teto | Resolver no tempo do servidor, aceitando ações que "erram" |
| Jogo cooperativo sem competição e sem risco de trapaça relevante | Cliente pode ter mais autoridade (menos código de validação) | Servidor autoritativo |
| Mundo grande ou muitos jogadores por instância | Gestão de interesse (grade, árvore espacial) + priorização | Replicação completa (só para instâncias pequenas) |
| Pico de CPU/banda no servidor, jogo competitivo | Taxa de ciclo alta (~60 a 128) só no modo que exige; demais em ~20 a 30 | Taxa única e menor |
| Taxa de envio menor que a de simulação | Interpolar com curva que usa velocidade, e/ou reduzir `dt` de envio | Aumentar a taxa de envio e comprimir mais |
| Muitas entidades homogêneas por passo | ECS por tabelas (iteração rápida) | Conjunto esparso se composição muda muito |
| Poucas entidades heterogêneas, lógica complexa | Objetos com composição simples | ECS só se a variedade de combinações crescer |
| Servidor de jogo com estado em memória | Uma instância por partida/região, alocação por sessão, escala por número de sessões, implantação drenando partidas em andamento (sem reiniciar no meio) | Serviço stateless comum (ver [escalabilidade-e-performance](../escalabilidade-e-performance/)) |
| Processo esparso em mudanças (filas, logística, redes) | Simulação por eventos discretos | Passo de tempo para processos contínuos e densos |
| Simulação mais rápida que tempo real | Relógio lógico; sem dormir; passo fixo ou salto até o próximo evento | Tempo real só quando houver interação |

> Nota (posição minoritária): parte dos autores recomenda extrapolação (dead reckoning) para objetos previsíveis (veículos rápidos) em vez de interpolação atrasada; o consenso para ação de movimento brusco é interpolar entidades remotas e prever só a própria entidade. Outra divergência: determinismo entre máquinas heterogêneas é tratado por alguns como inviável com ponto flutuante nativo; adote ponto fixo se o modelo depender dele e a plataforma-alvo for mista.

> Nota: a compensação de latência favorece o atirador (o alvo pode ser atingido após se proteger); alguns projetos preferem limitar o teto a valores baixos para proteger o alvo. É decisão de jogabilidade registrada, não correção técnica.

## Servidor de jogo, sessões, confiança e testes

**Servidor dedicado com estado em memória** difere de um serviço comum: o estado da partida vive no processo, logo (a) a unidade de escala é a sessão (partida), não a requisição; (b) o balanceamento é por alocação (pareamento escolhe uma instância e informa o endereço ao cliente), não por distribuição de requisições; (c) a implantação precisa drenar partidas ou aceitar interrompê-las; (d) falha do processo perde a partida (mitigação: instantâneos periódicos externos, se o custo da perda justificar); (e) a latência de jogo exige colocar instâncias perto dos jogadores. Pareamento é um serviço separado que enfileira, agrupa por critérios (habilidade, região, latência) e reserva uma instância. Sessões do jogador (identidade, reentrada em partida em andamento) pertencem a esse serviço; ver [identidade-e-acesso](../identidade-e-acesso/).

**Anti-trapaça por projeto** (modelo de confiança cliente-servidor; abuso e fraude em geral ficam em [seguranca-por-design](../seguranca-por-design/)):

- O servidor é a única fonte de verdade; valida limites físicos de cada comando (velocidade máxima, taxa de disparo, cooldowns, alcance).
- Mínimo de informação: não envie ao cliente o que ele não deve perceber (posições atrás de obstáculos, estado de inimigos distantes).
- Aleatoriedade com efeito sobre resultado é decidida no servidor.
- O cliente é apresentação e predição; a predição nunca é aceita como resultado.
- Compensação de latência com teto e instante derivado pelo servidor; descarte de comandos fora de janela.
- Detecção estatística e repetições para auditoria são complemento, não substituto.
- Modelo lockstep é frágil a trapaça de informação (todas as pontas conhecem todo o estado): use só onde isso for aceitável.

**Testes.**

- **Repetição determinística:** gravar semente, versão e entradas; reexecutar e comparar soma de verificação por passo. Defeito de jogabilidade vira caso reproduzível.
- **Simulação de condições de rede:** camada entre cliente e servidor que injeta latência, jitter, perda, duplicação e reordenação configuráveis; rodar a suíte em perfis (bom, médio, ruim, extremo).
- **Robôs de carga:** clientes sintéticos que enviam comandos plausíveis para medir CPU por passo e banda por cliente em ocupação plena.
- **Controle de tempo:** o laço aceita relógio injetado, para testar espiral da morte, acúmulo e pausas sem esperar tempo real.

## Checklist

**Ao planejar**

- [ ] Orçamento de ciclo definido e dividido por subsistema, com pior caso medido, não médio.
- [ ] Passo fixo escolhido e relação com a taxa de apresentação definida (interpolação).
- [ ] Teto de tempo de quadro e de passos por quadro decididos.
- [ ] Modelo de sincronização escolhido com base em tipo de jogo, número de jogadores, tamanho do estado, trapaça e latência-alvo.
- [ ] Determinismo exigido? Entre execuções, entre máquinas? Decisão registrada (ponto flutuante, ponto fixo, mesmo binário).
- [ ] Taxas de ciclo do servidor e de envio por cliente, com orçamento de banda por cliente.
- [ ] Política de interesse (área, raio, grade) e de priorização.
- [ ] Estratégia de memória: pré-alocação, arena por quadro, pools, política de pool cheio.
- [ ] Modelo de confiança: lista do que o servidor valida e do que nunca envia ao cliente.
- [ ] Formatos versionados de salvamento, repetição e protocolo.
- [ ] Ciclo de vida do servidor de jogo: alocação, drenagem em implantações, perda de partida.
- [ ] Plano de teste: repetição, condições de rede, carga.

**Ao revisar**

- [ ] Simulação não lê relógio de parede nem estado de apresentação.
- [ ] Nenhuma alocação no caminho quente (verificada por contagem de alocações por quadro).
- [ ] Iteração em ordem estável; aleatoriedade da simulação isolada da visual.
- [ ] Mudança estrutural de entidades adiada para fim de fase.
- [ ] Soma de verificação de estado em modo de desenvolvimento e abortagem com dump.
- [ ] Pacotes carregam entradas não confirmadas e números de sequência/confirmação.
- [ ] Buffer de interpolação cobre (perdas toleradas + 1) intervalos + jitter, e há comportamento definido para buffer vazio.
- [ ] Estado oficial antigo ou repetido é descartado antes da reconciliação.
- [ ] Compensação de latência com teto, testada com disparo honesto, antigo e do futuro; comandos validados por limites físicos.
- [ ] Estado do cliente não contém informação que o jogador não deveria ter.
- [ ] Migração de formatos testada com arquivos antigos reais.
- [ ] Teste de pior perfil de rede passou sem divergência nem congelamento.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Movimento depende da taxa de quadros; física "explode" em máquinas lentas | Passo fixo com acumulador e interpolação na apresentação |
| Jogo trava por segundos após pausa e depois acelera | Limitar tempo de quadro e passos por quadro |
| Simulação diverge entre máquinas ou entre depuração e produção | Fixar ponto flutuante, ordem estável, fonte única de aleatoriedade; somas de verificação |
| Divergência aparece só ao reproduzir uma repetição | Gravar versão do código; testar repetição em integração contínua |
| Picos periódicos de quadro | Remover alocação no caminho quente; arenas e pools; pausas de coleta |
| Pool esgota e entidades somem sem aviso | Política explícita para pool cheio; métricas de ocupação |
| Hierarquia profunda de objetos que não cobre uma nova combinação de comportamento | Composição (ECS) para o que varia |
| ECS adotado para 30 objetos distintos | Objetos simples; ECS só com volume ou variedade |
| Sistemas em ordem implícita, bugs de atraso de um passo | Ordem declarada com leituras e escritas |
| Cliente decide dano, vida ou posição | Servidor autoritativo valida e decide |
| Jogo fica parado quando um pacote se perde | Transporte não confiável; entradas redundantes por pacote |
| Entidades remotas "pulam" | Buffer de interpolação com atraso suficiente |
| Jogador local sofre puxões frequentes | Código de movimento idêntico nas duas pontas; entradas numeradas; suavização de erro; checar estado não prevenido (ex.: física de objetos) |
| Banda por cliente cresce com o tamanho do mundo | Gestão de interesse, delta contra linha de base confirmada, priorização |
| Estado enviado por quadro, em precisão total | Quantização por faixa e codificação delta |
| Servidor com estado reiniciado no meio de partidas em implantação | Drenar partidas; novas partidas só em instâncias novas |
| Repetição antiga não toca mais após atualização | Instantâneos + entradas; versão ligada à repetição; migração |
| Salvamento serializa ponteiros e caches | Salvar só estado primário com identificadores; recriar o derivado |
| Teste de rede só em rede local | Camada de simulação de latência, perda, jitter, reordenação em CI |
| Modelo estatístico de simulação sem réplicas nem validação | Várias réplicas com intervalo de confiança, descarte de aquecimento, comparação com dados reais |

## Exemplo agnóstico

```
// ---------- Laço principal ----------
const DT = 1/60;            // passo fixo da simulação
const MAX_FRAME = 0.25;     // teto de tempo por quadro
const MAX_STEPS = 5;        // teto de passos por quadro

acc = 0; prev = clock()
estadoAnt = estado.copia()
loop:
    agora = clock(); frame = min(agora - prev, MAX_FRAME); prev = agora
    acc += frame
    passos = 0
    while acc >= DT and passos < MAX_STEPS:
        estadoAnt = estado.copia_quente()     // sem alocar: buffers pré-alocados
        cmd = entrada.amostrar(passoAtual)    // comando numerado
        rede.enviar(cmd + naoConfirmados)
        estado = simular(estado, cmd, DT)     // ordem fixa de sistemas
        acc -= DT; passoAtual++; passos++
    se acc >= DT: acc = 0                     // sobrou passo inteiro: desacelera, não entra em espiral
    alpha = acc / DT
    desenhar(interpolar(estadoAnt, estado, alpha))

// ---------- Predição e reconciliação (cliente) ----------
ao enviar cmd:   historico.push(cmd); estadoLocal = aplicar(estadoLocal, cmd)
ao receber estadoOficial(ultimoCmdProcessado):
    se ultimoCmdProcessado <= ultimoConfirmado: retornar   // atrasado ou repetido
    ultimoConfirmado = ultimoCmdProcessado
    historico.descartar_ate(ultimoCmdProcessado)
    estadoLocal' = estadoOficial
    para cmd em historico: estadoLocal' = aplicar(estadoLocal', cmd)
    erroVisual += estadoLocal.pos - estadoLocal'.pos     // decai com o tempo
    estadoLocal = estadoLocal'

// ---------- Interpolação de entidades remotas ----------
atrasoRender = 3 * intervaloEnvio + margemJitter     // tolera 2 perdas seguidas
tRender = tServidorEstimado - atrasoRender
a = instantâneo mais novo com t <= tRender; b = mais antigo com t > tRender   // logo b.t > a.t
se existem a e b: posRemota = lerp(a.pos, b.pos, (tRender - a.t) / (b.t - a.t))
senao se existe a: extrapolar a partir de a até LIMITE_EXTRAPOLACAO, depois congelar; contar o evento
senao: não desenhar ainda                 // entidade acabou de entrar

// ---------- Compensação de latência (servidor) ----------
ao receber disparo(cliente, cmd):
    // o que o atirador via: último instantâneo que ele confirmou, menos o atraso de exibição
    tVisto = tempoDoInstantaneo(cliente.ultimoConfirmado) - atrasoRender
    t = min(max(tVisto, agora - TETO_REBOBINA), agora)      // nunca além do teto nem no futuro
    alvos = historicoMundo.em(t)
    origem = posicaoNoServidor(cliente)      // não a posição enviada; validar cadência e alcance antes
    resultado = tracar_raio(alvos, origem, cmd.dir)
    aplicar(resultado)                       // autoritativo

// ---------- Priorização com acumulador ----------
para cada objeto relevante ao cliente: obj.acum += obj.prioridade
ordenar por acum desc
pacote = []; orcamento = bytesPorPacote - cabecalho
para obj em ordenado:
    se bytes(obj_delta_contra_linhaBaseConfirmada) <= orcamento:
        pacote.add(obj_delta); orcamento -= bytes; obj.acum = 0

// ---------- Simulação por eventos discretos ----------
fila = FilaPrioridade(por (tempo, prioridade, numeroDeInsercao)); relogio = 0   // empate determinístico
fila.inserir(Evento(0, chegada))
enquanto fila não vazia e fila.espiar().tempo <= T_FIM:
    ev = fila.remover_menor()
    relogio = ev.tempo                       // salta ao próximo evento
    ev.tratar(estado, fila, rng)             // gerador com semente
relogio = T_FIM                              // médias ponderadas pelo tempo fecham no horizonte
```

## Referências

**Livros**

- Robert Nystrom, *Game Programming Patterns*, capítulos Game Loop, Object Pool e Data Locality — https://gameprogrammingpatterns.com/game-loop.html — embasa: passo fixo com acumulador, interpolação, limite de iterações; https://gameprogrammingpatterns.com/object-pool.html — embasa: pool, lista livre, política de pool cheio; https://gameprogrammingpatterns.com/data-locality.html — embasa: arrays contíguos, divisão quente/frio, medir antes.
- Richard Fabian, *Data-Oriented Design*, índice da edição online — https://www.dataorienteddesign.com/dodbook/ — embasa: princípio de organizar por dados, localidade de cache, método de otimização em etapas (apenas o índice foi lido; o texto completo não foi aberto).

**Artigos/papers**

- Glenn Fiedler, "Deterministic Lockstep" — https://gafferongames.com/post/deterministic_lockstep/ — embasa: lockstep, requisitos de determinismo, entradas redundantes por pacote, buffer de reprodução.
- Glenn Fiedler, "Floating Point Determinism" — https://gafferongames.com/post/floating_point_determinism/ — embasa: riscos de ponto flutuante entre máquinas e mitigações.
- Glenn Fiedler, "Snapshot Compression" — https://gafferongames.com/post/snapshot_compression/ — embasa: quantização e delta contra linha de base confirmada.
- Glenn Fiedler, "Snapshot Interpolation" — https://gafferongames.com/post/snapshot_interpolation/ — embasa: buffer de interpolação de 3 intervalos para perder dois pacotes seguidos (300 ms a 10 por segundo), jitter, taxa de envio.
- Glenn Fiedler, "State Synchronization" — https://gafferongames.com/post/state_synchronization/ — embasa: priorização por acumulador, orçamento de banda, suavização de erro.
- Glenn Fiedler, "Reliability, Ordering and Congestion Avoidance over UDP" — https://gafferongames.com/post/reliability_ordering_and_congestion_avoidance_over_udp/ — embasa: sequência, confirmações, modo bom/ruim.
- Timothy Ford, "Overwatch Gameplay Architecture and Netcode" (GDC, 2017), página da sessão — https://gdcvault.com/play/1024001 — embasa: ECS e determinismo na arquitetura de um jogo em rede (só a descrição); detalhes numéricos (taxa de ciclo, ajuste de ritmo do cliente) vêm do resumo secundário https://edgegap.com/blog/game-backend-deep-dive-overwatch-2016-netcode-architecture-rollback, tratado como indicativo.
- Discrete-event simulation (verbete de enciclopédia) — https://en.wikipedia.org/wiki/Discrete-event_simulation — embasa: lista de eventos, salto do relógio, réplicas, aquecimento.

**Blogs**

- Glenn Fiedler, "Fix Your Timestep!" — https://gafferongames.com/post/fix_your_timestep/ — embasa: espiral da morte, acumulador, interpolação, limite de quadro.
- Glenn Fiedler, "What Every Programmer Needs To Know About Game Networking" — https://gafferongames.com/post/what_every_programmer_needs_to_know_about_game_networking/ — embasa: três modelos de rede e quando escolher cada um.
- Gabriel Gambetta, "Fast-Paced Multiplayer" — https://www.gabrielgambetta.com/client-server-game-architecture.html — embasa: servidor autoritativo, cliente não confiável; https://www.gabrielgambetta.com/client-side-prediction-server-reconciliation.html — predição e reconciliação; https://www.gabrielgambetta.com/entity-interpolation.html — interpolação de entidades; https://www.gabrielgambetta.com/lag-compensation.html — compensação de latência e seus artefatos (a fonte não trata de teto nem de carimbo forjado; esses dois vêm da regra de não confiar no cliente); https://www.gabrielgambetta.com/client-side-prediction-live-demo.html — papel de cada técnica.
- Sander Mertens, "ECS FAQ" — https://github.com/SanderMertens/ecs-faq — embasa: definição de ECS, tabelas × conjunto esparso, benefícios e custos.

**Sites/guias de referência**

- Documentação do projeto de rollback (GGPO) — https://github.com/pond3r/ggpo — embasa: rollback como predição de entradas com execução especulativa (a página não detalha requisitos; o requisito de estado salvável e simulação determinística vem de conhecimento consolidado e do item sobre determinismo acima).
