---
assunto: "resiliencia-e-tolerancia-a-falhas"
topico: "recuperacao-rapida-e-software-crash-only"
resumo: "Projetar para recuperar depressa em vez de nunca falhar: parar e partir pelo mesmo caminho (crash-only), reinício em granularidade fina, partida a frio, reentrada gradual de tráfego e limites da automação de reinício."
quando_ler: "ao definir como um serviço é reiniciado, ao projetar partida, aquecimento e reentrada de tráfego, ao configurar supervisão e reinício automático, ou ao decidir que estado precisa sobreviver a uma queda"
relacionados: [resiliencia-e-tolerancia-a-falhas/01-fundamentos-de-resiliencia-e-confiabilidade, resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos, resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter, resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito, resiliencia-e-tolerancia-a-falhas/07-circuit-breaker, resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos, resiliencia-e-tolerancia-a-falhas/09-arquitetura-celular-e-reducao-do-raio-de-impacto, resiliencia-e-tolerancia-a-falhas/12-load-shedding, resiliencia-e-tolerancia-a-falhas/13-degradacao-graciosa-e-fallbacks, resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover, resiliencia-e-tolerancia-a-falhas/19-recuperacao-de-desastre-rto-e-rpo, resiliencia-e-tolerancia-a-falhas/20-chaos-engineering]
---
# Recuperação rápida, reinício e software crash-only

## Conceitos

**Recuperar em vez de prevenir.** Nenhum software de escala real é garantidamente livre de falhas: defeitos transitórios (condições de corrida, vazamentos, estados corrompidos, esgotamento de recursos) dominam o tempo de indisponibilidade em sistemas grandes. A disponibilidade de um componente é aproximada por `MTTF / (MTTF + MTTR)`. Reduzir o tempo médio de reparo (MTTR) tem o mesmo efeito que aumentar o tempo médio até falhar (MTTF), é mais barato de medir e de ensaiar e funciona contra falhas que ninguém previu. Esse é o princípio da computação orientada à recuperação: tratar falhas como evento normal e otimizar a velocidade de volta ao serviço.

**Software crash-only.** Um componente é crash-only quando só existe um jeito de pará-lo (derrubá-lo abruptamente, por um mecanismo externo que não executa código do componente) e um jeito de iniciá-lo (executar a recuperação). Em equação: `parar = falhar` e `partir = recuperar`. Consequências:

- A correção não depende de "desligamento limpo": todo o código tem de ser seguro contra interrupção em qualquer instante. Drenar antes de uma parada planejada continua valendo para não gerar erro visível ao cliente, mas nenhum dado pode depender disso.
- O código de recuperação roda em toda partida, portanto é exercitado constantemente, e não só em situações raras e mal testadas.
- O espaço de estados de falha encolhe: toda falha detectada é convertida em queda do componente, e o sistema só precisa saber se recuperar de um tipo de falha.
- Parar limpo pode ser mais lento que cair e recuperar; o desempenho de regime que se ganha adiando escritas ou mantendo estado só em memória é pago com fragilidade na queda.

**Propriedades necessárias** (intra-componente):

- Todo estado não volátil importante vive em repositórios de estado dedicados, e esses repositórios também são crash-only (senão o problema só mudou de lugar). O componente de aplicação torna-se cliente sem estado, e sua recuperação é rápida.
- A abstração do repositório deve ser compatível com o requisito: nem poderosa demais (garantias transacionais completas para guardar sessão de curta duração), nem fraca demais (obrigar o cliente a reimplementar gestão de estado).
- Categorias de estado têm requisitos distintos: transacional persistente, persistente de um escritor só (perfil), descartável, de sessão, derivável (soft state) e volátil.

**Propriedades necessárias** (inter-componente):

- Fronteiras fortes e impermeáveis entre componentes (processo, máquina virtual, contêiner), impostas externamente.
- Toda interação tem tempo limite ([timeouts](./04-timeouts-e-propagacao-de-prazos.md)).
- Todo recurso é concedido por arrendamento (lease) com expiração, não de forma permanente; o dono que cai deixa de renovar e o recurso é recuperado sozinho.
- Requisições são autodescritivas: carregam prazo de validade e informação sobre idempotência ([idempotência](./06-idempotencia-conceito.md)).
- Um componente que está reiniciando responde "tente de novo após N ms" em vez de falhar de forma opaca; o chamador reenvia se a requisição for idempotente e o prazo permitir, senão propaga a falha até alguém que possa decidir.

