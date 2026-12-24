---
assunto: sistemas-distribuidos-e-consistencia
topico: modelos-de-sistema-e-limites-teoricos
resumo: Premissas de rede, nó e tempo que um protocolo assume, propriedades safety e liveness, falácias da computação distribuída e os resultados de impossibilidade que limitam qualquer garantia.
quando_ler: ao escolher ou projetar um protocolo de replicação, coordenação ou acordo, ao escrever a especificação de uma garantia distribuída, ou ao decidir que falhas o sistema precisa tolerar.
relacionados: [sistemas-distribuidos-e-consistencia/02-relogios-fisicos-e-incerteza-de-tempo, sistemas-distribuidos-e-consistencia/03-relogios-logicos-e-causalidade, sistemas-distribuidos-e-consistencia/04-ordenacao-de-eventos-e-difusao, sistemas-distribuidos-e-consistencia/05-cap-e-pacelc, sistemas-distribuidos-e-consistencia/09-quoruns, sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada, sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once, sistemas-distribuidos-e-consistencia/22-metodos-formais-para-protocolos-distribuidos, resiliencia-e-tolerancia-a-falhas]
---
# Modelos de sistema, propriedades de correção e limites teóricos

## Conceitos

**Modelo de sistema.** Conjunto explícito de premissas sobre rede, nós e tempo, sob as quais um algoritmo é projetado e provado correto. Todo protocolo distribuído é correto apenas "dentro de um modelo". Quando a realidade viola o modelo, a garantia deixa de valer sem aviso. Escolher o modelo é a primeira decisão de projeto, não um detalhe acadêmico.

Um modelo tem três eixos independentes.

**1. Comportamento da rede (enlaces).**

- *Enlace confiável (perfeito):* mensagem é recebida se e somente se foi enviada; pode haver reordenação.
- *Enlace de perda justa (fair-loss):* mensagens podem ser perdidas, duplicadas e reordenadas, mas, se o emissor reenviar indefinidamente, a mensagem acaba chegando.
- *Enlace arbitrário (adversário ativo):* um atacante pode ler, alterar, descartar, forjar e reproduzir mensagens.
- *Partição de rede:* alguns enlaces descartam ou atrasam tudo por período prolongado. No modelo de perda justa toda partição é finita.
- Conversões: perda justa vira confiável com retransmissão no emissor e filtragem de duplicatas no receptor (o custo é espera ilimitada durante a partição, e a mensagem se perde se o emissor cair no meio da retransmissão). Arbitrário vira perda justa com criptografia de transporte e autenticação, que impede leitura, alteração, forja e reprodução, mas não impede o adversário de bloquear a comunicação.

**2. Comportamento dos nós (modelo de falha).**

- *Parada definitiva (crash-stop):* o nó executa corretamente e, em algum momento, para para sempre.
- *Parada com recuperação (crash-recovery):* o nó pode parar e reiniciar. Só o que foi gravado em armazenamento durável sobrevive; memória volátil se perde. O nó pode perder mensagens recebidas enquanto estava fora. Para o protocolo, um nó que cai e volta sem estado durável equivale a um nó novo com identidade antiga, o que costuma quebrar premissas de quórum.
- *Omissão:* o nó executa, mas deixa de enviar ou receber algumas mensagens (por exemplo, fila cheia, filtro de rede).
- *Bizantino (arbitrário):* o nó pode desviar do protocolo de qualquer forma, incluindo comportamento malicioso e mensagens conflitantes para pares diferentes. Reserva-se o termo para desvio deliberado ou imprevisível; um defeito de software idêntico em todas as réplicas não é tolerado por protocolos bizantinos, pois todas falham do mesmo jeito.
- Os modelos formam hierarquia de generalidade: bizantino inclui recuperação, que inclui parada definitiva. Um algoritmo correto num modelo mais geral vale nos mais restritos, mas custa mais caro.

**3. Sincronia (premissas de tempo).**

