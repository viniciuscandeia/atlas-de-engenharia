---
assunto: resiliencia-e-tolerancia-a-falhas
topico: modos-de-falha-em-sistemas-distribuidos
resumo: Catálogo dos modos de falha que o projeto deve antecipar (parada, falha parcial, lentidão, falha cinzenta, partições, falhas correlacionadas, esgotamento de recursos, configuração, dados envenenados) e método para catalogá-los por ponto de integração.
quando_ler: ao projetar ou revisar qualquer chamada entre processos, ao dimensionar redundância, ao definir verificações de saúde, ou ao montar a lista de falhas a tratar antes de escolher padrões de resiliência.
relacionados: [resiliencia-e-tolerancia-a-falhas/01-fundamentos-de-resiliencia-e-confiabilidade, resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos, resiliencia-e-tolerancia-a-falhas/07-circuit-breaker, resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos, resiliencia-e-tolerancia-a-falhas/15-redundancia-e-dominios-de-falha, resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover, resiliencia-e-tolerancia-a-falhas/20-chaos-engineering, resiliencia-e-tolerancia-a-falhas/21-analise-de-modos-de-falha-e-composicao-de-padroes]
---
# Modos de falha em sistemas distribuídos

## Conceitos

**Falha parcial.** Em um sistema distribuído, partes podem falhar enquanto o resto continua. Quem chama um serviço remoto não sabe, a partir do que observa, se a requisição foi perdida, se o destino caiu, se o destino executou e a resposta se perdeu, ou se tudo está apenas lento. Esse é o dado de projeto central: toda chamada remota tem desfecho **desconhecido** possível, e o código precisa tratá-lo como um quarto resultado, além de sucesso, erro e rejeição.

**Modelo binário versus modelo real.** Muitos mecanismos de tolerância assumem componentes que ou funcionam ou param (falha por parada, *fail-stop*). O catálogo real é mais largo. Os modos abaixo são os que o projeto precisa antecipar, do mais fácil de tratar ao mais difícil:

| Modo | Como se manifesta | Por que é difícil |
|---|---|---|
| Parada total (*crash*) | Processo ou nó some; conexões recusadas ou resetadas | É o caso fácil: falha rápida, detectável, tratável por redundância |
| Falha parcial | Parte das funções, instâncias, partições de dados ou rotas falha | Verificação de saúde global diz "ok" enquanto parte dos usuários falha |
| Lentidão (*fail-slow*) | Resposta chega, mas muito acima do normal | Ocupa recursos de quem chama por muito tempo e não dispara detectores de parada |
| Falha cinzenta (*gray failure*) | Um observador vê saudável, outro vê quebrado | O detector de falhas é justamente quem não percebe |
| Falha intermitente | Erro ou lentidão que vai e volta | Reinício aparente "cura", causa permanece; difícil reproduzir |
| Partição de rede | Nós vivos que não se alcançam, total, parcial ou em um só sentido | Cada lado acredita que o outro caiu |
| Falha correlacionada | Várias réplicas "independentes" falham pela mesma causa | Invalida a conta de disponibilidade por redundância |
| Esgotamento de recursos | Conexões, threads, memória, descritores, disco, cotas acabam | Sintomas secundários parecem a causa; degrada em espiral |
| Falha induzida por configuração | Mudança de parâmetro, flag, certificado ou cota vigora em toda a frota | Propaga-se na velocidade da implantação, sem defeito de código |
| Dado envenenado | Entrada específica derruba ou trava quem a processa, repetidamente | Reinício e nova tentativa reproduzem a falha |

**Por que lentidão é pior que ausência.** Uma dependência fora do ar costuma devolver recusa de conexão ou erro imediato: a thread de quem chama é liberada na hora, o chamador pode tentar outra rota ou degradar. Uma dependência lenta mantém a thread, a conexão e a memória do chamador ocupadas até o prazo expirar. Com carga constante, o número de requisições em voo cresce proporcionalmente à latência (a conta é concorrência = taxa de chegada × tempo de permanência). Basta uma fração das requisições ficar presa por muito tempo para esgotar o pool inteiro e derrubar também as requisições que não dependiam do componente lento. Lentidão ainda produz mais carga: clientes com prazo estourado tentam de novo, enquanto o trabalho já inútil continua sendo executado. A lentidão é, portanto, o principal vetor de entrada das falhas em cascata (ver [Falhas em cascata](./03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md)).