**Microrreinício (reinício em granularidade fina).** Reiniciar apenas o menor componente suspeito (um módulo, um handler, um subconjunto de objetos de negócio) em vez do processo inteiro. Quando o estado está externalizado e a aplicação é modularizada, o custo cai ordens de grandeza: em avaliação experimental de uma aplicação de comércio eletrônico, microrreinícios reduziram em cerca de 98% as requisições falhas em relação a reiniciar o processo completo, e mantiveram a latência percebida abaixo do limiar de ~8 s em que usuários desistem. Política recursiva: reiniciar o componente, se o sintoma persistir reiniciar o grupo de que ele depende, depois o processo, depois o nó.

**Reinício como rejuvenescimento.** Se reiniciar é barato, vale reiniciar preventivamente componentes que sofrem envelhecimento (vazamento de memória, fragmentação, descritores) antes de falharem. Também vale reiniciar componentes apenas suspeitos, porque o custo de reiniciar um componente saudável é menor que o risco de deixar um doente rodando. Isso encurta o tempo de detecção e diagnóstico, que muitas vezes supera o do reparo.

**Deixar falhar com supervisão (let it crash).** Variante de projeto em que processos pequenos e isolados não tentam tratar defeitos inesperados no local; falham, e um supervisor aplica uma estratégia de reinício (reiniciar só o filho, reiniciar o grupo, escalar ao pai) com limite de frequência. O supervisor é o único lugar com lógica de recuperação. O modelo de atores em si e a hierarquia de supervisão como modelo de concorrência pertencem a [concorrência e estado](../concorrencia-e-estado/); o princípio de tratamento de erro "fail fast" pertence a [erros e validação](../erros-e-validacao/).

**Partida a frio.** Uma instância recém-iniciada é mais lenta que uma em regime: conexões a dependências são abertas sob demanda na primeira requisição, runtimes com compilação adaptativa ainda não otimizaram o código quente, caches estão vazios e pools estão no tamanho mínimo. Caches dividem-se em **cache de latência** (o serviço sustenta a carga esperada com ele vazio) e **cache de capacidade** (sem ele o serviço não sustenta a carga). Um cache de capacidade é uma dependência rígida disfarçada, e a partida a frio de muitas instâncias ao mesmo tempo (reinício em massa, volta de manutenção, novo cluster) pode ser uma falha por si só. O aquecimento de cache como técnica está em [escalabilidade e performance](../escalabilidade-e-performance/).

**Efeito manada na recuperação.** Quando uma dependência volta, todos os chamadores represados, clientes em retentativa e instâncias recém-reiniciadas enviam carga ao mesmo tempo, e a dependência cai de novo. Um sistema pode ter dois modos estáveis: rápido (sem fila acumulada) e degradado (com acúmulo); sair do segundo exige capacidade excedente além da carga normal para drenar o acúmulo, e o tempo de recuperação cresce com o tamanho e a duração do pico. Ver [falhas em cascata e metaestabilidade](./03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md).

**Laço de reinício (crash loop).** Instâncias que sobem, recebem uma rajada de tráfego, falham quase imediatamente e são reiniciadas pelo orquestrador. Cada ciclo reduz a capacidade disponível e aumenta a carga das sobreviventes. Se só ~10% das instâncias estão saudáveis, a carga precisa cair para algo próximo de um décimo do nível que causou a falha para o sistema estabilizar. Reinício automático é remédio para processos travados (bloqueio, espiral de coleta de lixo, requisições sem prazo prendendo threads) e agrava falhas de sobrecarga e de defeito determinístico.

**Escopo deste tópico.** Aqui: projetar a recuperação rápida, reinício, partida, reentrada de tráfego, validação de estado. Fora: desligamento gracioso e ciclo de vida do processo (ver [infraestrutura e runtime](../infraestrutura-e-runtime/)), recuperação de banco e durabilidade (ver [banco de dados](../banco-de-dados/INDICE.md)), detecção de falhas e failover (ver [detecção de falhas e failover](./16-deteccao-de-falhas-e-failover.md)).

## Regras