- *Síncrono:* existe um limite superior conhecido para o atraso de mensagem e para a velocidade de execução dos nós. Facilita muito os problemas, e é tentador assumir porque costuma ser verdade. Mas "quase sempre" não é "sempre": algoritmos síncronos falham de forma catastrófica quando o limite é violado, mesmo raramente e por pouco tempo.
- *Assíncrono:* nenhuma premissa de tempo. Mensagens podem demorar arbitrariamente e um nó pode pausar enquanto os outros seguem. Algoritmos desse modelo são muito robustos a picos de latência, mas alguns problemas são impossíveis nele.
- *Parcialmente síncrono:* o sistema é síncrono na maior parte do tempo, mas pode passar a se comportar de forma assíncrona de modo imprevisível (variantes: os limites existem mas são desconhecidos, ou só valem depois de um instante desconhecido). É o compromisso que descreve a maioria dos sistemas práticos e exige cuidado no uso.
- Atenção à homonímia: "síncrono" e "assíncrono" em chamadas de E/S (o chamador bloqueia ou não) não têm relação com o eixo de sincronia do modelo.
- Violações práticas de sincronia: perda de mensagem com retransmissão, filas por congestionamento, pausas do coletor de memória, troca de contexto, falta de página, contenção de disco, desvio de relógio.

**Propriedades de correção.**

- *Safety (segurança):* "nada de ruim acontece nunca". Uma violação aparece num prefixo finito da execução e é irreversível: toda continuação continua violando. Exemplos: dois nós nunca decidem valores diferentes; dois processos nunca estão juntos na seção crítica; um prazo fixo é uma propriedade de safety.
- *Liveness (progresso):* "algo bom acaba acontecendo". Nenhum prefixo finito a viola, pois sempre pode ser estendido para satisfazê-la. Exemplos: todo nó correto acaba decidindo; todo pedido acaba sendo respondido. Prazo sem limite fixo ("eventualmente") é liveness.
- Decomposição: toda propriedade de uma execução é a conjunção de uma de safety com uma de liveness. Safety se prova com invariante; liveness, com argumento de bem-fundação e normalmente com premissas de equidade (fairness) e de tempo.
- Por que orienta toda especificação: separa o que o sistema **nunca** pode violar, mesmo sob o pior comportamento do ambiente, do que ele só promete **quando o ambiente colabora**. Protocolos robustos fixam safety incondicional (vale sob qualquer atraso, partição ou pausa) e condicionam liveness a premissas de sincronia e de maioria de nós corretos.

**Falácias da computação distribuída** (premissas falsas que engenheiros assumem sem perceber): a rede é confiável; a latência é zero; a largura de banda é infinita; a rede é segura; a topologia não muda; há um único administrador; o custo de transporte é zero; a rede é homogênea. Uma nona, adicionada depois: a parte com quem se comunica é confiável. Cada falácia corresponde a uma violação de modelo: as quatro primeiras e a quinta definem o enlace; a sexta, a oitava e a nona definem quem e o que pode falhar ou divergir.

**Primeira lei do projeto de objetos distribuídos (Fowler).** "Não distribua seus objetos" (enunciada por Martin Fowler em *Patterns of Enterprise Application Architecture*). A diferença entre chamada em processo e chamada remota não se esconde atrás de uma fronteira de objeto: a chamada local é rápida e só falha por erro da aplicação; a remota é ordens de grandeza mais lenta e falha também por causa do outro processo e da conexão. Por isso a mesma interface não serve aos dois casos: código local pode fazer muitas chamadas finas, e a interface remota deve ser de grão grosso, agrupando o trabalho em poucas chamadas. Microsserviços cumprem a letra da lei, porque não buscam transparência entre local e remoto e preferem interações de grão grosso; Fowler ressalva, porém, que eles multiplicam a comunicação remota e, com ela, falhas, consistência, desempenho e dificuldade de refatorar entre fronteiras. É a mesma raiz das falácias acima (a latência é zero, a rede é confiável); a decisão de arquitetura correspondente está em [01-fundamentos-de-estilos-arquiteturais](../arquitetura-e-estilos/01-fundamentos-de-estilos-arquiteturais.md).

**Dois generais (rede).** Dois exércitos só se comunicam por mensageiros que podem ser capturados e precisam atacar juntos. Nenhum protocolo finito de mensagens e confirmações garante que ambos saibam, com certeza, que o outro vai atacar: a última mensagem pode sempre se perder, e cada confirmação exige outra confirmação. Consequência: sobre enlace com perda, **acordo com certeza em número finito de mensagens é impossível**. É a raiz do fato de que o remetente nunca sabe se a falta de resposta é perda do pedido, perda da resposta, lentidão ou queda do destino. Também ensina que se pode atingir confiança probabilística crescente, mas nunca certeza.

