---
assunto: resiliencia-e-tolerancia-a-falhas
topico: degradacao-graciosa-e-fallbacks
resumo: Como manter o serviço útil com capacidade reduzida quando dependências falham, quais respostas alternativas usar, quando recusar em vez de degradar e como evitar que o próprio fallback vire a causa do incidente.
quando_ler: ao classificar dependências de uma funcionalidade, ao desenhar a resposta de um serviço quando uma chamada falha, ao propor um "plano B" para um componente ou ao decidir entre falhar fechado e falhar aberto.
relacionados: [resiliencia-e-tolerancia-a-falhas/01-fundamentos-de-resiliencia-e-confiabilidade, resiliencia-e-tolerancia-a-falhas/02-modos-de-falha-em-sistemas-distribuidos, resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos, resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter, resiliencia-e-tolerancia-a-falhas/07-circuit-breaker, resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos, resiliencia-e-tolerancia-a-falhas/12-load-shedding, resiliencia-e-tolerancia-a-falhas/14-estabilidade-estatica-e-planos-de-controle-e-de-dados, resiliencia-e-tolerancia-a-falhas/15-redundancia-e-dominios-de-falha, resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover, resiliencia-e-tolerancia-a-falhas/20-chaos-engineering, resiliencia-e-tolerancia-a-falhas/21-analise-de-modos-de-falha-e-composicao-de-padroes]
---
# Degradação graciosa e fallbacks

## Conceitos

**Degradação graciosa** é a capacidade de um serviço continuar cumprindo sua função essencial, com qualidade ou completude reduzida, quando uma ou mais dependências ficam indisponíveis, lentas ou sobrecarregadas. A alternativa é o modelo binário: tudo funciona ou tudo falha. Em sistemas compostos por muitas partes, o modelo binário faz a disponibilidade do todo ser o produto das disponibilidades das partes. A degradação graciosa quebra esse produto ao transformar falhas de dependências em perda parcial de utilidade, não em perda total.

**Dependência crítica (dura)**: sem ela a função principal não pode ser cumprida com correção. Exemplo: a autorização de um pagamento em um fluxo de compra. **Dependência opcional (suave)**: sem ela a função principal ainda entrega valor, só que menos. Exemplo: recomendações personalizadas em uma página inicial. A classificação é uma decisão de negócio tanto quanto técnica: pergunta-se o que deve acontecer quando nem todos os requisitos podem ser cumpridos e qual deles é abandonado primeiro. Uma dependência classificada como crítica no desenho pode ser rebaixada a opcional se existir uma resposta alternativa aceitável; o objetivo do desenho é **converter dependências duras em suaves** onde o negócio permitir.

**Colheita e rendimento (harvest e yield).** Duas métricas descrevem o que o usuário recebe sob falha:

- *Rendimento (yield)*: probabilidade de uma requisição ser completada (o que se chama de disponibilidade).
- *Colheita (harvest)*: fração dos dados que a resposta realmente reflete (completude).

Sob falha, o sistema escolhe entre não responder (reduz o rendimento) e responder de forma imperfeita (mantém o rendimento, reduz a colheita). Degradar é, em essência, **trocar colheita por rendimento**. Nem toda aplicação tolera redução de colheita: uma leitura binária de presença/ausência ou uma autorização financeira não admitem "resposta aproximada". Outras toleram bem: busca sobre um índice particionado, agregações aproximadas, páginas compostas por blocos independentes.

**Níveis de degradação.** Degradar não é um interruptor único. O desenho define uma escada ordenada, por exemplo:

| Nível | Estado | Exemplo de comportamento |
|---|---|---|
| 0 | Normal | Funcionalidade completa |
| 1 | Enriquecimento perdido | Blocos opcionais omitidos ou preenchidos com padrão |
| 2 | Dados possivelmente desatualizados | Leitura servida de cópia local, escrita bloqueada ou enfileirada |
| 3 | Somente núcleo | Apenas o fluxo crítico; demais funções desligadas |
| 4 | Recusa controlada | Rejeição explícita e rápida de parte da carga ([load shedding](./12-load-shedding.md)) |

Cada nível tem gatilho, comportamento, limite de duração e condição de retorno definidos antes do incidente.

**Tipos de resposta alternativa**