**Falha cinzenta e observabilidade diferencial.** Falha cinzenta é a condição em que ao menos um cliente (aplicação, usuário, operador) observa o sistema como defeituoso, enquanto o observador interno do próprio sistema (verificação de saúde, batimento, monitor) o considera saudável. Em resumo: o componente "está de pé" para quem verifica e "está quebrado" para quem usa. As causas típicas são verificação grossa demais, que não exercita o caminho que o usuário usa (batimento por canal local enquanto a rede externa do nó está quebrada), perda aleatória e silenciosa de pacotes, degradação de desempenho severa, E/S instável, thrashing de memória, pressão de capacidade e exceções não fatais. O padrão temporal costuma ser: falha latente suprimida, depois modo degradado visível ao usuário e invisível ao detector, depois falha total, quando o detector finalmente percebe, tarde demais. Em falhas intermitentes essa transição repete-se.

**Efeitos contraintuitivos da falha cinzenta.**

- *Mais redundância pode reduzir disponibilidade.* Se cada requisição faz fan-out para muitos back-ends e espera quase todos, a probabilidade de a requisição tocar um componente intermediário degradado tende a 100% quando o fan-out cresce. Quanto mais componentes de rede ou nós, maior a chance de ao menos um estar cinzento, e todos os pedidos sofrem.
- *Recuperação que mata em vez de curar.* Um nó degradado que o gerenciador não percebe continua recebendo escrita, cai, reinicia, volta a receber escrita e cai de novo. Quando o detector enfim o retira, a capacidade total diminui e os nós restantes degradam pelo mesmo caminho.
- *Disputa de culpa.* A falha de armazenamento ou rede aparece como falha de computação; sem evidência, equipes atribuem a causa umas às outras.

**Falhas de hardware lentas.** Todo tipo de hardware (disco, SSD, CPU, memória, rede) pode degradar sem parar: vazão de disco cai por ordens de grandeza, SSD trava por segundos, memória e CPU rodam a fração da velocidade, placa de rede cai a quilobits por perda e retransmissão. Características observadas em campo: falhas de parada, parciais e transitórias convertem-se em lentidão (mascaramento frequente de erros custa desempenho); sintomas variam (lentidão permanente, intermitente, parcial ou paradas transitórias); a cadeia de causas pode ser longa (um ventilador falha, os outros aceleram, a vibração degrada o disco); cerca de 39% das causas são fatores externos (configuração, ambiente, temperatura, energia), então o diagnóstico precisa ser online; o impacto pode colapsar o cluster (uma placa de rede degradada faz tarefas reterem recursos em máquinas sadias); e a detecção leva de horas a meses por falta de visibilidade de ponta a ponta.

**Partições de rede.** Três formas:

1. *Completa*: o conjunto de nós se divide em dois grupos que não se comunicam.
2. *Parcial*: dois grupos não se alcançam entre si, mas ambos alcançam um terceiro. Os nós discordam se um servidor está no ar. Parte do sistema segue operação normal enquanto outra parte executa rotinas de tolerância a falhas, e essa mistura é pouco testada.
3. *Em um só sentido (*simplex*)*: o tráfego flui em uma direção apenas. Exemplo clássico: um nó que envia batimentos mas não recebe requisições continua "saudável" para o monitor.

Estudo de falhas por partição de rede em sistemas distribuídos amplamente usados: 80% tiveram impacto catastrófico (perda de dados foi o mais comum, 27%); 21% deixaram estado errado persistente mesmo após a partição curar; 88% foram acionáveis isolando um único nó; 69% exigiram partição completa, 29% parcial, 2% simplex; 64% não exigiram acesso de cliente aos dois lados; 62% foram determinísticas; a maioria reproduziu-se com três nós. Conclusões para projeto: partição parcial é um caso de primeira classe; limitar cliente a um lado da partição não elimina a falha; a redundância não protege quando o isolamento de um só nó basta.