**Generais bizantinos (nós).** Um comandante e tenentes precisam concordar numa ordem, e alguns são traidores. Condições de consistência interativa: (IC1) todos os tenentes leais obedecem à mesma ordem; (IC2) se o comandante é leal, todo tenente leal obedece à ordem dele. Resultados:

- Com mensagens orais (conteúdo inteiramente sob controle do emissor, sem assinatura), é preciso `n >= 3f + 1` nós para tolerar `f` traidores. Com três generais não há solução para um traidor. O algoritmo de mensagens orais gasta `f + 1` rodadas e é recursivo.
- Com mensagens assinadas (não forjáveis, com repasse assinado), o requisito de número de nós cai muito (basta `n >= f + 2` para o acordo entre leais no modelo síncrono do artigo), mas o problema continua difícil na prática, e a rede precisa ser suficientemente conectada.
- O resultado `3f + 1` vale também no modelo parcialmente síncrono; o limiar para protocolos práticos de acordo bizantino é a maioria qualificada de mais de dois terços.

**Impossibilidade do consenso assíncrono determinístico (FLP).** Modelo: rede assíncrona com enlaces confiáveis (mensagens chegam, sem limite de atraso), nós com parada definitiva, **no máximo um** nó falho. Consenso exige: *terminação* (todo nó correto decide), *acordo* (ninguém decide valor diferente), *validade* (o valor decidido foi proposto por algum nó). Teorema: nenhum protocolo determinístico garante terminação em toda execução admissível. Esboço: existe configuração inicial *bivalente* (o resultado ainda pode ser 0 ou 1); e, de uma configuração bivalente, sempre existe uma ordem de entrega de mensagens que leva a outra bivalente; um escalonador adversário entrega todas as mensagens (execução admissível) mas mantém o sistema indeciso para sempre.

- O que FLP **proíbe**: garantir liveness (terminação) de consenso determinístico num modelo puramente assíncrono com ao menos uma falha possível.
- O que FLP **não proíbe**: safety (acordo e validade continuam garantíveis); consenso em modelos síncronos ou parcialmente síncronos; consenso randomizado (probabilidade de não decidir tende a zero); consenso com detectores de falha; execuções que decidem na prática (a execução infinita indecisa existe, mas é raríssima).
- Razão estrutural: num sistema assíncrono é impossível distinguir um nó lento de um nó morto. Se o protocolo esperar o nó suspeito, pode bloquear para sempre; se não esperar, pode excluir um nó vivo e divergir.
- O resultado propaga-se: todo problema equivalente a consenso (difusão com ordem total, eleição de líder estável, commit atômico não bloqueante) herda a impossibilidade.

**Detectores de falha não confiáveis (abstração).** Módulo que informa suspeitas sobre quais nós caíram, podendo errar. Classificação por duas propriedades: *completude* (nó que caiu é eventualmente suspeito por todos) e *exatidão* (nó correto não é suspeito: forte, nunca; eventual, só depois de um instante desconhecido). Um detector **perfeito** só existe em sistema síncrono com parada definitiva e enlaces confiáveis. Em sistema parcialmente síncrono existe o **eventualmente perfeito**: pode rotular errado temporariamente (nó correto como caído, ou caído como correto), mas eventualmente acerta para sempre. Em sistema assíncrono, nenhum detector baseado em timeout é significativo. A abstração permite separar "o algoritmo de acordo" da "premissa de tempo": o algoritmo é safety pura; o detector concentra a premissa necessária para liveness. (A implementação operacional de detecção fica em [resiliência](../resiliencia-e-tolerancia-a-falhas/).)

**Sincronia parcial.** O modelo de sincronia parcial mostra que consenso é solúvel quando o sistema se estabiliza em algum momento e tolera menos que metade de falhas de parada (ou menos que um terço de falhas bizantinas). Isso é o que os protocolos reais exploram: safety sempre; liveness quando a rede se comporta bem por tempo suficiente. Consenso em si está em [12-consenso-e-maquina-de-estados-replicada](./12-consenso-e-maquina-de-estados-replicada.md).

## Regras