1. **Valor padrão**: constante segura ou configuração embarcada. Aceitável quando o padrão é conhecido como correto o bastante (ex.: parâmetros de configuração com defaults versionados).
2. **Dado em cache possivelmente desatualizado**: última resposta boa. Aceitável quando a defasagem tem limite conhecido e o consumidor tolera. As estratégias de cache e de servir conteúdo desatualizado são tratadas em [escalabilidade-e-performance](../escalabilidade-e-performance/).
3. **Resultado parcial**: parte da resposta, com indicação do que falta. Aceitável quando as partes são independentes.
4. **Funcionalidade desligada**: o bloco simplesmente não aparece ou o botão fica indisponível. Aceitável para funções acessórias.
5. **Operação adiada**: a escrita é aceita em uma fila durável e processada depois. Aceitável quando o usuário tolera efeito tardio e o sistema garante entrega e idempotência ([idempotência](./06-idempotencia-conceito.md)).
6. **Aproximação ou versão mais barata**: algoritmo mais simples, índice reduzido, menor qualidade de mídia. Reduz o trabalho por requisição, o que também alivia a sobrecarga.
7. **Recusa explícita**: erro rápido e claro. Não é degradação, mas é a resposta certa quando nenhuma alternativa é segura (ver "falhar fechado").

**Degradação por falha versus degradação por carga.** Há dois gatilhos distintos. Na degradação por falha, uma dependência ficou indisponível e o serviço contorna. Na degradação por carga, o serviço, perto da saturação, reduz o trabalho por requisição para sustentar mais requisições. Ambas usam as mesmas respostas alternativas. Descartar uma fração do tráfego é [load shedding](./12-load-shedding.md); degradar vai além e reduz a qualidade de cada resposta.

**O problema central do fallback.** Um fallback é um segundo caminho de código, executado só quando o primeiro falha. Isso cria um **modo operacional** em que o sistema entra apenas nos momentos de maior estresse, com as seguintes propriedades perigosas:

- É raramente exercitado, logo bugs latentes sobrevivem meses ou anos; quem escreveu pode já ter saído da equipe.
- É difícil de testar: reproduzir sobrecarga, exaustão de memória e combinações de falhas em muitas máquinas é caro.
- Costuma ser mais lento, mais caro ou menos capaz, e pode piorar o serviço quando ativado em massa.
- Tem perfil de recursos diferente: acrescenta carga (consultas à fonte original, logs extras) exatamente quando recursos compartilhados estão no limite.
- Produz **carga bimodal**: o sistema se comporta de um jeito em operação normal e de outro, inesperado, sob falha.
- Pode **esconder a falha**: se o fallback responde e ninguém mede, o primário pode estar quebrado há semanas.

O caso canônico: dados de uma dependência eram mantidos em cache por servidor, com fallback para consulta direta ao banco quando o cache falhasse. Os caches falharam juntos, todos os servidores consultaram o banco ao mesmo tempo, o banco travou e a falha parcial virou indisponibilidade total. O fallback era a rota da cascata ([falhas em cascata](./03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md)).

A conclusão não é "nunca degradar". É: **o caminho alternativo deve ser mais simples que o primário, deve ser exercitado continuamente e não deve aumentar a dependência de recursos compartilhados que o primário já usa.**

## Regras