A rede também "particiona" por software: pausa de coleta de lixo, estalo de E/S, contenção de CPU, reinício de driver ou firmware que descarta pacotes só em um sentido produzem o mesmo efeito que um cabo cortado, porque o par declara o outro morto. Dois efeitos recorrentes: *split-brain* (dois nós ativos, ambos aceitando escrita, em arranjos de dois nós, quórum mal configurado ou failover disparado por batimento perdido) e recuperação que agrava (ressincronização simultânea de todas as réplicas, mecanismos que desligam o par que acreditam estar morto e acabam desligando ambos).

**Falhas correlacionadas e de modo comum.** A redundância só eleva a disponibilidade quando as falhas são independentes. Uma falha correlacionada é aquela em que vários componentes independentes caem pela mesma causa. Fontes:

- infraestrutura física compartilhada (energia, rede, refrigeração de um datacenter; lote de hardware com defeito latente; envelhecimento simultâneo);
- dependências comuns (resolução de nomes, autenticação, relógio, controle de configuração);
- ações de operador ou automação aplicadas à frota inteira de uma vez;
- software e limites idênticos (mesmo código, mesmos limites, mesmo defeito; um balanceador que distribui carga uniforme entrega o mesmo gatilho a todos);
- comportamento sincronizado de clientes (retentativa e failover simultâneos, expiração simultânea de credenciais e de cache, rotinas de manutenção na mesma hora).

Consequência de cálculo: a disponibilidade de N réplicas é ≈ 1 − (1 − a)^N apenas sob independência. Qualquer causa comum entra em série com o conjunto, e seu limite domina o resultado. Réplicas na mesma zona, versão, configuração, dependência, ou sob a mesma automação de implantação, compartilham causas comuns.

**Esgotamento de recursos.** Recursos finitos que se esgotam primeiro, em geral na ordem em que a carga ou a lentidão os pressiona:

- *Threads e processos de trabalho*: starvation produz erros diretos e falha de verificação de saúde; criação sob demanda consome memória; no extremo acaba o espaço de identificadores de processo.
- *Conexões* (de saída para um banco ou serviço, de entrada): pool pequeno vira fila; pool grande transfere o esgotamento ao destino.
- *Memória*: despejo ou queda do processo; coleta de lixo em espiral (mais coleta consome CPU, que alonga requisições, que retêm mais memória); caches menores reduzem a taxa de acerto e jogam tráfego no back-end.
- *CPU*: requisições demoram, mais ficam em voo, consumindo memória, threads e descritores; filas crescem; respostas chegam após o prazo do cliente e o trabalho é desperdiçado.
- *Descritores de arquivo e portas efêmeras*: impede novas conexões, pode derrubar a verificação de saúde.
- *Disco* (espaço, inodes, E/S): log ou fila sem rotação enche o volume; escrita falha em todas as réplicas na mesma hora (correlação).
- *Cotas e limites externos* (taxa de API de terceiros, licenças, certificados).

Os sintomas se alimentam mutuamente, de modo que o efeito secundário aparenta ser a causa. Por isso diagnosticar exige olhar o recurso, não só o sintoma.

**Falhas induzidas por configuração e dados envenenados.** Mudança de configuração é uma implantação: se vigora em toda a frota ao mesmo tempo, é falha correlacionada instantânea. Configuração inválida, flags incompatíveis, certificado ou credencial expirados, limites mal ajustados e regras de roteamento propagadas a todos os nós estão entre as maiores causas de incidentes. Dado envenenado é uma entrada (mensagem, registro, requisição, arquivo) que provoca falha determinística em quem a processa; como reiniciar e repetir reproduz a falha, ele derruba cada réplica que o recebe (tratamento de mensagens envenenadas em filas: ver [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/)). Entradas legítimas porém anômalas (consulta sem limite de resultado, usuário com volume atípico, payload gigante) pertencem à mesma família.