1. **DEVE** declarar por escrito, no desenho, o modelo de sistema assumido (enlace, falha de nó, sincronia) antes de escolher protocolo. Porque: a correção só existe relativa ao modelo, e premissa implícita vira falha em produção.
2. **DEVE** especificar cada garantia como safety ou liveness e declarar de qual premissa cada liveness depende. Porque: safety deve valer sempre; liveness só quando o ambiente cooperar, e misturar as duas esconde o que acontece durante falhas.
3. **DEVE** garantir safety incondicional ao tempo: nenhuma decisão de correção pode depender de um timeout ter acertado. Porque: sob assincronia (pausa, partição, congestionamento) o timeout erra, e erro de timeout não pode virar dado divergente.
4. **DEVE** tratar "sem resposta" como estado desconhecido, com três hipóteses (pedido perdido, resposta perdida, destino lento ou morto), e projetar operações idempotentes ou verificáveis. Porque: pelo problema dos dois generais e pela indistinguibilidade lento/morto o emissor nunca obtém certeza. Detalhe em [18-ilusao-do-exactly-once](./18-ilusao-do-exactly-once.md).
5. **DEVE** gravar em armazenamento durável, antes de responder, todo estado de que o protocolo depende após reinício (promessas, votos, termos, posição de log), quando o modelo for parada com recuperação. Porque: um nó que volta esquecendo uma promessa pode contradizê-la e violar safety.
6. **DEVE** assumir como piso o modelo assíncrono ou parcialmente síncrono para qualquer protocolo entre processos em máquinas distintas. Porque: assumir sincronia total funciona "quase sempre" e falha catastroficamente quando o limite é rompido.
7. **DEVE** descartar qualquer desenho que prometa terminação garantida de consenso determinístico em rede assíncrona com falhas, e qualquer desenho que prometa acordo com certeza sobre canal com perda em número finito de mensagens. Porque: ambos são resultados de impossibilidade, não limitações de engenharia.
8. **DEVERIA** tratar a premissa de sincronia como parâmetro de disponibilidade, não de correção: timeouts maiores reduzem falsas suspeitas e aumentam o tempo de recuperação. Porque: o detector eventualmente perfeito só acerta depois de estabilizar, e o preço do erro de timeout é desempenho, se a regra 3 foi respeitada.
9. **DEVERIA** usar, como ponto de partida, a hierarquia de falhas: adotar parada com recuperação por padrão, e só subir para bizantino quando houver razão concreta (ver Decisões). Porque: tolerância bizantina custa mais nós, mais rodadas, assinaturas e complexidade.
10. **DEVERIA** revisar a lista de falácias a cada desenho de integração entre processos remotos e registrar qual premissa de rede cada chamada assume. Porque: a maioria dos incidentes distribuídos nasce de falácia herdada de código local.
11. **DEVERIA** validar protocolos novos ou adaptados com especificação formal e verificação de modelo, e com testes de injeção de falha, antes de confiar na intuição. Porque: algoritmos plausíveis e com reputação tinham erros de safety encontrados só por modelagem. Ver [22-metodos-formais-para-protocolos-distribuidos](./22-metodos-formais-para-protocolos-distribuidos.md).
12. **EVITAR** confundir falha por indisponibilidade com falha por desvio. Misturar "o nó caiu" com "o nó mente" leva a pagar custo bizantino sem necessidade ou a ignorar corrupção real. Porque: são modelos distintos com custos distintos.
13. **EVITAR** implementar protocolo de acordo por conta própria a partir de descrição informal. Porque: erros de borda (reinício, mensagens duplicadas, atraso extremo) só aparecem fora do caminho feliz; prefira componente de consenso já verificado.
14. **EVITAR** usar relógio local de parede para decidir ordem ou validade de concessão sem margem de incerteza. Porque: relógios divergem e pausam. Ver [02-relogios-fisicos-e-incerteza-de-tempo](./02-relogios-fisicos-e-incerteza-de-tempo.md).
15. **DEVERIA** desenhar toda interface que cruza processo de grão grosso (uma chamada traz ou executa o trabalho que o chamador precisa, em vez de várias chamadas finas em sequência) e **EVITAR** distribuir um componente só porque a chamada local era barata. Porque: custo de latência e falhas parciais multiplica por chamada; a lei de Fowler vale também para serviços, que cumprem a letra da lei ao ter interfaces de grão grosso, mas não ficam isentos do custo da comunicação remota.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Todos os nós são operados e controlados pela mesma organização, em infraestrutura própria | Modelo de parada com recuperação; sem tolerância bizantina | Avalie bizantino conforme as linhas abaixo |
| Participantes pertencem a organizações que não confiam entre si e há incentivo para trapacear (livro-razão compartilhado, consórcio) | Protocolo tolerante a falhas bizantinas, com `n >= 3f + 1`, identidades autenticadas e assinaturas | Parada com recuperação |
| Risco real é corrupção silenciosa de dados, defeito de hardware ou bug (e não adversário) | Mitigue com somas de verificação, validação ponta a ponta, diversidade e auditoria; não pague por protocolo bizantino completo | Mesma conclusão: bizantino só para desvio deliberado ou arbitrário |
| Premissa de tempo é "limite conhecido de atraso" | Trate como sincronia parcial: use o limite só para liveness, nunca para safety | Se precisar de safety dependente de tempo, adicione margem de incerteza medida e proteção de concessão (ver tópico de relógios físicos) |
| Precisa de decisão única, replicada e tolerante a falha de nó | Use consenso em modelo parcialmente síncrono com maioria de nós corretos; aceite indisponibilidade durante instabilidade | Se a decisão pode ser parcial ou comutativa, evite coordenação (ver [17-coordenacao-minima-e-monotonicidade](./17-coordenacao-minima-e-monotonicidade.md)) |
| Operação sem resposta no prazo | Considere estado desconhecido; consulte o estado ou reenvie com chave de idempotência | Nunca assuma que falhou nem que teve sucesso |
| Precisa de terminação garantida em rede totalmente assíncrona | Use consenso randomizado, ou reduza a exigência para safety com liveness condicionada | Aceite que a exigência é inalcançável |
| Número de nós `n` e falhas toleradas `f` (parada) | Exija `n >= 2f + 1` para maioria; `n >= 3f + 1` para bizantino | Menos nós não tolera `f` falhas com safety |
| Dois sistemas precisam concordar sobre um fato por canal com perda | Reduza o risco com reconciliação e compensação em vez de buscar certeza | Não tente fechar a última confirmação |

