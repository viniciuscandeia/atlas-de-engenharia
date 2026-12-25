---
assunto: testes-e-qualidade
topico: testes-de-sistemas-concorrentes-e-distribuidos
resumo: "Como encontrar e reproduzir defeitos que dependem de ordem, tempo e falhas parciais: exploração de intercalações, simulação determinística, injeção de falhas, verificação de históricos e especificação leve."
quando_ler: "ao projetar a estratégia de testes de um sistema com threads, filas, réplicas ou chamadas remotas, ou ao investigar uma falha rara que ninguém consegue reproduzir"
relacionados: [testes-e-qualidade/07-dubles-de-teste, testes-e-qualidade/06-testabilidade, testes-e-qualidade/14-isolamento-hermeticidade-e-dependencias-externas, testes-e-qualidade/15-testes-de-propriedade, testes-e-qualidade/19-testes-flaky, testes-e-qualidade/21-testes-de-carga, testes-e-qualidade/22-testes-em-producao, concorrencia-e-estado, sistemas-distribuidos-e-consistencia, resiliencia-e-tolerancia-a-falhas]
---
# Testes de sistemas concorrentes e distribuídos

## Conceitos

**Por que testes convencionais falham aqui.** Um teste convencional executa uma intercalação de eventos (a que o escalonador e a rede produzirem naquela execução) e declara sucesso. Um defeito de concorrência só se manifesta em intercalações específicas, e o número de intercalações cresce de forma combinatória com o número de passos e de participantes. Rodar o mesmo teste mil vezes amostra quase sempre a mesma região do espaço, a mais provável. Os defeitos relevantes vivem nas regiões improváveis: uma preempção no ponto exato, uma mensagem atrasada mais que outra, um reinício entre duas escritas. Além disso, a observação perturba o experimento: log e depurador mudam o tempo e fazem o defeito sumir (o chamado "heisenbug").

**Quatro problemas distintos, quatro famílias de técnica.**

| Problema | Técnica | O que controla |
|---|---|---|
| Defeito depende da ordem entre threads/tarefas dentro de um processo | Exploração sistemática de intercalações, estresse com perturbação, detectores dinâmicos de corrida | O escalonador |
| Defeito depende de tempo, rede, disco e falhas parciais entre nós | Simulação determinística, injeção de falhas dentro do teste | Relógio, rede, disco, aleatoriedade, reinício |
| O sistema "funcionou" mas o resultado está errado em relação ao modelo prometido | Verificação de histórico (checker) contra um modelo de consistência | A observação e o oráculo |
| O defeito está no projeto, não no código | Especificação leve e model checking do projeto | O espaço de estados do modelo |

As famílias se combinam: a simulação gera execuções e falhas, o gerador de carga produz operações, o histórico registrado alimenta o verificador, e a mesma seed reproduz tudo.

**Exploração sistemática de intercalações.** Uma camada de teste assume o controle do escalonamento: em cada ponto de sincronização decide qual tarefa roda a seguir, e explora o espaço de decisões. Como o espaço é astronômico, usa-se **limite de preempções** (preemption bounding): a maioria dos defeitos reais exige poucas preempções forçadas, então busca-se exaustivamente todas as intercalações com até k trocas de contexto involuntárias (k pequeno, tipicamente 0 a 3) antes de ampliar. A alternativa é **escalonamento aleatório com prioridades**, que dá garantia probabilística de achar defeitos de profundidade d. Cada execução ruim fica registrada como sequência de decisões e pode ser repetida identicamente.

**Detectores dinâmicos de corrida.** Instrumentam acessos à memória e relações de ordem (aconteceu-antes) durante uma execução comum e relatam dois acessos concorrentes a um dado compartilhado sem sincronização, sendo ao menos um escrita. Encontram a corrida mesmo quando ela não corrompeu nada naquela execução. Só veem o que a execução tocou: cobertura depende dos testes. Têm custo de tempo e memória de várias vezes, por isso rodam em pipeline dedicado.