**Pontos de integração.** Toda chamada fora do processo (rede, banco, fila, serviço de terceiros, sistema legado) é um ponto de integração e a principal origem de instabilidade: pode travar, ficar lenta, devolver dado inválido ou mudar de contrato. Um sistema não é mais confiável que suas dependências críticas em série (inversão de SLA): não se pode prometer disponibilidade maior que a das dependências sem isolamento ou degradação. Cada ponto de integração deve ter seu próprio catálogo de modos de falha (ver Regras e Exemplo).

## Regras

1. **DEVE** tratar toda chamada remota como tendo desfecho desconhecido possível (perdida, executada com resposta perdida, lenta). Porque: o chamador não distingue morte de lentidão e a operação pode ter sido executada.
2. **DEVE** definir prazo (timeout) explícito e finito em toda chamada fora do processo, em toda aquisição de conexão de pool e em todo bloqueio de recurso compartilhado. Porque: sem prazo, uma dependência lenta prende threads indefinidamente (ver [Timeouts e propagação de prazos](./04-timeouts-e-propagacao-de-prazos.md)).
3. **DEVE** preferir falha rápida a resposta lenta: rejeitar de imediato quando se sabe que o destino está indisponível ou saturado. Porque: erro libera recursos e permite desvio; lentidão consome recursos nos dois lados.
4. **DEVE** definir prazos próximos da latência normal (algumas vezes o percentil alto), não ordens de grandeza acima. Porque: prazo de 100 segundos com latência normal de 100 ms deixa 5% de requisições presas esgotarem o pool.
5. **DEVE** limitar a concorrência por dependência e por cliente (pools e filas limitados, isolamento por dependência). Porque: sem limite, uma dependência lenta consome todos os recursos compartilhados (ver [Bulkhead](./08-bulkhead-e-isolamento-de-recursos.md)).
6. **DEVE** exigir que toda fila, buffer, cache, pool, log e resultado de consulta tenha limite superior. Porque: estruturas ilimitadas transformam lentidão em esgotamento de memória ou disco.
7. **DEVE** verificar saúde em profundidade: além do "processo vivo", exercitar o caminho que o usuário usa e medir sinais múltiplos (latência, taxa de erro, saturação de recursos, resultado de operação sintética). Porque: um sinal único de batimento é o caso típico de falha cinzenta não detectada.
8. **DEVE** incluir, na decisão de remover um nó do serviço, a visão dos clientes (taxa de erro e latência observadas por quem o chama), não só a do próprio nó. Porque: o detector interno e o cliente divergem justamente nas falhas cinzentas.
9. **DEVE** tratar partição parcial e em um só sentido como casos de projeto e de teste, não apenas partição completa. Porque: 29% das falhas por partição estudadas vieram de partição parcial, normalmente por falha de projeto.
10. **DEVE** prever o comportamento após a cura da partição (reconciliação, descarte de escritas, rejeição de operações duplicadas). Porque: 21% das falhas deixam estado errado persistente depois que a rede volta.
11. **DEVE** impedir dois ativos simultâneos: quórum com maioria verdadeira, número ímpar de votantes ou desempatador, e barreira (*fencing*) em recurso compartilhado. Porque: split-brain é o desfecho mais destrutivo de partições e batimentos perdidos.
12. **DEVE** tratar mudança de configuração e de limites como implantação: faseada, com validação prévia, reversão rápida e limite de velocidade. Porque: configuração global é falha correlacionada instantânea.
13. **DEVE** versionar e validar configuração, certificados e credenciais com alertas de expiração bem antes do vencimento, com datas de expiração espalhadas. Porque: expiração simultânea derruba todas as réplicas ao mesmo tempo.
14. **DEVERIA** estimar disponibilidade de redundância somente depois de listar causas comuns (zona, versão, configuração, dependência compartilhada, automação, operador) e tratar cada uma como componente em série. Porque: a suposição de independência superestima a disponibilidade.
15. **DEVERIA** reduzir a uniformidade onde isso é barato: aleatorização (jitter) em tarefas periódicas, tempos de expiração, TTLs e limites; atribuir subconjuntos diferentes de capacidade a clientes diferentes (*shuffle sharding*); implantar em ondas por domínio de falha. Porque: comportamento idêntico em toda a frota torna uma falha local em falha global (ver [Redundância e domínios de falha](./15-redundancia-e-dominios-de-falha.md) e [Arquitetura celular](./09-arquitetura-celular-e-reducao-do-raio-de-impacto.md)).
16. **DEVERIA** medir latência por dependência, por rota e em percentis altos, mais o tamanho das filas e a ocupação dos pools, e alertar sobre saturação antes da falha. Porque: lentidão e esgotamento aparecem primeiro em cauda e saturação, não em média.
17. **DEVERIA** registrar e expor a proporção de requisições em voo por dependência e a idade da requisição mais antiga. Porque: é o indicador mais direto de dependência lenta consumindo recursos.
18. **DEVERIA** testar com injeção de falhas cada modo do catálogo, incluindo lentidão, perda em um só sentido e partição parcial (ver [Chaos engineering](./20-chaos-engineering.md)). Porque: tratamento de erro pouco exercitado e falhas de partição de fácil manifestação (três ou menos eventos, um só nó isolado) escapam de testes que só simulam parada total.
19. **DEVERIA** testar com volumes e distribuições de dados realistas, incluindo entradas patológicas. Porque: consulta que devolve poucas linhas em teste devolve milhões em produção.
20. **EVITAR** que o reinício automático seja a única resposta a verificações de saúde falhas, sem limitar a taxa de reinício e sem retirar o nó do tráfego. Porque: reinício não cura causa externa ou de capacidade e pode criar ciclo de queda e retorno.
21. **EVITAR** detector de falhas e componente reator dependentes do mesmo canal que o tráfego que protegem sem sinal independente. Porque: sob a mesma degradação ambos ficam cegos juntos.
22. **EVITAR** retentativa sincronizada e failover simultâneo de muitos clientes. Porque: comportamento coordenado de clientes é fonte de carga correlacionada (ver [Retentativas com backoff e jitter](./05-retentativas-backoff-e-jitter.md)).
23. **EVITAR** campanhas, rotinas em lote e operações administrativas que gerem pico de carga sobre o sistema produtivo sem aviso e sem teto. Porque: a própria organização pode causar a sobrecarga (ataque de autonegação).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Dependência pode ficar lenta e a chamada é síncrona | Prazo curto, pool isolado e limite de concorrência, falha rápida quando saturado | Se for assíncrona, use fila limitada e tempo de vida da mensagem |
| Verificação de saúde existente só mede "processo vivo" | Adicionar verificação profunda que exercita o caminho real e métricas vistas pelos clientes | Se não for possível, usar sonda sintética de ponta a ponta |
| Réplicas compartilham zona, versão, configuração ou dependência | Contar a causa comum como componente em série no cálculo e separar domínios de falha | Se não for possível separar, não prometer a disponibilidade da redundância |
| Cluster com estado e possibilidade de partição | Quórum com maioria, fencing, regra de reconciliação, teste com partição parcial e simplex | Se o estado é descartável, preferir nós sem estado e recriação |
| Chamada tem efeito colateral e resposta pode se perder | Tornar a operação idempotente antes de permitir retentativa (ver [Idempotência](./06-idempotencia-conceito.md)) | Se não for possível, expor o desfecho desconhecido ao chamador |
| Um nó está degradado mas ainda responde | Retirar do tráfego por critério de cliente (erro, latência) e isolá-lo, sem reiniciar às cegas | Se a taxa de retirada for alta, limitar para não reduzir capacidade abaixo do mínimo |
| Fan-out amplo (muitas dependências por requisição) | Prazos por ramo, resposta parcial aceitável, requisições redundantes (*hedging*) com limite | Se resposta completa for obrigatória, reduzir o fan-out ou fragmentar |
| Mudança de configuração ou de limites | Implantação faseada, validação, reversão, limite de velocidade | Se emergencial, reduzir o escopo ao menor domínio possível |
| Entrada pode derrubar o consumidor repetidamente | Limite de tentativas, quarentena do item, alerta | Descartar com registro, se a perda for aceitável (ver [mensageria](../mensageria-e-processamento-assincrono/)) |
| Dependência externa sem controle sobre seu SLA | Isolamento, fallback e degradação (ver [Degradação graciosa](./13-degradacao-graciosa-e-fallbacks.md)) | Se for crítica e sem alternativa, declarar o limite de disponibilidade no contrato |