> Nota (posição minoritária): parte da literatura de engenharia argumenta que o resultado FLP é pouco relevante na prática porque sistemas reais não são totalmente assíncronos e a probabilidade de execução indecisa infinita é desprezível. A posição dominante, adotada aqui, é que FLP continua orientando o projeto: define onde a liveness precisa de premissa de tempo explícita e por que timeouts não podem sustentar safety. Outra divergência: alguns autores tratam a classificação omissão como caso à parte, enquanto outros a incluem em parada com recuperação; aqui ela é tratada à parte porque exige retransmissão e detecção de perda.

## Checklist

**Ao planejar**

- [ ] O modelo (enlace, falha de nó, sincronia) está escrito e revisado pelo time.
- [ ] Cada garantia está classificada como safety ou liveness, com a premissa de que a liveness depende.
- [ ] O nível de falha (parada definitiva, recuperação, bizantino) está justificado com base em quem opera os nós e em quem pode trapacear.
- [ ] Está definido o que é estado durável e o que pode se perder num reinício.
- [ ] Está definido o número de nós `n` e as falhas `f` toleradas, com a conta de quórum correspondente.
- [ ] Nenhuma decisão de correção depende de timeout, de relógio de parede ou de "nó morto" detectado por silêncio.
- [ ] Cada chamada remota tem plano para o estado "sem resposta" (idempotência, consulta, reconciliação).
- [ ] As falácias foram percorridas uma a uma para as integrações do desenho.

**Ao revisar**