1. **DEVE** garantir correção (nenhum dado confirmado perdido ou corrompido) sob queda abrupta em qualquer instante. O [desligamento gracioso](../infraestrutura-e-runtime/11-desligamento-gracioso.md) continua obrigatório em paradas planejadas, como proteção da disponibilidade, e nunca pode ser requisito de correção. Porque: a queda real não avisa nem passa pelo caminho limpo; sem drenagem, por outro lado, cada implantação gera erro visível.
2. **DEVE** fazer da partida e da recuperação o mesmo caminho de código. Porque: o caminho que roda em toda partida é o único caminho de recuperação testado de verdade.
3. **DEVE** manter todo estado importante em repositórios de estado dedicados e deixar o processo de aplicação descartável. Porque: sem isso o reinício perde dados ou exige recuperação lenta e específica.
4. **DEVE** tornar operações reexecutáveis: idempotentes ou protegidas por chave de deduplicação e número de sequência. Porque: reinício e retentativa transparente só são seguros quando repetir não duplica efeito ([idempotência](./06-idempotencia-conceito.md)).
5. **DEVE** impor tempo limite em toda interação e arrendamento com expiração em todo recurso reservado. Porque: o dono que cai não pode reter o recurso para sempre, e o chamador não pode esperar para sempre por quem caiu.
6. **DEVE** limitar os reinícios e escalar ao nível superior (grupo, nó, humano) quando o limite estoura, com atraso crescente entre tentativas. Contar reinícios consecutivos sem período estável, ou por janela bem maior que a soma dos atrasos. Porque: reinício ilimitado vira laço que esconde o defeito e consome capacidade; com janela curta, o próprio atraso crescente tira as quedas da contagem e o limite nunca estoura.
7. **DEVE** fazer a instância nova só receber tráfego depois de pronta (dependências conectadas uma vez, estado carregado e validado, caminhos críticos exercitados) e distinguir "processo vivo" de "serviço apto a atender". Porque: tráfego enviado a instância fria a derruba e reduz a capacidade em vez de aumentá-la.
8. **DEVE** reintroduzir tráfego de forma gradual (rampa em degraus com critério de avanço por saúde) em instância ou dependência recém-recuperada. Porque: carga total instantânea sobre capacidade e caches frios provoca a segunda queda.
9. **DEVE** distinguir verificação de vida (o binário responde) de verificação de aptidão (consegue atender esta classe de requisição agora), e não ligar o reinício automático à segunda sob sobrecarga. Porque: reiniciar instâncias que falham por sobrecarga remove ainda mais capacidade.
10. **DEVE** validar o estado recuperado antes de servir tráfego (versão, integridade, invariantes, continuidade de sequência) e falhar a partida se a validação reprovar. Porque: servir estado corrompido é pior que ficar indisponível, e reiniciar não cura corrupção persistente.
11. **DEVE** medir o tempo de partida até aptidão (não só até processo vivo) como métrica de primeira classe, com orçamento e alarme de regressão. Porque: o tempo de recuperação é o termo dominante da disponibilidade e degrada em silêncio a cada versão.
12. **DEVE** ensaiar reinícios reais e em massa (derrubar instâncias, reiniciar a frota inteira, simular volta de dependência) em ambiente representativo ([chaos engineering](./20-chaos-engineering.md)). Porque: partida a frio e efeito manada só aparecem com carga e escala reais.
13. **DEVERIA** dividir o serviço em unidades reiniciáveis pequenas e independentes (módulo, handler, grupo de trabalhadores) com estado externalizado, e reiniciar na menor granularidade que cura o sintoma. Porque: o custo do reinício cai de dezenas de segundos para frações de segundo e o raio de impacto encolhe.
14. **DEVERIA** responder "tente após N" durante a recuperação, em vez de aceitar e deixar pendurado ou falhar de forma opaca. Porque: o chamador pode adiar a retentativa e espalhá-la em vez de martelar.
15. **DEVERIA** aplicar atraso aleatório (jitter) na partida de frotas e no reconectar de clientes e consumidores. Porque: partidas e retentativas sincronizadas formam rajadas que sobrecarregam a dependência ([retentativas e jitter](./05-retentativas-backoff-e-jitter.md)).
16. **DEVERIA** carregar na partida só o necessário para atender a primeira requisição e adiar o resto para segundo plano ou para a primeira necessidade, sem criar latência ruim para o primeiro usuário. Porque: o tempo de partida cai e o aquecimento ocorre sem bloquear a aptidão.
17. **DEVERIA** classificar cada cache como de latência ou de capacidade e dimensionar a frota para sobreviver à carga com cache vazio quando for de capacidade, ou mover o cache para um serviço compartilhado que sobrevive ao reinício. Porque: cache de capacidade é dependência rígida e a partida em massa o esvazia.
18. **DEVERIA** priorizar trabalho novo sobre trabalho velho ao drenar acúmulo após a recuperação (descartar ou adiar o que já expirou, separar fila "ao vivo" de fila de recuperação). Porque: processar primeiro itens que o cliente já abandonou consome a capacidade que a recuperação precisa.
19. **DEVERIA** manter modos degradados ([degradação graciosa](./13-degradacao-graciosa-e-fallbacks.md)) disponíveis e exercitados para reduzir o trabalho por requisição durante a janela de aquecimento. Porque: caminhos raros não exercitados falham quando são necessários.
20. **DEVERIA** acionar rejuvenescimento preventivo para recursos que envelhecem, com escalonamento para nunca reiniciar a frota toda junta. Porque: reinício preventivo coordenado vira queda causada por nós mesmos.
21. **EVITAR** reiniciar como primeira ação de diagnóstico em produção sem antes capturar evidência (estado, perfil, logs, despejo) e sem confirmar que o reinício não desloca carga para as demais instâncias. Porque: a evidência some e o defeito volta sem causa conhecida.
22. **EVITAR** reinício automático para defeito determinístico (entrada venenosa, configuração ruim, migração incompatível): detectar a repetição e parar. Porque: reiniciar repete o mesmo erro e oculta o problema atrás de disponibilidade intermitente.
23. **EVITAR** fazer o reinício ser a única barreira: reinício cura estado de processo, não corrupção persistente, defeito de dados nem falha de dependência. Porque: o ciclo cura-e-quebra consome capacidade e mascara a causa.
24. **EVITAR** retentativa transparente de operações não idempotentes após reinício. Porque: reenviar duplica o efeito (cobrança, envio, escrita).
25. **EVITAR** guardar estado crítico só em memória do processo sob a promessa de "desligamento limpo". Porque: a queda não passa pelo desligamento limpo.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Defeito é inesperado e o componente é pequeno, isolado e com estado externalizado | Deixar falhar e reiniciar sob supervisor, com limite de frequência | Tratar o erro localmente se a falha é esperada, tipada e com recuperação local conhecida |
| Estado do processo é perdido ao reiniciar e é caro de reconstruir | Externalizar para repositório dedicado; avaliar estado derivável com reconstrução lazy | Aceitar a perda se o estado é descartável (soft state) e a reconstrução é barata |
| Sintoma pode ser curado reiniciando um módulo | Microrreinício do módulo, depois recursão (grupo, processo, nó) | Reiniciar o processo inteiro se a modularização não permite isolar |
| Tempo de partida até aptidão excede o orçamento | Medir fases, paralelizar inicializações, adiar o não essencial, reduzir carga de dados | Superdimensionar a frota para absorver a janela de aquecimento |
| Cache é de capacidade | Dimensionar para a carga com cache vazio, ou externalizar o cache, ou rampa lenta | Cache de latência: aceitar partida fria com rampa simples |
| Muitas instâncias reiniciam juntas (implantação, volta de manutenção) | Escalonar em lotes, jitter, rampa de tráfego por instância, critério de saúde entre lotes | Reinício único sem coordenação só se a frota é pequena e a carga é baixa |
| Dependência voltou após indisponibilidade | Reentrar por degraus, com jitter, limite de concorrência e circuit breaker em meio-aberto ([circuit breaker](./07-circuit-breaker.md)) | Reabrir tudo de uma vez só se a dependência tem folga comprovada |
| Instância falha na verificação de aptidão por sobrecarga | Manter no balanceamento fora de rotação sem reiniciar; reduzir carga ([load shedding](./12-load-shedding.md)) | Reiniciar só quando a verificação de vida falha (travada) |
| Laço de reinício detectado | Parar automação, reduzir tráfego a uma fração, corrigir causa, subir e rampar | Reverter mudança recente se coincide com o início |
| Acúmulo de fila após queda | Isolar fila de recuperação, priorizar trabalho novo, descartar o expirado, ampliar consumo dentro do que a dependência aguenta | Drenar em ordem de chegada só se tudo ainda é válido e há folga de capacidade |
| Estado recuperado pode estar corrompido | Validar na partida (versão, integridade, invariantes); reprovado, não servir e escalar | Servir direto só se o estado é soft state que se reconstrói sozinho |
| Operação precisa ser reenviada após reinício | Usar chave de idempotência ou número de sequência | Propagar a falha ao chamador se não dá para tornar idempotente |
| Recurso envelhece (vazamento, fragmentação) e não se corrige no curto prazo | Rejuvenescimento preventivo escalonado | Corrigir a causa se já é conhecida e o custo é aceitável |