> Nota (posição minoritária): uma corrente defende mascarar a falha cinzenta com protocolos tolerantes a falhas arbitrárias em vez de detectá-la. A posição dominante, adotada aqui, é que a falha cinzenta não é arbitrária na maioria dos casos, que esses protocolos têm custo e complexidade altos, sobretudo contra lentidão, e que mascarar sem detectar deixa componentes degradados sem substituição até excederem o tolerável. Outra divergência: parte dos autores trata lentidão como subtipo de falha cinzenta; outra a distingue por critério (lentidão é sintoma, falha cinzenta é diferença de observação). Aqui as duas são listadas separadas por serem tratadas por mecanismos distintos (prazo e isolamento versus verificação profunda).

## Checklist

**Ao planejar**

- [ ] Cada ponto de integração está listado, com protocolo, dono, SLA conhecido, criticidade e comportamento desejado quando ele falhar (ver Exemplo).
- [ ] Para cada ponto, os modos de falha foram percorridos: parada, lentidão, intermitência, resposta inválida, resposta correta porém atrasada, desfecho desconhecido, partição, esgotamento do próprio recurso, mudança de contrato.
- [ ] O cálculo de disponibilidade lista as causas comuns (zona, versão, configuração, dependências compartilhadas, automação, operador, certificados, relógio).
- [ ] Todo recurso finito (threads, conexões, memória, descritores, disco, cotas) tem limite declarado, dono e alerta de saturação.
- [ ] A verificação de saúde de cada componente exercita o caminho do usuário e há sinal de saúde visto pelos clientes.
- [ ] O comportamento sob partição (completa, parcial, simplex) e após a cura está definido para todo componente com estado.
- [ ] Há política de implantação faseada para código e para configuração, incluindo limites e certificados.
- [ ] Existe plano de teste por injeção de falhas cobrindo lentidão e partição parcial.