**Simulação determinística.** O sistema inteiro (vários nós, rede, disco, relógio) roda em um único processo e uma única thread lógica, com todas as fontes de não determinismo atrás de interfaces: tempo, aleatoriedade, rede, disco, escalonamento de tarefas. Em teste, essas interfaces são substituídas por implementações simuladas controladas por **uma seed**. A mesma seed e o mesmo código produzem a mesma execução, bit a bit. Consequências:

- Uma falha rara vira uma seed: reprodução trivial, depuração com passo a passo, bisseção de código por seed.
- O relógio é virtual e avança por saltos até o próximo evento agendado: horas de tempo simulado cabem em segundos reais, e timeouts, leases e retentativas são testados sem esperar.
- A simulação pode ser **mais hostil que a produção** (falhas mais frequentes e correlacionadas), o que comprime anos de operação em horas de CPU. Executa-se em escala: muitas seeds em paralelo, continuamente.
- Exige disciplina de projeto desde o início: adaptar um sistema que já usa tempo e rede diretamente em todo lugar é caro. Ver [Testabilidade](./06-testabilidade.md).

**Injeção de falhas dentro do teste.** Falhas são eventos de primeira classe no teste, decididos pelo gerador de cenário:

- Rede: perda, duplicação, reordenação, atraso, partição total e parcial (assimétrica), degradação gradual de conexões.
- Disco: erro de leitura/escrita, escrita parcial ou rasgada (torn write), disco cheio, latência alta, perda de dados não sincronizados em queda.
- Processo/nó: morte súbita (sem encerramento limpo), reinício com estado durável, pausa longa (processo congelado e depois retomado), nó que volta "do mundo dos mortos" achando que ainda é líder.
- Tempo: salto e deriva de relógio entre nós, relógio que anda para trás.
- Aplicação: ponto de injeção embutido no código de produção, desativado em produção e ativado só em teste, que força caminhos de erro, atrasos e decisões raras (ex.: encurtar um timeout, forçar uma retentativa).

**Verificação de histórico.** O teste registra um **histórico**: lista de operações com instante de início, instante de fim, processo/cliente, argumento e resultado (ok, falha definitiva ou indeterminado). Um **checker** decide se existe alguma ordenação legal das operações, compatível com o modelo de consistência prometido, que explique todos os resultados observados. O sistema é tratado como caixa-preta: só se examina o que clientes observaram.

- **Linearizabilidade**: cada operação parece ocorrer atomicamente em algum instante entre início e fim, respeitando ordem em tempo real. Verificar um histórico é NP-completo; verificadores exatos crescem exponencialmente com a concorrência, então históricos devem ser curtos (centenas de operações) com poucos clientes, repetidos muitas vezes.
- **Isolamento transacional**: com valores escolhidos de modo que cada escrita seja identificável (ex.: anexar a uma lista, valores únicos), o verificador infere um grafo de dependências entre transações (escrita-leitura, escrita-escrita, leitura-escrita) e procura ciclos. Um ciclo prova uma anomalia e o menor ciclo é um contraexemplo legível. Escala quase linearmente, sacrificando completude: pode deixar passar anomalias.
- **Invariantes de aplicação**: verificações mais simples que o modelo completo (soma total conservada, nenhum elemento reconhecido pode desaparecer, contadores monotônicos, ordem de anel). Baratas, fortes e boas como primeira linha.

Detalhes dos modelos em si ficam em [Modelos de consistência e consenso](../sistemas-distribuidos-e-consistencia/).

**Teste de caminhos de tratamento de erro.** Estudos de falhas catastróficas em sistemas distribuídos de produção mostram que a maioria nasce de tratamento de erro incorreto ou ausente (bloco de captura vazio, "TODO", ação de recuperação que aborta o sistema todo), e que quase todas se reproduzem com 3 nós ou menos e uma sequência curta de eventos de entrada. Portanto: o código de erro é o menos exercitado e o mais perigoso, e testá-lo com falhas injetadas em cada ponto de chamada falível dá retorno alto com custo baixo.