> Nota (posição minoritária): parte da literatura de projeto de sistemas críticos considera que "deixar falhar" é inadequado quando a falha tem custo de segurança (equipamentos físicos, finanças) ou o estado em memória é caro e insubstituível; nesses casos prefere tratamento local, redundância ativa e desligamento controlado. A posição dominante em serviços de Internet com estado externalizado é a crash-only, e este tópico a adota; a minoritária se aplica a componentes com estado não externalizável.

> Nota (posição minoritária): alguns defendem desligar limpo por padrão e reservar a queda para falhas. A dominante é que o caminho limpo protege a disponibilidade em paradas planejadas (esvaziar conexões, devolver trabalho) e nunca é requisito de correção.

## Checklist

**Ao planejar**

- [ ] Todo estado importante está identificado, classificado (transacional, sessão, derivável, descartável) e vive em repositório próprio.
- [ ] Cada componente continua correto se for derrubado de fora em qualquer instante, com ou sem drenagem prévia, e tem um único caminho de partida (recuperação).
- [ ] Operações repetíveis têm chave de idempotência ou sequência; quais não são repetíveis está documentado.
- [ ] Toda chamada tem tempo limite e prazo propagado; todo recurso reservado tem arrendamento.
- [ ] Tempo de partida até aptidão tem orçamento e métrica; fases de partida estão listadas.
- [ ] Cada cache está classificado como de latência ou de capacidade, com a frota dimensionada para o caso frio.
- [ ] Unidades de reinício e sua hierarquia (módulo, grupo, processo, nó) estão definidas, com política recursiva e limite de frequência.
- [ ] Verificação de vida e verificação de aptidão são distintas, e o reinício automático só depende da primeira.
- [ ] A reentrada de tráfego tem rampa, critério de avanço e jitter definidos.
- [ ] Existe validação do estado recuperado e comportamento definido se ela reprovar.
- [ ] Sabe-se qual comportamento a dependência tem quando volta e qual carga de recuperação (acúmulo) ela suporta.
- [ ] Há plano de reinício em massa (implantação, volta de manutenção) com lotes.