**Ao revisar**

- [ ] Nenhuma chamada remota, aquisição de conexão ou bloqueio está sem prazo.
- [ ] Nenhuma fila, cache, pool, buffer, log ou consulta está sem limite superior.
- [ ] Pools são separados por dependência; a lentidão de uma não esgota os recursos das demais.
- [ ] O tratamento do desfecho desconhecido está definido (idempotência, consulta de estado ou erro explícito).
- [ ] Reinício automático tem limite de taxa e o nó é retirado do tráfego antes de reiniciar.
- [ ] Tarefas periódicas, expirações e TTLs têm jitter; credenciais e certificados não expiram todos juntos.
- [ ] Cada tratamento de erro foi exercitado por teste; não há blocos que ignorem exceções, nem "TODO" em caminhos de erro.
- [ ] Os alertas cobrem latência em percentis altos, saturação e requisições em voo, não apenas disponibilidade binária.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Chamada remota sem timeout, ou com timeout em minutos | Prazo próximo da latência normal; propagar prazo restante (ver [tópico 04](./04-timeouts-e-propagacao-de-prazos.md)) |
| Verificação de saúde retorna "ok" fixo ou só confirma que o processo responde | Verificação profunda mais sinais de cliente; sondas sintéticas |
| Todos os nós compartilham o mesmo pool de threads ou conexões para todas as dependências | Pool por dependência (bulkhead) |
| Fila, cache ou resultado de consulta sem teto | Teto, descarte da carga excedente, paginação obrigatória |
| Mais réplicas, mas a mesma zona, versão, configuração e dependência | Distribuir por domínios de falha, escalonar implantação, contar causas comuns |
| Cluster de dois nós com failover automático por batimento | Terceiro votante ou desempatador, fencing |
| Nó reinicia em ciclo e retorna ao tráfego a cada volta | Limite de taxa de reinício, quarentena, retirada baseada em erro de cliente |
| Falha de rede "impossível" porque os testes só cortam o nó inteiro | Testar partição parcial e simplex, perda de pacotes e atraso |
| Configuração aplicada a toda a frota ao mesmo tempo | Fases por domínio, validação, reversão |
| Credenciais ou certificados que expiram todos na mesma data | Datas escalonadas, alerta antecipado, rotação automática |
| Incidente em que cada equipe culpa a outra e ninguém tem evidência | Observabilidade ponta a ponta, sondas entre componentes, correlação de sintomas |
| Resposta lenta aceita como "funcionando" porque não há erro | Orçamento de latência e alerta de latência alta tratado como falha |
| Consulta sem limite que "sempre foi rápida" | Limite de linhas, paginação, teste com volume de produção |
| Retentativa imediata de todos os clientes após falha | Backoff com jitter, orçamento de retentativas |