1. **DEVE** classificar cada dependência de cada funcionalidade como crítica ou opcional, por escrito, antes de implementar. Porque: sem classificação, qualquer erro vira erro da requisição inteira e a disponibilidade vira o produto das disponibilidades.
2. **DEVE** definir o núcleo da funcionalidade (o menor conjunto de capacidades que ainda entrega o valor central) e verificar que ele não depende de nenhuma dependência opcional. Porque: uma dependência "opcional" chamada em série no caminho do núcleo é, na prática, crítica.
3. **DEVE** tratar cada chamada a dependência opcional com prazo curto e isolamento próprio ([timeouts](./04-timeouts-e-propagacao-de-prazos.md), [bulkhead](./08-bulkhead-e-isolamento-de-recursos.md), [circuit breaker](./07-circuit-breaker.md)), de modo que sua lentidão não consuma o orçamento de latência nem os recursos do caminho crítico. Porque: a falha mais comum de dependência opcional é a lentidão, não o erro, e ela derruba o núcleo por esgotamento de recursos.
4. **DEVE** declarar, para cada resposta alternativa, o limite de defasagem ou de perda aceito e quem o aprovou (produto, risco ou jurídico quando aplicável). Porque: "melhor que nada" não é critério; dado velho demais pode ser pior que erro.
5. **DEVE** tornar a degradação observável: métrica de quantas respostas saíram degradadas, por tipo e por dependência, com alerta quando a proporção passa de um limite. Porque: fallback silencioso mascara falha do primário e impede de saber que a margem de segurança acabou.
6. **DEVE** sinalizar o estado degradado ao chamador na própria resposta (campo, cabeçalho ou código de estado distinto) e, quando houver interface, ao usuário. Porque: o chamador pode precisar decidir diferente (não cachear, não tomar decisão de dinheiro, tentar de novo mais tarde) e o usuário não deve inferir que um dado desatualizado é atual.
7. **DEVE** exercitar todo modo degradado antes do incidente e de forma recorrente: testes automatizados, injeção de falha em ambiente de pré-produção e em produção controlada ([chaos engineering](./20-chaos-engineering.md)). Porque: o caminho que nunca roda é o caminho que, em geral, não funciona.
8. **DEVE** falhar fechado (recusar) quando a ação sem a verificação ou o dado correto pode causar dano irreversível, perda financeira, violação de segurança ou de conformidade. Porque: nesses casos a disponibilidade vale menos que a correção.
9. **DEVERIA** preferir tornar o caminho primário mais confiável (redundância, isolamento, dados empurrados com antecedência) a construir um segundo caminho de dados. Porque: o ganho de confiabilidade é obtido sem criar um modo raro e sem teste.
10. **DEVERIA** preferir "empurrar" dados necessários para onde serão usados, de forma proativa (distribuição periódica, cópia local atualizada em segundo plano), a "puxar" sob demanda no momento crítico, quando se pretende resiliência a queda da fonte. Porque: a requisição deixa de depender de uma chamada remota no instante da falha; é a base de [estabilidade estática](./14-estabilidade-estatica-e-planos-de-controle-e-de-dados.md).
11. **DEVERIA** converter fallback em *failover* quando o caminho alternativo é necessário: manter os dois caminhos ativos e em uso contínuo (por exemplo, dividindo uma fração do tráfego entre eles). Porque: o caminho alternativo permanece provado em produção e deixa de ser um modo raro.
12. **DEVERIA** manter o mecanismo de degradação simples, com poucos estados e gatilhos explicáveis em uma frase, e com chave de desligamento rápido e parâmetros ajustáveis em tempo de execução. Porque: degradação complexa pode ser acionada sem necessidade ou entrar em ciclos de realimentação.
13. **DEVERIA** limitar o tempo em modo degradado (com alerta de permanência) e definir explicitamente a transição de volta, com histerese. Porque: oscilar entre normal e degradado a cada flutuação gera carga irregular e comportamento imprevisível.
14. **DEVERIA** garantir que valores padrão e configurações de contingência embarcados sejam versionados, mantidos atualizados e cobertos pelos testes. Porque: defaults envelhecem e viram a causa do incidente quando finalmente são usados.
15. **EVITAR** fallback que consulta a mesma fonte compartilhada que provavelmente está falhando (ex.: cache falhou, cai no banco de todos os servidores ao mesmo tempo). Porque: transforma falha parcial em sobrecarga coordenada da dependência mais difícil de escalar.
16. **EVITAR** esvaziar ou invalidar o estado local como consequência de uma atualização que falhou. Porque: o último estado conhecido bom costuma ser melhor que nenhum estado.
17. **EVITAR** fallback que escreve ou decide em nome de outro sistema sem a verificação original (por exemplo, aprovar "por padrão" uma operação sensível). Porque: cria inconsistência e abre brecha de segurança.
18. **EVITAR** degradação em cadeia sem coordenação: vários serviços, cada um com seu fallback, respondendo "sucesso" com dados defasados, sem propagar o estado degradado. Porque: o degradado se perde no caminho e o usuário final recebe dado velho sem aviso.
19. **EVITAR** retentativas disfarçadas de fallback (reenviar a mesma chamada a outra réplica sem orçamento). Porque: retentativas sem limite viram o fallback oculto e amplificam carga; use orçamento ([retentativas](./05-retentativas-backoff-e-jitter.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A dependência não está no caminho do núcleo e a ausência só reduz valor (recomendação, enriquecimento, métrica) | Trate como opcional: prazo curto, isolamento, omitir o bloco ou usar padrão | Trate como crítica e proteja com redundância, não com fallback |
| A dependência é crítica e existe uma cópia recente aceitável | Servir da cópia com limite de defasagem declarado e sinalização de estado | Falhar rápido com erro claro |
| A dependência é crítica e a operação é irreversível ou financeira | Falhar fechado: recusar ou adiar com garantia de processamento posterior | Se o adiamento é seguro e idempotente, aceitar em fila durável |
| Os dados vêm de várias fontes independentes e algumas falham | Resultado parcial indicando a completude, mantendo as partes válidas | Se o resultado parcial é enganoso (ex.: soma incompleta), falhar ou marcar como indisponível |
| Uma verificação de segurança ou de conformidade não pode ser executada | Falhar fechado (negar) | Falhar aberto só com justificativa de risco explícita e prazo curto |
| Um controle de proteção (limitador de taxa, filtro de abuso) está indisponível e o dano potencial é baixo | Falhar aberto com alarme e limite local de contingência | Se a proteção impede dano grave, falhar fechado |
| O serviço está perto da saturação por carga | Reduzir trabalho por requisição (modo barato) antes de recusar tráfego | Recusar parte da carga ([load shedding](./12-load-shedding.md)) |
| Já existe caminho alternativo planejado | Mantê-lo em uso contínuo (fração do tráfego) ou testá-lo por injeção de falha periódica | Tratar o caminho como não confiável e não contar com ele no dimensionamento |
| Primário pode ser fortalecido (replicação, isolamento, dados empurrados) | Fortalecer o primário | Só então considerar fallback simples |
| Aplicação em uma única máquina que provavelmente está falhando de qualquer forma | Falhar rápido e reiniciar ([crash-only](./17-recuperacao-rapida-e-software-crash-only.md)) | Fallback apenas se for exercitado e simples |

**Falhar aberto versus fechado.** *Fechado*: na dúvida, negar, recusar ou parar. *Aberto*: na dúvida, permitir ou prosseguir. O critério é o **custo do erro em cada direção**:

- Controle de autorização, validação antifraude em operação de valor, limites regulatórios, verificação de integridade antes de aplicar mudança: **fechado**. Permitir indevidamente custa mais que negar indevidamente.
- Recomendação, personalização, telemetria, limitação de abuso de baixo risco, mecanismos de proteção que, se caírem fechados, derrubam o serviço inteiro: **aberto**, com alarme.
- Configuração de segurança que não pode ser lida: usar a última configuração válida conhecida e, se ela não existir, fechar.
- Dado de plano de controle indisponível: manter operando com o último estado válido do plano de dados, sem aceitar mudanças ([estabilidade estática](./14-estabilidade-estatica-e-planos-de-controle-e-de-dados.md)).
- Registrar sempre qual política cada componente adota, para não haver surpresa durante o incidente.

> Nota (posição minoritária): parte da literatura trata degradação graciosa como virtude geral e recomenda planejar uma resposta alternativa para toda falha de dependência. A orientação dominante em operação de grande escala é mais cautelosa: priorizar o primário, preferir dados empurrados e retentativas do chamador, e aceitar fallback apenas quando simples, medido e exercitado continuamente. As duas posições se conciliam: a degradação planejada e testada de blocos opcionais é recomendada; o fallback "reserva" que busca a mesma informação por outra rota é o que se deve evitar. Uma crítica adicional ao modelo de colheita e rendimento é que ele mistura três ideias distintas (reduzir dados para economizar banda, servir cópia para economizar latência, devolver resposta parcial para manter disponibilidade) e que cada uma tem compromissos próprios.

## Checklist

**Ao planejar**

- [ ] Listei todas as dependências da funcionalidade (síncronas, assíncronas, de configuração, de observabilidade).
- [ ] Classifiquei cada uma como crítica ou opcional, com a justificativa de negócio.
- [ ] Defini o núcleo e confirmei que nenhuma dependência opcional está no caminho dele.
- [ ] Para cada dependência opcional, escolhi a resposta alternativa (padrão, cópia, parcial, desligada, adiada) e o limite de defasagem ou perda.
- [ ] Para cada dependência crítica, decidi entre redundância, adiamento seguro ou recusa; não confiei em fallback.
- [ ] Defini a escada de níveis de degradação, gatilhos, limite de tempo e condição de retorno.
- [ ] Decidi falhar aberto ou fechado em cada controle de proteção ou verificação, com justificativa de risco.
- [ ] Verifiquei que o caminho alternativo não aumenta carga em recurso compartilhado já sob estresse.
- [ ] Defini como o estado degradado é sinalizado ao chamador e ao usuário.
- [ ] Planejei como o caminho alternativo será exercitado continuamente.

**Ao revisar**

- [ ] Toda chamada a dependência opcional tem prazo curto, isolamento e tratamento de erro explícito.
- [ ] Nenhum erro de dependência opcional propaga como erro da requisição principal.
- [ ] Existe métrica e alerta de proporção de respostas degradadas por tipo e dependência.
- [ ] A resposta degradada é distinguível da normal (campo, cabeçalho ou estado).
- [ ] Há teste automatizado de cada modo degradado, e ao menos um exercício por injeção de falha.
- [ ] Defaults embarcados e configurações de contingência estão versionados e testados.
- [ ] Cópias servidas na falha têm idade máxima e não são servidas além dela.
- [ ] Não há fallback que consulte a mesma fonte compartilhada de todos os servidores simultaneamente.
- [ ] Controles de segurança falham fechados; controles de conveniência falham abertos com alarme.
- [ ] Há chave de desligamento rápido do modo degradado e do próprio mecanismo de degradação.
- [ ] A saída do modo degradado tem histerese e não oscila.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Página ou resposta falha inteira porque um bloco opcional falhou | Isolar o bloco, aplicar prazo curto e omitir ou preencher com padrão |
| Fallback para a fonte primária de todos os servidores ao mesmo tempo quando o cache falha | Cópia local com atualização em segundo plano, coalescer requisições, limitar concorrência para a fonte |
| Caminho alternativo nunca executado em produção nem em teste | Exercitá-lo continuamente (fração de tráfego) ou por injeção de falha periódica |
| Fallback responde com sucesso e ninguém percebe que o primário está fora há dias | Métrica e alerta de proporção de respostas degradadas |
| Valor padrão desatualizado que causa comportamento errado quando finalmente usado | Versionar, testar e revisar defaults como código |
| Dado desatualizado apresentado como atual | Sinalizar defasagem e marcar a resposta como degradada |
| Dependência "opcional" chamada em série no caminho do núcleo, sem prazo | Prazo curto, chamada paralela ou assíncrona, isolamento |
| Esvaziar o estado local após falha de atualização | Manter o último estado bom e registrar a falha |
| Verificação de segurança que, ao falhar, libera a operação | Falhar fechado e alertar |
| Proteção (limitador, filtro) que, ao falhar fechado, derruba o serviço inteiro | Falhar aberto com limite local de contingência e alarme |
| Degradação complexa que entra e sai em ciclos | Simplificar, adicionar histerese e chave de desligamento |
| Retentativas em outra réplica sem orçamento usadas como "fallback" | Orçamento de retentativas e limites de concorrência |
| Operação financeira aceita "por padrão" quando a verificação cai | Recusar ou adiar com garantia de processamento posterior |
| Cada serviço da cadeia degrada sem informar o estado a montante | Propagar o indicador de degradação na resposta |

## Exemplo agnóstico

Composição de uma página de resumo de conta com um núcleo e três blocos opcionais, mais uma ação sensível que falha fechada.

```
NIVEIS = {NORMAL, SEM_ENRIQUECIMENTO, SOMENTE_NUCLEO}

funcao resumo_conta(requisicao):
    prazo_total = requisicao.prazo            # herdado do chamador
    resposta = nova_resposta()
    resposta.estado = NORMAL

    # núcleo: dependência crítica, sem fallback de dado
    saldo = chamar(servico_saldo, prazo = min(prazo_total, 300ms))
    se saldo.falhou:
        retornar erro_rapido(INDISPONIVEL)    # não inventa saldo
    resposta.saldo = saldo.valor

    # opcionais: cada um isolado, com prazo curto e substituto declarado
    para bloco em [recomendacoes, historico_recente, cotacoes]:
        se nivel_atual() == SOMENTE_NUCLEO:
            resposta.omitidos.adicionar(bloco.nome)
            medir("resposta_degradada", bloco = bloco.nome, tipo = "omitido", motivo = "nivel")
            continuar
        r = chamar_isolado(bloco.servico, prazo = bloco.prazo_curto,
                           pool = bloco.pool_proprio)
        se r.ok:
            resposta[bloco.nome] = r.valor
        senao se bloco.tem_copia_local e idade(bloco.copia) <= bloco.idade_maxima:
            resposta[bloco.nome] = bloco.copia
            resposta.degradado.adicionar({bloco.nome, "copia", idade(bloco.copia)})
            medir("resposta_degradada", bloco = bloco.nome, tipo = "copia", motivo = r.motivo)
        senao:
            resposta.omitidos.adicionar(bloco.nome)
            medir("resposta_degradada", bloco = bloco.nome, tipo = "omitido", motivo = r.motivo)

    se resposta.degradado ou resposta.omitidos nao vazio:
        resposta.estado = SEM_ENRIQUECIMENTO
        resposta.cabecalho["x-estado"] = "degradado"
    retornar resposta

funcao transferir(requisicao):                  # ação sensível: falha fechado
    v = verificar_risco(requisicao, prazo = 200ms)
    se v.indisponivel:
        se requisicao.valor <= LIMITE_BAIXO_RISCO e politica.permite_adiar:
            enfileirar_duravel(requisicao, chave_idempotencia)  # processa depois, com verificação
            retornar aceito_pendente()
        retornar recusar(MOTIVO_VERIFICACAO_INDISPONIVEL)
    ...

# manutenção: o modo degradado é exercitado por rotina
a cada hora, em fração de 1% das requisições (ou por injeção de falha):
    forcar_falha(bloco_aleatorio) e verificar contrato da resposta degradada
```

Observações: o saldo não tem fallback (valor errado é pior que erro); cada bloco opcional tem pool e prazo próprios; a idade máxima da cópia é declarada; a resposta diz explicitamente o que está degradado; a transferência falha fechada ou adia com garantia; e a rotina mantém o caminho degradado provado.

## Referências

**Livros**

- Nygard, M. T., *Release It! Design and Deploy Production-Ready Software*, 2ª ed., parte "Stability Patterns" (Timeouts, Circuit Breaker, Bulkheads, Steady State, Fail Fast, Let It Crash, Handshaking, Decoupling Middleware, Shed Load, Back Pressure, Governor) — https://pragprog.com/titles/mnee2/release-it-second-edition/ — embasa: o conjunto de padrões que sustenta a degradação (isolamento, prazo, falhar rápido, recusa). Apenas o sumário foi aberto (não aberto: citado por conhecimento consolidado, cap. 5, para a doutrina de que falha parcial deve ser contida e a função essencial preservada); a regra sobre dependências opcionais foi confirmada nas demais fontes abertas.
- Beyer, B. et al. (org.), *Site Reliability Engineering*, cap. 22 "Addressing Cascading Failures", seção "Load Shedding and Graceful Degradation" — https://sre.google/sre-book/addressing-cascading-failures/ — embasa: degradação como redução do trabalho por requisição, perguntas de projeto (gatilho, automático ou manual, camada), caminho raramente usado que falha, monitorar e poder desligar a degradação, testar com subconjunto perto da saturação.

**Artigos/papers**

- Fox, A.; Brewer, E. A., "Harvest, Yield, and Scalable Tolerant Systems", HotOS 1999 — https://users.ece.cmu.edu/%7Eadrian/731-sp04/readings/FB-cap.pdf — embasa: definição de colheita e rendimento, troca de colheita por rendimento, decomposição da aplicação em subsistemas que falham de forma independente, mecanismos simples e ortogonais.

**Blogs**

- Gabrielson, J., "Avoiding fallback in distributed systems", Amazon Builders' Library — https://builder.aws.com/content/3EuS9Sakq7L3VLQIF3qzfMfke1Y/avoiding-fallback-in-distributed-systems — embasa: fallback como modo operacional raro e difícil de testar, caso da cache com fallback ao banco, alternativas (fortalecer o primário, empurrar dados, retentativas pelo chamador, converter fallback em failover, monitorar retentativas).
- Brooker, M., "Harvest, Yield, and Scalable Tolerant Systems" (crítica) — https://brooker.co.za/blog/2014/10/12/harvest-yield/ — embasa: nota de posição minoritária sobre as três ideias misturadas em "colheita" e a relação com CAP.

**Sites/guias de referência**

- AWS Well-Architected Framework, Reliability Pillar, REL05-BP01 "Implement graceful degradation to transform applicable hard dependencies into soft dependencies" — https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_mitigate_interaction_failure_graceful_degradation.html — embasa: conversão de dependências duras em suaves, decisão de negócio sobre o que abandonar, resultados parciais, defaults embarcados, anti-padrões (não identificar o núcleo, invalidar estado local ao falhar a atualização), caminhos de falha mais simples que o primário.
- Microsoft Azure Well-Architected Framework, Reliability, "Architecture strategies for self-healing and self-preservation" (seção "Implement a graceful degradation mode") — https://learn.microsoft.com/en-us/azure/well-architected/reliability/self-preservation — embasa: modo degradado como fluxo distinto com detecção e acionamento automáticos, notificação ao usuário do que mudou, caminhos alternativos para funções essenciais (modo somente leitura com cache).