- [ ] O que acontece durante partição, pausa longa de um nó e reinício de um nó está descrito: safety mantida, liveness suspensa e retomada.
- [ ] Não há promessa de terminação garantida de consenso determinístico em rede assíncrona.
- [ ] Não há suposição de que a rede entrega, entrega uma vez, entrega em ordem ou entrega dentro de um prazo.
- [ ] Mensagens duplicadas, atrasadas e reordenadas são toleradas pelo protocolo.
- [ ] Nó recuperado não contradiz promessas anteriores (estado durável gravado antes de responder).
- [ ] Há teste de injeção de falha ou verificação de modelo cobrindo falhas e atrasos extremos.
- [ ] Falha bizantina foi descartada ou adotada com justificativa explícita.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Se não respondeu em N segundos, está morto" usado para decidir exclusão definitiva ou concessão exclusiva | Tratar como suspeita; usar concessão com expiração e prova de validade (token crescente) verificada pelo recurso protegido |
| Dois nós ativos acreditam ser o líder após pausa ou partição | Impor safety por quórum ou por número de época crescente que o recurso verifica; líder antigo é rejeitado |
| Chamada remota tratada como chamada local (sem prazo, sem plano de falha parcial) | Prazo, idempotência, estado desconhecido e tratamento de falha parcial explícitos |
| Interface remota fina, com muitas chamadas em sequência para uma tarefa (objeto ou serviço distribuído "porque ficou limpo") | Agrupar em chamada de grão grosso; se a divisão só existe por organização do código, não distribuir |
| Projeto que assume "a rede não particiona" ou "a latência é pequena" | Explicitar comportamento sob partição e sob latência alta, com safety mantida |
| Reenvio sem deduplicação gera efeito duplicado | Chave de idempotência e deduplicação no receptor |
| Nó reiniciado sem estado durável volta e vota de novo de forma diferente | Gravar voto, promessa e posição do log antes de responder |
| Protocolo bizantino adotado para ambiente de confiança total | Voltar a parada com recuperação e tratar corrupção com validação de integridade |
| Ambiente com participantes que não confiam entre si usando protocolo de parada | Adotar tolerância bizantina ou mudar a arquitetura de confiança |
| Algoritmo copiado de texto informal, "obviamente correto" | Especificação formal, verificação de modelo e teste de falhas antes de adotar |
| Promessa de "exatamente uma vez" ponta a ponta sem mecanismo de deduplicação | Entrega pelo menos uma vez mais idempotência (ver [18-ilusao-do-exactly-once](./18-ilusao-do-exactly-once.md)) |
| Cálculo de quórum feito sobre `n` sem considerar falhas simultâneas e reconfiguração | Calcular `f` tolerado e planejar troca de membros |
| Testes só no caminho feliz, em máquina única | Injetar atraso, perda, duplicação, pausa e reinício em ambiente multi-máquina |

## Exemplo agnóstico

Contrato de um registro replicado em estilo de modelo: modelo, safety, liveness e o tratamento de "sem resposta" no chamador. É só a especificação. O protocolo que a cumpre está em [12-consenso-e-maquina-de-estados-replicada](./12-consenso-e-maquina-de-estados-replicada.md) e deve vir de componente verificado (regra 13).

```
MODELO
  rede:      perda justa (perda, duplicação e reordenação possíveis; reenvio infinito entrega)
  nós:       parada com recuperação; estado durável = tudo o que o protocolo de acordo promete aos pares
  tempo:     parcialmente síncrono (limites desconhecidos; valem após instante T desconhecido)
  falhas:    no máximo f de n nós indisponíveis ao mesmo tempo, com n = 2f + 1

SAFETY   (vale sempre, sob qualquer atraso, partição ou pausa)
  S1 acordo:    dois nós nunca decidem valores diferentes para a mesma posição
  S2 validade:  o valor decidido foi proposto por algum cliente
  S3 durabilidade: valor decidido sobrevive a qualquer reinício de f nós

LIVENESS (vale se, a partir de T, existir maioria de nós correta e comunicante)
  L1 terminação: toda posição que recebeu proposta de um cliente correto é eventualmente decidida
                 (não necessariamente com o valor daquele cliente)

OPERAÇÃO escrever(posicao, valor, id_requisicao):
  proposta = (id_requisicao, valor)                # o id distingue o meu valor de outro igual
  d = acordo.propor(posicao, proposta, prazo)      # componente de consenso; ver tópico 12
  se d é decisão e d == proposta:  retornar SUCESSO
  se d é decisão e d != proposta:  retornar OCUPADA(d)   # definitivo: outro valor venceu a posição
  senão (prazo estourou, ou só chegaram recusas):
                                   retornar DESCONHECIDO # nunca presumir sucesso nem falha

  # quem recebe DESCONHECIDO: repetir na MESMA posição com o MESMO id, ou consultar a decisão.
  # Levar o pedido a outra posição antes de conhecer a decisão pode gravá-lo duas vezes.
```

O prazo da operação afeta apenas a liveness (quanto tempo até desistir de esperar). Nenhuma das regras S1 a S3 depende dele.