**Ao revisar**

- [ ] Matar o processo em momento arbitrário durante teste de carga não perde nem corrompe dado.
- [ ] Reiniciar toda a frota em ambiente representativo não causa falha em cascata.
- [ ] Contador de reinícios por instância é observado e alarmado; não há reinício silencioso.
- [ ] Laço de reinício para sozinho ao atingir o limite e gera alerta.
- [ ] O orquestrador não reinicia instância por falha de aptidão sob sobrecarga.
- [ ] A instância nova não entra no balanceamento antes da aptidão e não recebe carga total de imediato.
- [ ] Defeito determinístico (entrada venenosa) é isolado, não reiniciado indefinidamente.
- [ ] Retentativa após reinício só ocorre para operações idempotentes dentro do prazo.
- [ ] Filas drenam por prioridade e descartam o expirado; idade da mensagem na primeira tentativa é medida.
- [ ] Rejuvenescimento preventivo é escalonado e nunca atinge toda a frota ao mesmo tempo.
- [ ] Modos degradados e interruptores de redução de trabalho funcionam e foram exercitados recentemente.
- [ ] Evidência (estado, perfil, despejo) é capturada antes de reinícios manuais.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Existe rotina de "desligamento limpo" cheia de lógica de persistência, que a queda não executa | Mover a persistência para o caminho normal de escrita; deixar o desligamento só esvaziar conexões |
| Partida e recuperação após queda usam caminhos de código diferentes | Unificar: partir sempre passa pela recuperação |
| Instância passa na verificação de vida e recebe carga total ainda fria | Verificação de aptidão e rampa de tráfego |
| Orquestrador reinicia instâncias que falham na verificação sob sobrecarga, e a capacidade desce ainda mais | Desacoplar reinício da verificação de aptidão; retirar de rotação sem reiniciar; reduzir carga |
| Contador de reinícios sobe e ninguém vê porque o serviço "está de pé" | Alarmar reinícios; tratar reinício recorrente como incidente |
| Laço de reinício por defeito determinístico | Limite de frequência, atraso crescente, parar e escalar; reverter a mudança |
| Reinício de toda a frota na mesma hora (implantação, rejuvenescimento) causa queda | Lotes, critério de saúde entre lotes, jitter |
| Primeira requisição após a partida demora muito (conexões, compilação, carga de dados sob demanda) | Pré-abrir conexões e exercitar caminhos críticos na partida, antes de declarar aptidão |
| Cache que "só melhora desempenho" derruba o serviço quando esvazia | Reclassificar como cache de capacidade; dimensionar ou externalizar |
| Todos os clientes reconectam e retentam ao mesmo tempo quando a dependência volta | Backoff com jitter, limite de concorrência, rampa |
| Fila acumulou e a drenagem em ordem de chegada atrasa tudo, inclusive o novo | Fila de recuperação separada, prioridade ao novo, descartar o expirado |
| Reinício "cura" o sintoma toda semana e ninguém investiga | Reinício vira ticket de causa raiz; rejuvenescimento só com causa conhecida e documentada |
| Retentativa transparente após reinício duplica cobranças ou mensagens | Chave de idempotência obrigatória; sem ela, propagar a falha |
| Estado volta corrompido e o serviço o serve | Validação na partida; reprovou, não serve |
| Supervisor reinicia o filho no mesmo estado ruim que o derrubou | Reiniciar a partir de estado conhecido e limpo; descartar o estado suspeito |
| Todo erro termina em queda, inclusive entradas inválidas esperadas | Tratar localmente o erro esperado e tipado; reservar a queda ao inesperado |
| Reinício é a única resposta a qualquer alarme | Árvore de decisão: rollback, redução de carga, degradação, reinício |