## Exemplo agnóstico

Catálogo de modos de falha de um ponto de integração (modelo reutilizável, preenchido para uma chamada síncrona de cobrança em um serviço de pagamentos de terceiros).

```
ponto_de_integracao: cobranca -> servico_pagamento_externo
natureza: chamada síncrona de rede, com efeito colateral (cobra o cliente)
criticidade: alta (sem ela o pedido não conclui)
sla_conhecido: 99.9% mensal, p99 = 800 ms
orcamento_nosso: prazo total 2 s; limite de 50 chamadas simultâneas; pool dedicado

modos_de_falha:
  - id: F1  modo: parada total
    sintoma: conexão recusada / reset
    deteccao: erro imediato
    resposta: falha rápida; fila de pedidos pendentes com limite; alerta
  - id: F2  modo: lentidão
    sintoma: p99 > 2 s, requisições em voo crescendo
    deteccao: latência por dependência, ocupação do pool
    resposta: prazo de 2 s; disjuntor abre após N estouros; pool isolado evita
              esgotar threads de outras rotas; mensagem clara ao usuário
  - id: F3  modo: desfecho desconhecido (timeout após enviar)
    sintoma: sem resposta, cobrança pode ter ocorrido
    deteccao: prazo estourado
    resposta: chave de idempotência por pedido; consultar estado antes de repetir;
              nunca cobrar duas vezes
  - id: F4  modo: falha cinzenta
    sintoma: serviço responde ao teste de saúde, mas só 30% das cobranças concluem
    deteccao: taxa de sucesso por cliente (nós) e não só teste de saúde do provedor;
              transação sintética de ponta a ponta a cada minuto
    resposta: tratar taxa de sucesso < limiar como falha; acionar desvio de provedor
  - id: F5  modo: intermitência
    sintoma: erro 1 a cada 20 chamadas sem padrão
    resposta: retentativa limitada com backoff e jitter, só se idempotente
  - id: F6  modo: resposta inválida / mudança de contrato
    deteccao: validação de esquema na fronteira
    resposta: rejeitar, registrar, não propagar dado inválido
  - id: F7  modo: partição de rede (inclusive parcial: só um subconjunto de
            nossas instâncias alcança o provedor)
    resposta: tolerar instâncias sem alcance; retirar do tráfego as que não
              alcançam; não decidir por estado local
  - id: F8  modo: esgotamento do nosso recurso (pool, descritores, portas)
    deteccao: saturação do pool, filas
    resposta: limite e rejeição; alerta antes de 80%
  - id: F9  modo: configuração/credencial (chave expirada, endpoint errado)
    resposta: alerta de expiração, validação na implantação, reversão
  - id: F10 modo: causa comum (mesmo provedor para todos os métodos de pagamento)
    resposta: segundo provedor em domínio de falha independente, ou declarar
              o limite de disponibilidade no contrato
```