**Por que não basta "enviar a todos e contar maioria".** Um receptor que aceita qualquer proposta de número maior viola S1: X é aceito por uma maioria e dado como decidido; depois chega Y com número maior, e a mesma maioria o aceita. O protocolo precisa de uma fase anterior, em que o proponente consulta uma maioria e adota o valor já aceito de maior número. Pelo mesmo motivo, recusa da maioria não é falha definitiva: um valor aceito por uma minoria ainda pode ser adotado e decidido por outro proponente.

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 8 (The Trouble with Distributed Systems: falhas parciais, redes não confiáveis, relógios não confiáveis, modelos de sistema, safety e liveness) e cap. 9 (consistência e consenso, com a impossibilidade FLP) — (não aberto: citado por conhecimento consolidado) — embasa: modelos de sincronia e de falha, safety/liveness e a intuição lento vs. morto; as regras foram confirmadas nas notas de aula do mesmo autor, listadas abaixo.
- Martin Fowler, *Patterns of Enterprise Application Architecture*, origem do enunciado da primeira lei (segundo os dois textos de Fowler abertos) — (não aberto: citado por conhecimento consolidado; o capítulo online mencionado pelo blog de Fowler não foi aberto; a lei e a argumentação foram lidas nos dois textos de Fowler abertos, em Artigos/papers e Blogs) — embasa: "não distribua seus objetos".

**Artigos/papers**

- Leslie Lamport, Robert Shostak, Marshall Pease, *The Byzantine Generals Problem* — https://lamport.org/pubs/byz.pdf — embasa: condições IC1 e IC2, impossibilidade com três generais e um traidor, requisito `3m + 1` com mensagens orais, caso de mensagens assinadas.
- Leslie Lamport, *Paxos Made Simple*, seção 2.2 — https://lamport.azurewebsites.net/pubs/paxos-simple.pdf — embasa: condição P2c e fase de preparação, que obrigam a proposta posterior a carregar o valor já aceito de maior número.
- Martin Kleppmann cita nas notas de aula (abaixo) os artigos de Fischer, Lynch e Paterson (impossibilidade do consenso), Dwork, Lynch e Stockmeyer (sincronia parcial) e Chandra e Toueg (detectores de falha); o conteúdo desses resultados foi lido nas fontes secundárias abertas listadas aqui, não nos artigos originais (os links diretos dos originais não puderam ser lidos).
- Martin Fowler, "Distributed Objects Microservices" (artigo sobre a primeira lei e microsserviços) — https://martinfowler.com/articles/distributed-objects-microservices.html — embasa: chamada local rápida versus remota ordens de grandeza mais lenta e com falhas próprias, interfaces remotas de grão grosso, microsserviços cumprem a letra da lei, ressalva sobre a multiplicação de comunicação remota; Fowler declara a evidência sobre microsserviços ainda inconclusiva.

**Blogs**

- Martin Fowler, "First Law" (1 de novembro de 2004) — https://martinfowler.com/bliki/FirstLaw.html — embasa: apenas o enunciado "não distribua seus objetos" e sua origem no livro de padrões de arquitetura corporativa; a página não traz a justificativa.
- Henry Robinson, *A Brief Tour of FLP Impossibility* — https://www.the-paper-trail.org/post/2008-08-13-a-brief-tour-of-flp-impossibility/ — embasa: premissas do modelo FLP, enunciado, esboço por bivalência, o que FLP não diz e como sistemas práticos o contornam.
- Marc Brooker, *Model checking* (post de 2014) — https://brooker.co.za/blog/2014/03/08/model-checking.html — embasa: algoritmos com reputação e prova informal podem estar incorretos; valor da especificação formal e verificação de modelo.
- Jeff Hodges, *Notes on Distributed Systems for Young Bloods* — https://www.somethingsimilar.com/2013/01/14/notes-on-distributed-systems-for-young-bloods/ — embasa: falha parcial como dificuldade central, projetar para falha, estudar dois generais e generais bizantinos.

**Sites/guias de referência**

- Martin Kleppmann, *Concurrent and Distributed Systems* (notas de aula, Universidade de Cambridge) — https://www.cl.cam.ac.uk/teaching/2122/ConcDisSys/dist-sys-notes.pdf — embasa: problema dos dois generais, modelos de enlace, de falha de nó e de sincronia, conversões entre tipos de enlace, detector de falha perfeito e eventualmente perfeito, `3f + 1`.
- Wikipedia, *Safety and liveness properties* — https://en.wikipedia.org/wiki/Safety_and_liveness_properties — embasa: definições de safety e liveness, decomposição de Alpern e Schneider, observação de violações em prefixos finitos.
- Wikipedia, *Fallacies of distributed computing* — https://en.wikipedia.org/wiki/Fallacies_of_distributed_computing — embasa: lista das oito falácias, a nona (confiança na outra parte) e a atribuição histórica.