## Exemplo agnóstico

Supervisor com limite de frequência, aptidão separada de vida e reentrada gradual de tráfego (pseudocódigo):

```text
// Política de supervisão por unidade reiniciável
politica:
  max_reinicios = 5 consecutivos ; periodo_estavel = 10 min     // apto por esse tempo zera a contagem
  atraso_inicial = 1 s ; fator = 2 ; atraso_max = 60 s ; jitter = +-25%
  escalonamento = [reiniciar_unidade, reiniciar_grupo, reiniciar_processo, retirar_de_rotacao_e_alertar]

funcao supervisionar(unidade):
  consecutivos = 0
  enquanto verdadeiro:
    esperar(unidade.sair())                  // por queda ou parada, o supervisor só vê que saiu
    registrar_evento("queda", unidade.id, unidade.causa)
    capturar_evidencia(unidade)              // antes de reiniciar
    se unidade.tempo_apta() >= periodo_estavel:
      consecutivos = 0                       // ficou estável: a contagem recomeça, no mesmo nível
    consecutivos += 1
    se consecutivos > max_reinicios:
      nivel = proximo_nivel(escalonamento, unidade)
      se nivel == ultimo: alertar_humano(); parar_automacao(unidade); retornar
      unidade = nivel.alvo(unidade)          // sobe para o pai
      consecutivos = 1
    esperar(min(atraso_inicial * fator^(consecutivos - 1), atraso_max) com jitter)
    unidade.derrubar_se_viva()               // o pai escalado ainda pode estar rodando
    unidade.iniciar()                        // partir = recuperar

// Unidade que cai logo ao partir: 5 reinícios com atrasos nominais de 1, 2, 4, 8 e 16 s;
// a 6ª queda, por volta de 31 s, escala. Se roda alguns segundos ou minutos antes de cair, escala
// na mesma 6ª queda, só que mais tarde.

// Partida = recuperação (mesmo caminho)
funcao iniciar():
  estado = repositorio.carregar()
  se nao validar(estado.versao, estado.integridade, estado.invariantes):
    falhar_partida("estado invalido")        // não serve estado corrompido
  abrir_conexoes(dependencias)               // pré-conecta, uma vez, com prazo; opcional ausente não impede
  exercitar_caminhos_criticos()              // aquece o que dá
  carregar_essencial(estado); agendar_em_segundo_plano(resto)
  declarar_apto()                            // só agora o balanceador pode enviar tráfego

// Verificações distintas
vivo():  retornar processo_responde()
apto():  retornar partida_concluida() e estado_validado() e nao_em_recuperacao()   // só condições locais:
         // dependência compartilhada lenta reprovaria a frota inteira de uma vez (tópico 16, regras 15 e 16)
// Orquestrador reinicia por vivo()==falso; apto()==falso apenas retira de rotação

// Reentrada de tráfego por degraus
degraus = [1%, 5%, 20%, 50%, 100%]
para cada degrau:
  direcionar(instancia_nova, degrau)
  esperar(janela_de_observacao + jitter)
  se erro > limite ou latencia_p99 > teto ou fila_crescendo:
    recuar_um_degrau(); aguardar_e_repetir
  senao: avancar
```