**Especificação leve e model checking.** Descreve-se o projeto (não o código) como máquina de estados em linguagem formal: estado, ações, invariantes de segurança ("nunca dois líderes no mesmo mandato") e propriedades de vivacidade ("toda requisição eventualmente é atendida"). Um verificador de modelos explora **todos** os estados alcançáveis de uma configuração pequena e, ao violar uma propriedade, devolve o **contraexemplo**: a sequência de passos (podendo ter dezenas de passos) que leva ao defeito. Encontra falhas de projeto que testes de código não alcançam por serem improváveis demais, mas verifica o modelo, não o programa: a distância entre modelo e código é preenchida por testes (e, quando possível, por verificação de que traços do código são aceitos pelo modelo).

**Posição relativa das técnicas.** Model checking de projeto responde "o algoritmo está certo?". Simulação e injeção respondem "a implementação sobrevive às falhas?". Verificação de histórico responde "o que o cliente viu respeita a promessa?". Exploração de intercalações responde "esta região crítica está livre de corridas?". Nenhuma substitui as outras. Chaos engineering em ambiente real, padrões de resiliência, primitivas de concorrência e a teoria de consenso são tratados fora deste tópico (links na seção Regras).

## Regras

1. **DEVE** identificar, por componente, as fontes de não determinismo (tempo, aleatoriedade, rede, disco, escalonamento, ordem de iteração, identificadores gerados) e escondê-las atrás de interfaces injetáveis. Porque: sem isso nenhuma técnica de reprodução é possível depois.
2. **DEVE** tornar toda execução de teste concorrente reproduzível por um valor registrado (seed ou sequência de decisões de escalonamento), impresso no relatório da falha. Porque: falha rara sem reprodução vira "flaky" ignorado, ver [Testes flaky](./19-testes-flaky.md).
3. **DEVE** usar relógio injetável e nunca dormir por tempo real em teste para esperar um evento. Porque: sleeps escondem corridas, deixam a suíte lenta e ainda assim não garantem a ordem.
4. **DEVE** testar cada caminho de tratamento de erro de chamadas falíveis (rede, disco, parse, alocação) por injeção de falha no ponto da chamada, verificando o resultado observável (estado consistente, erro propagado, nenhuma perda silenciosa). Porque: a maioria das falhas catastróficas documentadas vem de erro tratado de forma trivialmente incorreta.
5. **DEVE** incluir, em testes de falhas parciais, ao menos: queda súbita seguida de reinício, partição de rede, mensagem duplicada, mensagem atrasada e reordenada, disco com erro e pausa longa de processo. Porque: são as classes que sustentam a maioria dos defeitos distribuídos reais.
6. **DEVE** distinguir resultado indeterminado (timeout, conexão cortada) de falha definitiva ao registrar histórico, tratando o indeterminado como "pode ou não ter ocorrido". Porque: tratá-lo como falha gera falsos positivos, tratá-lo como sucesso gera falsos negativos.
7. **DEVE** verificar o comportamento do sistema com um oráculo explícito (checker de histórico, invariante global, modelo de referência simples), nunca só com "não deu exceção". Porque: perda silenciosa e leitura obsoleta não lançam exceção.
8. **DEVE** gerar cargas de teste com escritas identificáveis (valores únicos, listas anexáveis, contadores) quando o objetivo é verificar consistência. Porque: valores repetidos tornam a inferência de ordem ambígua e o verificador perde poder.
9. **DEVE** fazer o teste falhar quando o sistema sob teste nunca chegou a exercitar a falha injetada ou o cenário (checagem de que a falha ocorreu, contadores de eventos, cobertura de pontos de injeção). Quando as falhas são sorteadas, checar por tipo no agregado da rodada de seeds, e não em cada seed. Porque: uma seed sem partição é sorteio legítimo; nenhuma partição em toda a rodada é gerador quebrado, e teste "verde" em que a falha nunca disparou é pior que nenhum teste.
10. **DEVERIA** executar a simulação determinística em escala contínua (muitas seeds por execução de CI e uma busca longa noturna), guardando seeds que já falharam como regressão permanente. Porque: o poder vem do volume de cenários e a seed antiga protege contra reintrodução.
11. **DEVERIA** rodar cenários com poucos nós (3 a 5 réplicas) e sequências curtas, em vez de clusters grandes. Porque: quase todos os defeitos se reproduzem em escala mínima e o espaço pequeno é explorável.
12. **DEVERIA** tornar a simulação mais agressiva que a produção: falhas mais frequentes, correlacionadas (vários nós ao mesmo tempo), latências extremas, recursos escassos. Porque: eventos de uma em um milhão passam a ocorrer em minutos.
13. **DEVERIA** rodar detector dinâmico de corrida em pipeline dedicado sobre os testes de unidade e integração que exercitam código compartilhado. Porque: acha corridas que não corromperam nada naquela execução.
14. **DEVERIA** usar exploração sistemática de intercalações (limite de preempções) para primitivas de sincronização, filas lock-free, caches concorrentes e protocolos de coordenação internos. Porque: são regiões pequenas, críticas e com espaço de intercalação explorável.
15. **DEVERIA** escrever especificação leve para protocolos de coordenação, replicação, eleição, recuperação e qualquer máquina de estados com falhas parciais, antes ou durante a implementação, e fazê-la verificar invariantes e vivacidade. Porque: defeitos de projeto custam mais que defeitos de código e testes dificilmente os alcançam.
16. **DEVERIA** manter a especificação e o código ligados por testes (os mesmos cenários rodando no modelo e na implementação, ou traços da implementação checados contra o modelo). Porque: especificação desatualizada dá confiança falsa.
17. **DEVERIA** manter verificadores de histórico lentos (linearizabilidade exata) com histórico curto e muitas repetições, e usar verificadores de grafo para históricos longos de transações. Porque: o custo é exponencial em um caso e quase linear no outro.
18. **DEVERIA** gerar a sequência de operações e de falhas do mesmo gerador, intercaladas, com tempo entre eventos aleatório. Porque: a falha só importa na janela certa em relação à operação.
19. **DEVERIA** encurtar automaticamente (shrinking) o cenário que falhou, removendo operações e falhas enquanto a falha persistir. Porque: um contraexemplo de 20 passos é depurável, um de 20 mil não.
20. **EVITAR** esperar tempo real, retentar o teste até passar ou aumentar timeouts para estabilizar. Porque: mascara a corrida em vez de achá-la.
21. **EVITAR** injeção de falha por mock que devolve erro "de mentira" em um nível alto demais (ex.: método de repositório lançando exceção) como única cobertura. Porque: não reproduz falhas parciais reais (escrita pela metade, resposta perdida após efeito aplicado).
22. **EVITAR** tratar o resultado do model checker como prova sobre o código ou sobre configurações maiores que a checada. Porque: o modelo é finito e abstrato.
23. **EVITAR** misturar testes de simulação com dependências reais não controladas (relógio de parede, DNS, threads do sistema, bibliotecas que criam threads próprias). Porque: um único canal de não determinismo derruba a reprodutibilidade de tudo.