## Referências

**Livros**

- Michael T. Nygard, *Release It! Design and Deploy Production-Ready Software*, 2ª ed., parte "Stability" (antipadrões de estabilidade: pontos de integração, threads bloqueadas, respostas lentas, conjuntos de resultados sem limite, inversão de SLA, usuários, autonegação) — (não aberto: citado por conhecimento consolidado, capítulo "Stability Antipatterns"; confirmado pelo resumo secundário aberto em https://sookocheff.com/post/architecture/stability-antipatterns/) — embasa: pontos de integração como principal origem de instabilidade, lentidão pior que erro, threads bloqueadas, inversão de SLA.
- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 8 "The Trouble with Distributed Systems" — (não aberto: citado por conhecimento consolidado, capítulo 8; a página da editora devolveu 403; confirmado por https://aphyr.com/posts/288-the-network-is-reliable e pelo artigo sobre partições listado abaixo) — embasa: falha parcial, desfecho desconhecido de chamadas remotas, pausas de processo, atraso não limitado.
- Roberto Vitillo, *Understanding Distributed Systems* — (não aberto: citado por conhecimento consolidado, capítulos sobre dependências e resiliência) — embasa: apenas leitura complementar; nenhuma regra depende exclusivamente dele.

**Artigos/papers**

- Huang et al., "Gray Failure: The Achilles' Heel of Cloud-Scale Systems", HotOS 2017 — https://www.microsoft.com/en-us/research/wp-content/uploads/2017/06/paper-1.pdf — embasa: definição de falha cinzenta, observabilidade diferencial, evolução temporal, redundância que reduz disponibilidade com fan-out, recuperação que mata, monitoramento multidimensional.
- Gunawi et al., "Fail-Slow at Scale: Evidence of Hardware Performance Faults in Large Production Systems", FAST 2018 — https://www.usenix.org/system/files/conference/fast18/fast18-gunawi.pdf — embasa: lentidão de hardware, conversão entre modos de falha, causas externas (39%), cadeias de causa, detecção demorada.
- Alquraan et al., "An Analysis of Network-Partitioning Failures in Cloud Systems", OSDI 2018 — https://www.usenix.org/system/files/osdi18-alquraan.pdf — embasa: tipos de partição (completa, parcial, simplex), percentuais, impacto catastrófico, estado errado persistente, testabilidade.
- Kingsbury, Bailis, "The Network is Reliable" (versão em blog) — https://aphyr.com/posts/288-the-network-is-reliable — embasa: evidência de partições em produção, partições de nível de aplicação (pausas, contenção), split-brain, recuperação que agrava. (A versão da ACM Queue, https://queue.acm.org/detail.cfm?id=2655736, devolveu 403 e não foi aberta.)

**Blogs**

- Amazon Builders' Library, "Minimizing correlated failures in distributed systems" — https://builder.aws.com/content/3Ev2H7t3l2eZa9xBXiZcAjz12JK/minimizing-correlated-failures-in-distributed-systems — embasa: fontes de falha correlacionada, zonas, células, shuffle sharding, jitter, implantação faseada, comportamento sincronizado de clientes.
- Kevin Sookocheff, "Stability Antipatterns" (resumo do livro de Nygard) — https://sookocheff.com/post/architecture/stability-antipatterns/ — embasa: pontos de integração, threads bloqueadas, respostas lentas, conjuntos de resultados sem limite, inversão de SLA, autonegação, reações em cadeia.

**Sites/guias de referência**

- Google SRE, "Addressing Cascading Failures" — https://sre.google/sre-book/addressing-cascading-failures/ — embasa: tipos de esgotamento de recursos (CPU, memória, threads, descritores), espiral de coleta de lixo, dependência lenta esgotando pool, prazos próximos da latência normal.