Contrato de requisição durante recuperação:

```text
Requisição { id_idempotencia, prazo_absoluto, idempotente: bool }
Resposta em recuperação: { status: "indisponivel_temporariamente", tente_apos_ms: N }

chamador:
  se resposta.tente_apos_ms e requisicao.idempotente e agora + N < prazo_absoluto:
    reenviar_apos(N com jitter)
  senao:
    propagar_falha_ao_nivel_acima
```

## Referências

**Livros**

- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. 22 "Addressing Cascading Failures" (seções sobre partida lenta, cache frio, comportamento de reinício, laços de reinício, saída por redução de tráfego) — https://sre.google/sre-book/addressing-cascading-failures/ — embasa: partida a frio, cache de latência versus de capacidade, laço de reinício, reinício como remédio e como agravante, verificação de vida versus de aptidão, redução de tráfego e rampa, recomendações de recuperação.
- Nygard, *Release It!* (2ª ed.), padrões de estabilidade, em especial "Fail Fast" e a discussão de deixar falhar e supervisão (não aberto: citado por conhecimento consolidado; capítulos de padrões de estabilidade) — embasa: reinício como mecanismo normal e limite de tempo; confirmado pelas fontes abertas acima.

**Artigos/papers**

- Candea, Fox, "Crash-Only Software", HotOS IX, 2003 — https://www.usenix.org/legacy/events/hotos03/tech/full_papers/candea/candea.pdf — embasa: definição `parar = falhar` e `partir = recuperar`, propriedades intra e inter-componente, estado em repositórios dedicados, timeouts, arrendamentos, requisições autodescritivas, "tente após N", rejuvenescimento e reinício de componentes apenas suspeitos.
- Candea et al., "Microreboot — A Technique for Cheap Recovery", OSDI 2004 — https://www.usenix.org/legacy/events/osdi04/tech/full_papers/candea/candea.pdf — embasa: microrreinício, externalização de estado de sessão, política recursiva, idempotência para retentativa, tolerância a falsos positivos, redução de ~98% em requisições falhas e limiar de ~8 s de percepção do usuário (conferido no texto extraído do PDF).

**Blogs**

- Amazon Builders' Library, "Avoiding insurmountable queue backlogs" — https://builder.aws.com/content/3EuRcgkTP1MI0c7zM8W6HL3WIqA/avoiding-insurmountable-queue-backlogs (redirecionamento a partir de https://aws.amazon.com/builders-library/avoiding-insurmountable-queue-backlogs/) — embasa: modos bimodais, tempo de drenagem de acúmulo, medição da idade da mensagem na primeira tentativa, desvio de tráfego antigo ou excedente, prioridade ao novo, arrendamento (visibilidade) e batimento.

**Sites/guias de referência**

- Google SRE, capítulo "Addressing Cascading Failures" (mesma URL do livro acima, usado como guia aberto de recuperação em cascata) — https://sre.google/sre-book/addressing-cascading-failures/ — embasa: sequência de ações de recuperação (reverter mudanças, aumentar recursos, desligar verificações que matam, reiniciar com cuidado, derrubar tráfego, modo degradado, eliminar carga em lote).