Fronteiras: chaos engineering em ambiente real fica em [Testes em produção](./22-testes-em-producao.md); padrões de resiliência (retentativa, disjuntor, isolamento) em [Resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/); primitivas, modelos de memória e deadlock em [Concorrência e estado](../concorrencia-e-estado/); consistência e consenso em [Sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/); geração de entradas aleatórias com propriedades em [Testes de propriedade](./15-testes-de-propriedade.md); substituição de dependências em [Dublês de teste](./07-dubles-de-teste.md) e [Isolamento e hermeticidade](./14-isolamento-hermeticidade-e-dependencias-externas.md); carga em [Testes de carga](./21-testes-de-carga.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O sistema ainda está sendo projetado e tem protocolo de coordenação, replicação ou recuperação | Escreva especificação leve e verifique invariantes e vivacidade em configuração pequena | Para sistema legado sem projeto escrito, comece por checker de histórico e injeção de falhas |
| Defeito suspeito é ordem de threads dentro de um processo, região pequena | Exploração sistemática de intercalações com limite de preempções, mais detector de corrida | Se a região é grande, estresse com perturbação de escalonamento (atrasos aleatórios em pontos de sincronização) e detector de corrida |
| É possível controlar tempo, rede e disco por interfaces desde o início | Simulação determinística com seed, relógio virtual e falhas simuladas | Se o sistema já está acoplado ao ambiente, injete falhas em testes de integração com rede e disco reais controlados por proxy/camada de falhas, e migre por módulo para interfaces simuláveis |
| O componente é um banco, fila replicada, cache distribuído ou armazém chave-valor com promessa de consistência | Teste caixa-preta com gerador concorrente, falhas e checker de histórico do modelo prometido | Se a promessa é só invariante de negócio (soma, unicidade), basta invariante global verificada ao fim |
| O modelo prometido é linearizabilidade e o histórico é curto | Verificador exato de linearizabilidade, muitas repetições curtas | Se o histórico é longo e há transações, verificador por grafo de dependências com escritas identificáveis |
| O modelo prometido é isolamento transacional | Verificador por grafo de dependências com listas anexáveis | Se só há leituras/escritas de registro, use registros com valores únicos e aceite menos poder de inferência |
| Falhas em produção vêm de erro tratado errado | Injeção sistemática de erro em cada ponto falível, mais revisão do tratamento (captura vazia, abortar tudo) | Se o código é pequeno, basta revisão dirigida por checklist |
| A falha ocorreu em produção e não reproduz | Capture a sequência de entradas e eventos dos logs, reconstrua em teste de 3 nós e varie a ordem; adicione ponto de injeção correspondente | Se o sistema é simulável, busque seeds até reproduzir e fixe a seed |
| Cenário é pequeno e exaustivo é viável (poucos passos, poucos nós) | Exploração exaustiva (enumerar todas as ordens) | Cenário grande: amostragem guiada, aleatória, com seed |
| O custo de adaptar o sistema à simulação é proibitivo agora | Comece pelo mínimo: relógio injetável, aleatoriedade injetável, camada de rede com ponto de falha | Para sistemas novos, comece simulável: custo marginal baixo no início, enorme depois |

> Nota (posição minoritária): parte dos praticantes prefere testes de falha em ambiente próximo do real (processos e redes de verdade, falhas por manipulação do sistema operacional e da rede) por mostrarem comportamento do conjunto completo, incluindo bibliotecas e sistema operacional, em vez de simulação. A posição dominante em sistemas críticos de armazenamento é combinar: simulação determinística como volume principal, por reprodutibilidade, e execução real como complemento para o que o simulador não modela. Outra posição minoritária defende que verificar código-fonte diretamente (provas) é o caminho; a prática dominante na indústria é especificar e verificar o projeto, e testar o código.

## Checklist

**Ao planejar**

- [ ] Inventário das fontes de não determinismo e plano para colocá-las atrás de interfaces.
- [ ] Definido o modelo de consistência prometido por cada componente com estado compartilhado, e o oráculo correspondente (checker, invariante, modelo de referência).
- [ ] Lista das falhas a injetar (rede, disco, processo, tempo, aplicação) priorizada pelo histórico de incidentes.
- [ ] Escolhido o nível de controle: exploração de escalonamento, simulação completa ou injeção em integração.
- [ ] Protocolos de coordenação e recuperação têm especificação leve com invariantes e vivacidade declaradas.
- [ ] Previsto pipeline com muitas seeds, busca noturna longa e armazenamento de seeds de regressão.
- [ ] Previsto relatório que imprime seed, configuração, falhas injetadas e histórico em toda falha.

**Ao revisar**

- [ ] Nenhum teste usa sleep de tempo real nem depende de ordem não controlada.
- [ ] Todo bloco de tratamento de erro tem teste que o executa por falha injetada (cobertura de ponto de injeção).
- [ ] O teste (ou a rodada de seeds, se as falhas são sorteadas) confirma que cada tipo de falha realmente ocorreu e que as operações foram exercitadas.
- [ ] Resultados indeterminados são registrados como tal no histórico.
- [ ] Cargas usam escritas identificáveis quando se verifica consistência.
- [ ] Contraexemplos são reduzidos (shrinking) e salvos como regressão determinística.
- [ ] A especificação cobre a configuração mínima relevante (3 nós, 2 clientes) e a diferença entre ela e o código está documentada.
- [ ] Detector de corrida roda e seus relatórios são tratados como falha, não como aviso.
- [ ] Falhas simuladas incluem reinício com estado durável parcial, não só queda e volta limpa.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Teste de concorrência passa 999 vezes e falha 1 | Tratar como defeito real: tornar determinístico (seed, escalonamento controlado) e corrigir a causa, não repetir |
| `sleep(2s)` para "dar tempo" ao outro nó | Relógio virtual e espera por condição observável |
| Retentativa automática de testes em CI até ficar verde | Capturar seed na primeira falha; investigar; remover a retentativa |
| Cobertura de linha alta, mas blocos de erro nunca executam | Medir cobertura de pontos de injeção e injetar falha em cada um |
| Mock que sempre devolve erro limpo, nunca "efeito aplicado e resposta perdida" | Camada de falhas que perde resposta depois de aplicar o efeito |
| Verificação só "sem exceção", sem oráculo | Adicionar checker de histórico ou invariante global |
| Valores repetidos em escritas, verificador inconclusivo | Valores únicos ou listas anexáveis |
| Teste de linearizabilidade com milhares de operações que nunca termina | Históricos curtos, poucos clientes, muitas repetições |
| Simulação com uma fonte de não determinismo vazando (relógio de parede, thread própria de biblioteca) | Isolar tudo atrás de interface simulável; teste de sanidade que roda a mesma seed duas vezes e compara o traço |
| Teste de falha só com queda limpa e volta imediata | Incluir pausa longa, reinício com disco parcial, partição assimétrica, relógio inconsistente |
| Falha só ocorre em cluster grande no ambiente de homologação | Reproduzir em 3 nós: quase todo defeito cabe; variar ordem de entradas |
| Especificação formal escrita uma vez e abandonada | Ligar a testes e revisá-la a cada mudança de protocolo |
| Resultado verde do model checker tratado como garantia de produção | Registrar escopo (configuração, propriedades) e complementar com testes de implementação |
| Detector de corrida desligado "porque é lento" | Rodar em pipeline próprio, não no ciclo rápido |
| Falha injetada nunca dispara por erro no gerador | Contadores e asserção, no agregado da rodada, de que cada tipo de falha ocorreu |
| Simulação entrega evento antes ou depois do seu tempo virtual | Uma fila única para operações, falhas, temporizadores e entregas de rede; retirar sempre o menor tempo |

## Exemplo agnóstico

Pseudocódigo de um harness de simulação determinística com injeção de falhas e verificação de histórico. O sistema sob teste é um armazém chave-valor replicado com promessa de linearizabilidade.

```
// Todas as fontes de não determinismo vêm do ambiente simulado.
interface Ambiente { agora(); dormirAte(t); aleatorio(); enviar(de, para, msg); lerDisco(no, pos); escreverDisco(no, pos, dados) }

function rodarSimulacao(seed, config):
    rng       = novoGerador(seed)
    relogio   = RelogioVirtual(inicio = 0)
    agenda    = FilaDeEventos()          // única, ordenada por tempo virtual e ordem de inserção
    rede      = RedeSimulada(rng, agenda, perda = config.perda, atrasoMax = config.atrasoMax)
                                         // enviar() agenda a entrega; temporizadores dos nós também entram na agenda
    discos    = DiscosSimulados(rng, erroLeitura = config.pErroLeitura, escritaRasgada = config.pRasgada)
    nos       = [criarNo(i, Ambiente(relogio, agenda, rede, discos, rng)) for i in 1..3]
    historico = []; traco = []            // traco: cada evento despachado, com seu tempo

    // 1. gerador intercala operações de clientes e falhas, tudo derivado do rng
    t = 0
    for passo in 1..config.passos:
        t = t + rng.exponencial(config.mediaEntreEventos)
        if rng.prob(config.pFalha):
            agenda.add(t, escolher(rng, [
                ParticaoAleatoria(duracao = rng.faixa(1, 30)),   // inclui parcial e assimétrica
                MatarNoSemAviso(no = rng.escolha(nos)),
                ReiniciarNoComDiscoParcial(no = rng.escolha(nos)),
                PausarNo(no = rng.escolha(nos), duracao = rng.faixa(1, 60)),
                SaltoDeRelogio(no = rng.escolha(nos), delta = rng.faixa(-5, 5)),
                DuplicarMensagens(duracao = 10)
            ]))
        else:
            cliente = rng.escolha(config.clientes)
            op = rng.prob(0.5) ? Escrever(chave = rng.escolha(CHAVES), valor = rng.valorUnico())
                               : Ler(chave = rng.escolha(CHAVES))
            agenda.add(t, ExecutarOperacao(cliente, op))

    // 2. laço determinístico: nenhum sleep real, nenhum thread do sistema
    function processarAte(limite):
        while agenda.temEventoAte(limite):
            evento = agenda.retirarMenor()
            relogio.avancarPara(evento.tempo)         // nunca volta, nunca pula um evento
            traco.adicionar(evento)
            despachar(evento, nos, rede, historico)   // registra inicio/fim e resultado;
                                                      // timeout => resultado INDETERMINADO
        relogio.avancarPara(limite)
    processarAte(t)                                   // limite explícito: temporizador periódico nunca esvazia a agenda

    // 3. fim: cura tudo, aguarda convergência e lê estado final
    curarFalhas(rede, nos); processarAte(t + config.tempoDeAssentamento)
    estadoFinal = lerTodasAsChaves(nos)

    // 4. oráculos
    resultado = verificarLinearizabilidade(historico, modeloRegistro)   // indeterminado = pode ou não ter ocorrido
    invariantes = [todasReplicasConvergiram(estadoFinal), nenhumaEscritaConfirmadaPerdida(historico, estadoFinal)]
    cobertura = contagemDeFalhasOcorridas()           // por tipo; conta o efeito, não o agendamento
    return {seed, resultado, invariantes, historico, traco, cobertura}

// Execução em escala e reprodução
total = contadorPorTipo()
for seed in sequencia(0, N):                    // N grande, paralelo, noturno
    r = rodarSimulacao(seed, config)
    total.somar(r.cobertura)
    if falhou(r):
        minimo = reduzirCenario(seed, config, r)  // remove ops e falhas enquanto a violação persistir
        salvarRegressao(minimo)                   // seed e configuração versionadas
        relatar(seed, minimo.historico, minimo.cicloDeDependencias)
for tipo in TIPOS_DE_FALHA: assert total[tipo] > 0   // na rodada, não por seed: uma seed sem partição é legítima

// Sanidade do próprio harness
assert rodarSimulacao(42, c).traco == rodarSimulacao(42, c).traco   // mesma seed, mesmo traço
```

Variante para exploração de intercalações dentro de um processo:

```
function explorar(programaDeTeste, limitePreempcoes):
    for plano in todosOsPlanosComAte(limitePreempcoes):     // decisões de troca de contexto
        reiniciarEstado()
        executar(programaDeTeste, escalonador = Controlado(plano))
        if violouAsserção() or deadlock() or corridaDetectada():
            salvar(plano)   // sequência de decisões reproduz a falha exatamente
            return plano
    return nenhum
```

## Referências

**Livros**

- Leslie Lamport, *Specifying Systems*, Parte I (cap. 1 a 7) e cap. 8 (vivacidade e equidade) e cap. 14 (verificador de modelos) — https://lamport.azurewebsites.net/tla/book.html — embasa: especificação como máquina de estados, invariantes, vivacidade, model checking de estados alcançáveis (livro disponibilizado pelo autor para download pessoal; a página foi aberta, o PDF não).
- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 9 (consistência e consenso), cap. 8 (problemas em sistemas distribuídos) — https://dataintensive.net/ (página do livro aberta; o texto dos capítulos não foi acessado) (não aberto: citado por conhecimento consolidado) — embasa: definição de linearizabilidade, falhas parciais, indeterminação de timeouts e a motivação da verificação de histórico; confirmado por jepsen.io/consistency e pelo Elle abaixo.

**Artigos/papers**

- Ding Yuan et al., *Simple Testing Can Prevent Most Critical Failures*, OSDI 2014 — https://www.usenix.org/conference/osdi14/technical-sessions/presentation/yuan — embasa: maioria das falhas catastróficas vem de tratamento de erro incorreto, quase todas reproduzem com 3 nós ou menos, ordem de entradas importa, teste simples do código de erro.
- Madanlal Musuvathi et al., *Finding and Reproducing Heisenbugs in Concurrent Programs*, OSDI 2008 — https://www.microsoft.com/en-us/research/publication/finding-and-reproducing-heisenbugs-in-concurrent-programs/ — embasa: controle do escalonador, exploração sistemática de intercalações, reprodução consistente da execução errônea (o limite de preempções vem do texto completo do paper, não acessado nesta pesquisa, e de conhecimento consolidado).
- Chris Newcombe et al., *How Amazon Web Services Uses Formal Methods*, Communications of the ACM, 2015 — https://www.amazon.science/publications/how-amazon-web-services-uses-formal-methods — embasa: uso de especificação formal e model checking em problemas difíceis de projeto de sistemas críticos (apenas o resumo foi aberto).

**Blogs**

- Hillel Wayne, *Why Don't People Use Formal Methods?* — https://www.hillelwayne.com/post/why-dont-people-use-formal-methods/ — embasa: valor da especificação no projeto, model checking explora todos os estados e devolve contraexemplo, limites de estado e de modelo infinito, exemplos de bugs longos achados.

**Sites/guias de referência**

- Jepsen, *Consistency Models* — https://jepsen.io/consistency — embasa: modelo de consistência como conjunto de históricos legais, fenômenos como padrões proibidos, grafo de dependências entre operações.
- Jepsen, repositório da biblioteca de testes — https://github.com/jepsen-io/jepsen — embasa: estrutura de teste (gerador, clientes, processo de falhas, histórico, checker), falhas de rede, relógio e morte de processo.
- Jepsen, Elle — https://github.com/jepsen-io/elle — embasa: inferência de grafo de dependências, detecção de ciclos, escala quase linear, incompletude e comparação com verificador exato de linearizabilidade.
- FoundationDB, documentação de simulação e testes — https://apple.github.io/foundationdb/testing.html — embasa: execução do cluster em processo de thread única, relógio simulado, falhas de rede/disco/máquina, volume de simulações e reprodução determinística.
- Hillel Wayne e outros, *Learn TLA+* — https://www.learntla.com/ — embasa: TLA+ como linguagem de especificação para validar projetos, complementar à engenharia.
