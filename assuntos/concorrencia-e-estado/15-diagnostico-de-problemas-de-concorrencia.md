---
assunto: concorrencia-e-estado
topico: diagnostico-de-problemas-de-concorrencia
resumo: "Como reconhecer, investigar e reproduzir defeitos de concorrência em sistema em execução: sintomas, dumps, contenção, laço de eventos, detectores de corrida e registros para reconstruir intercalações."
quando_ler: "ao projetar a instrumentação de um serviço concorrente, ao investigar travamento intermitente, queda de vazão com processador ocioso, resultado incorreto esporádico ou fila interna crescendo"
relacionados: [concorrencia-e-estado/02-condicoes-de-corrida, concorrencia-e-estado/03-modelo-de-memoria-e-visibilidade, concorrencia-e-estado/05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads, concorrencia-e-estado/06-programacao-assincrona-e-concorrencia-estruturada, concorrencia-e-estado/07-primitivas-de-sincronizacao, concorrencia-e-estado/08-deadlock-livelock-e-starvation, concorrencia-e-estado/16-antipadroes-e-criterios-de-escolha-em-concorrencia]
---
# Diagnóstico de problemas de concorrência em produção

## Conceitos

**Defeito de concorrência** é um erro cujo aparecimento depende da intercalação (ordem relativa) de eventos entre linhas de execução, tarefas ou processos. O mesmo código com a mesma entrada pode funcionar mil vezes e falhar na milésima primeira. Por isso o defeito é intermitente, some quando se adiciona instrumentação (efeito observador, "heisenbug") e quase nunca aparece no ambiente de desenvolvimento.

**Diagnóstico** é o processo de ligar um sintoma observável a uma causa, em três etapas: (1) classificar o sintoma em uma família de defeito; (2) capturar evidência da execução real (estado instantâneo, tempo de espera, ordem de eventos); (3) reproduzir de forma determinística para confirmar a causa e validar a correção. A reprodução é o ponto difícil: sem ela, a correção não pode ser verificada.

**Famílias de defeito e o que cada uma deixa observável**

| Família | Mecanismo | Rastro típico |
|---|---|---|
| Deadlock | Ciclo de espera: cada participante segura um recurso e espera outro do ciclo | Participantes parados para sempre; processador ocioso; vazão cai a zero para o conjunto afetado |
| Esgotamento de pool | Todas as linhas de um executor esperam por trabalho que só pode rodar no mesmo executor (ou por recurso externo lento) | Fila do executor cresce; linhas todas ocupadas, quase todas em espera; sem ciclo de locks |
| Contenção de lock | Recurso exclusivo muito disputado serializa o trabalho | Vazão estagna ao aumentar carga ou núcleos; muitas linhas esperando o mesmo lock; um detentor ativo |
| Laço de eventos bloqueado | Um callback ocupa a única linha que atende todos | Latência alta e uniforme para todas as requisições; atraso do laço medido alto; processador de um núcleo saturado ou linha presa em chamada bloqueante |
| Tarefa presa (vazamento de espera) | Tarefa aguarda sinal que nunca vem (notificação perdida, futuro nunca completado, canal sem emissor) | Contagem de tarefas vivas cresce sem parar; tarefas paradas na mesma espera |
| Laço ocupado / livelock | Execução gasta processador sem progresso | Processador alto, vazão baixa; mesma pilha em todas as amostras |
| Corrida de dados / violação de atomicidade | Acesso não sincronizado a estado compartilhado | Nenhum travamento; resultado incorreto esporádico, contador perdido, estado inválido, invariante quebrada |
| Violação de ordem | Operação B ocorre antes de A, contra a intenção | Falha na inicialização ou no encerramento; uso de objeto ainda não pronto |

**Achados empíricos que orientam a estratégia** (estudo de 105 defeitos reais em quatro aplicações grandes): cerca de um terço dos defeitos sem deadlock são violações de ordem, não de atomicidade; cerca de 34% dos defeitos sem deadlock envolvem mais de uma variável; cerca de 92% dos defeitos podem ser disparados impondo ordem entre no máximo 4 acessos à memória; cerca de 73% dos defeitos sem deadlock não se corrigem apenas adicionando ou trocando locks, e muitas correções não estavam certas na primeira tentativa. Consequências: detectores que olham uma variável por vez perdem uma fração relevante; reproduzir exige controlar poucos pontos de ordenação, não "todo o escalonador"; a correção precisa de teste de regressão determinístico.

**Dois sinais independentes separam os casos principais.** O primeiro é o uso de processador por linha: alto sugere laço ocupado ou computação demais; próximo de zero com carga presente sugere espera (deadlock, esgotamento, contenção, tarefa presa). O segundo é a evolução do estado entre dumps sucessivos: o que muda confirma progresso; o que permanece idêntico confirma travamento.

**Tempo fora do processador** (off-CPU) é o tempo em que uma linha está viva mas não executa, esperando lock, E/S, temporizador, fila do escalonador ou sinal. A análise on-CPU não vê esse tempo. A análise off-CPU soma o tempo de espera por pilha de chamadas, de modo que a espera mais longa aparece como a pilha mais larga. Complementada por pilhas de despertar (quem acordou a linha), aponta o detentor do recurso: normalmente quem libera é quem acorda o bloqueado.

**Utilização, saturação e erros (USE) aplicados a software.** Para cada recurso: utilização é a fração do tempo em uso (pool: linhas ocupadas; lock: tempo retido); saturação é o trabalho que espera (pool: fila de tarefas; lock: linhas esperando); erros são falhas de aquisição, rejeições, estouros. Saturação diferente de zero já é suspeita e deve ser lida junto da utilização. Médias longas escondem rajadas: 80% médio pode conter segundos a 100%.

**Lei de Little** (L = λ·W) vincula concorrência média em um sistema (L), taxa de chegada (λ) e tempo médio de permanência (W). Serve como verificação de consistência: se tarefas em voo crescem enquanto a taxa de chegada é estável, o tempo de permanência está crescendo, ou seja, algo ficou preso ou lento.

**Detectores dinâmicos de corrida** instrumentam acessos à memória e sincronizações durante a execução e reportam pares de acessos conflitantes (mesmo local, ao menos uma escrita, linhas diferentes) sem ordem garantida entre eles. Duas famílias:

- **Baseados em happens-before**: mantêm relógios lógicos por linha e por objeto de sincronização; reportam apenas pares realmente sem ordenação na execução observada. Sem falso positivo sobre a execução vista, mas só enxergam corridas cujo par ocorreu naquela execução e podem perder corridas dependentes da intercalação.
- **Baseados em conjunto de locks (lockset)**: exigem que cada dado compartilhado seja protegido sempre pelo mesmo lock. Detectam corridas que não se manifestaram na execução, mas geram falsos positivos (dados que mudam de proteção legitimamente, sincronização sem locks, reutilização de memória).
- Em ambas, a instrumentação custa de ordem de grandeza: memória de 5 a 10 vezes e tempo de 2 a 20 vezes em implementações maduras. Limite central: só analisam caminhos executados, então a cobertura da carga determina o que se acha. O descarte de histórico pode, com pequena probabilidade, perder uma corrida.

**Exploração sistemática de escalonamento** assume o controle de quando cada linha roda, enumera intercalações em ordem crescente de número de preempções (a maioria dos defeitos exige poucas, em geral duas ou menos) e grava a sequência que falha para repetição idêntica. É o caminho para transformar defeito intermitente em reprodução determinística. Limites: exige que o código de teste seja controlável (sem esperas por tempo real, sem não determinismo externo) e escala mal com muitas linhas.

## Regras

1. **DEVE** instrumentar, desde o projeto, cada executor, fila interna e pool com cinco sinais: linhas ativas, linhas totais, tamanho da fila, tempo de espera em fila (enfileirar até iniciar) e tempo de execução. Porque: sem eles é impossível distinguir esgotamento de pool, contenção e lentidão a jusante durante o incidente.
2. **DEVE** medir o atraso do laço de eventos em qualquer componente que use laço único, e alertar por percentil alto (p99), não por média. Porque: um único callback longo atrasa todos os clientes e a média esconde isso.
3. **DEVE** garantir um caminho para obter dump de todas as linhas/tarefas de um processo em execução, sem reiniciá-lo, inclusive quando a aplicação não responde (via sinal, comando externo ou depurador anexado). Porque: o dump é a evidência primária de travamento e se perde ao reiniciar.
4. **DEVE** capturar vários dumps espaçados (por exemplo, 3 a 5, com intervalo de alguns segundos) em vez de um. Porque: uma linha parada é normal em um instante; a mesma linha na mesma pilha em todos os dumps é a prova de travamento; identificadores de lock só valem dentro de um dump.
5. **DEVE** começar o diagnóstico de lentidão ou travamento pela pergunta "há linha consumindo processador?" (uso por linha) e ramificar: alto, laço ocupado; baixo com carga, espera. Porque: separa metade das hipóteses com uma medição barata.
6. **DEVE** nomear linhas, pools e tarefas por função (por exemplo, "pagamentos-http-3"). Porque: dumps com nomes genéricos não dizem de quem é a linha.
7. **DEVE** habilitar, em produção ou réplica, um perfil de contenção de locks e de bloqueio com taxa de amostragem baixa e medida de custo, ou deixá-lo pronto para ligar sob demanda. Porque: queda de vazão com processador ocioso só se explica pelo tempo de espera por pilha.
8. **DEVE** registrar, em eventos que cruzam linhas ou serviços, identificador de correlação, identificador da linha/tarefa, relógio monotônico de alta resolução e um número de sequência por entidade quando a ordem importa. Porque: logs com carimbo de relógio de parede e sem identificador não permitem reconstruir a intercalação.
9. **DEVE** emitir, na mudança de estado de entidade com ciclo de vida (ver [máquinas de estado explícitas](./14-maquinas-de-estado-explicitas.md)), um evento com estado anterior, novo estado, ator e versão. Porque: transição inválida vira rastro auditável, e a ordem de transições mostra a corrida.
10. **DEVE** executar o detector dinâmico de corrida na suíte automatizada e em testes de carga em ambiente de homologação, com cobertura realista. Porque: o detector só vê o que executa; custo de 2 a 20 vezes inviabiliza o uso permanente em produção. A técnica de testes em si pertence a [testes e qualidade](../testes-e-qualidade/).
11. **DEVERIA** adotar análise estática de concorrência (anotações de lock exigido, verificação de ordem de aquisição) no pipeline de integração. Porque: pega violações de convenção em caminhos que nenhum teste exercita, embora com falsos positivos.
12. **DEVERIA** registrar a ordem de aquisição de locks (hierarquia documentada) e verificar violações em modo de depuração. Porque: transforma deadlock potencial em erro imediato, antes de o ciclo se fechar. Ver [deadlock, livelock e starvation](./08-deadlock-livelock-e-starvation.md).
13. **DEVERIA** usar tempo limite em toda espera (aquisição de lock, futuro, resposta de fila) com log do contexto ao expirar. Porque: converte travamento silencioso em falha observável com pilha e identificador.
14. **DEVERIA** manter por processo uma contagem de tarefas vivas por tipo e a idade da mais antiga. Porque: tarefa presa aparece como idade crescendo e contagem sem queda.
15. **DEVERIA** confirmar a reprodução da falha antes de corrigir e reexecutar o mesmo cenário depois, repetindo o suficiente para a probabilidade de falha original (ver regra de estatística em Decisões). Porque: uma correção "que não falhou mais" em poucas execuções pode ser sorte.
16. **EVITAR** diagnosticar por log de depuração adicionado ao caminho quente e reimplantado. Porque: altera a temporização, pode ocultar o defeito e é lento; prefira dumps, perfis e eventos já presentes.
17. **EVITAR** concluir "foi corrida" ou "foi deadlock" só pelo sintoma. Porque: vários mecanismos produzem o mesmo sintoma (veja a tabela de famílias); confirme com evidência de pilhas e estado.
18. **EVITAR** "corrigir" com sono (espera fixa), aumento de pool ou de tempo limite sem causa demonstrada. Porque: desloca a janela da corrida, aumenta a probabilidade de esgotamento e adia o defeito.
19. **EVITAR** descartar a captura de evidência para reiniciar rápido quando há como obter dump em segundos. Porque: a reinicialização apaga o único estado que prova a causa; se precisar reiniciar para restaurar serviço, capture primeiro.
20. **EVITAR** confiar em ausência de relatório do detector como prova de ausência de corrida. Porque: detectores dinâmicos só avaliam caminhos executados.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Processador ocioso, carga presente, vazão caiu a zero para parte do sistema | Tire 3 a 5 dumps; procure ciclo de espera entre linhas (cada uma espera um recurso que outra segura) | Se não há ciclo, vá à linha seguinte |
| Dumps mostram muitas linhas do mesmo pool esperando resultado de tarefa que só roda nesse pool, ou esperando recurso externo | Esgotamento de pool: separe pools por tipo de trabalho, elimine espera bloqueante dentro do pool, imponha limite e tempo limite (ver [E/S bloqueante e pools](./05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads.md)) | Se linhas esperam um único lock, contenção |
| Muitas linhas esperando o mesmo lock e uma só detentora | Contenção: meça tempo retido e quem retém; reduza escopo do lock, divida o estado, troque por estrutura concorrente ou imutabilidade (ver [primitivas](./07-primitivas-de-sincronizacao.md) e [estruturas concorrentes](./10-confinamento-imutabilidade-e-estruturas-concorrentes.md)) | Se a detentora está esperando outro recurso, siga a cadeia até fechar ciclo ou chegar a recurso externo |
| Uma linha detentora está em espera de E/S ou rede com lock retido | Tire a chamada bloqueante de dentro da seção crítica | Se retém por computação, reduza o trabalho dentro do lock |
| Processador alto, mesma linha na mesma pilha em todos os dumps | Laço ocupado ou computação ilimitada; examine entrada que cresce, expressão regular patológica, nova tentativa sem recuo | Se muda de pilha, é carga legítima: perfil de processador |
| Latência alta e uniforme, um único laço de eventos, atraso do laço alto | Ache o callback longo (perfil do laço; chamada síncrona, serialização grande, regex); particione, delegue a pool, torne assíncrono | Se o atraso do laço é baixo, o gargalo está a jusante |
| Contagem de tarefas vivas cresce, idade da mais antiga cresce | Tarefa presa: agrupe dump por pilha de espera; procure sinal perdido, futuro nunca completado, cancelamento ignorado (ver [assíncrono e concorrência estruturada](./06-programacao-assincrona-e-concorrencia-estruturada.md)) | Se estão em execução, é sobrecarga: veja fila e saturação |
| Resultados incorretos esporádicos, sem travamento | Execute o detector dinâmico sob carga em homologação; revise invariantes e acessos sem lock (ver [condições de corrida](./02-condicoes-de-corrida.md) e [modelo de memória](./03-modelo-de-memoria-e-visibilidade.md)) | Se o detector nada acha, suspeite de violação de ordem, de atomicidade entre operações individualmente seguras ou de falha de visibilidade |
| Defeito depende de tempo e não reproduz | Controle o escalonamento: injete atrasos em pontos de sincronização, use exploração sistemática com poucas preempções, grave a sequência | Se o ambiente é externo, simule dependências com relógio e rede controlados |
| Vazão satura enquanto núcleos ociosos | Meça saturação por recurso (USE) e off-CPU por pilha; suspeite de lock global, campo quente ou pool pequeno | Se núcleos estão saturados, perfil de processador |
| Falha sob carga, mas não reproduz por execuções repetidas | Calcule execuções necessárias: com probabilidade p de falha por execução, para 95% de chance de ver ao menos uma falha, n ≈ 3/p execuções; use estresse com variação de escalonamento | Se p é muito pequeno, amplifique a janela (atrasos injetados) |
| Há suspeita de deadlock mas o dump não mostra ciclo | Procure espera por sinal nunca enviado, ou ciclo que passa por recurso fora da linguagem (banco, arquivo, processo externo) | Para locks no banco, ver [banco de dados](../banco-de-dados/INDICE.md) |

> Nota (posição minoritária): parte da literatura de desempenho defende ligar perfis de contenção e rastreamento de escalonamento permanentemente com amostragem baixa; a posição dominante é ligar sob demanda e medir o custo antes, porque eventos de escalonamento podem ocorrer milhões de vezes por segundo.

> Nota (posição minoritária): detectores de lockset acham mais corridas potenciais por observarem a disciplina e não a intercalação, ao custo de falsos positivos; a prática dominante em produção e CI é happens-before, preferido por não gerar alarme falso sobre a execução observada.

## Checklist

**Ao planejar**

- [ ] Todo executor, fila interna e pool expõe: ativas, total, tamanho da fila, tempo de espera em fila, tempo de execução, rejeições.
- [ ] Atraso do laço de eventos medido e com alerta por p99 (onde houver laço único).
- [ ] Há caminho documentado para obter dump de linhas/tarefas de processo vivo, inclusive travado, e para armazená-lo antes de reiniciar.
- [ ] Linhas, pools e tarefas têm nomes por função.
- [ ] Perfil de contenção de locks pode ser ligado sob demanda, com custo medido.
- [ ] Eventos de domínio e de transição de estado carregam correlação, ator, versão e relógio monotônico.
- [ ] Toda espera (lock, futuro, resposta) tem tempo limite e log de contexto.
- [ ] Hierarquia de ordem de aquisição de locks definida e verificável em modo de depuração.
- [ ] Suíte automatizada e teste de carga rodam com detector dinâmico de corrida.
- [ ] Contagem e idade máxima de tarefas vivas por tipo.
- [ ] Runbook de incidente com árvore de decisão: processador alto ou baixo, dumps, ciclo, pool, lock.

**Ao revisar**

- [ ] Sintoma classificado em uma família da tabela antes de propor correção.
- [ ] Mais de um dump comparado; identificadores de lock não casados entre dumps.
- [ ] Cadeia de espera seguida até um ciclo, até um detentor ativo ou até um recurso externo.
- [ ] Causa confirmada por evidência (pilha, saturação, ordem de eventos), não por hipótese.
- [ ] Reprodução determinística obtida (atraso injetado, escalonamento controlado ou gravação) e transformada em teste de regressão.
- [ ] Correção não é espera fixa, aumento cego de pool ou de tempo limite.
- [ ] Correção revalidada com número de execuções compatível com a probabilidade original de falha.
- [ ] Instrumentação nova não altera a temporização do caminho quente de forma a mascarar o defeito.
- [ ] Relatório do detector triado (verdadeiro, benigno anotado, falso positivo suprimido com justificativa).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Incidente "resolvido" por reinicialização sem dump capturado; mesmo incidente semanas depois | Capturar dumps e perfil antes de reiniciar; automatizar a captura no gatilho de alerta |
| Logs sem identificador de correlação, com carimbo de relógio de parede; ordem entre linhas ambígua | Relógio monotônico, identificador de correlação, sequência por entidade |
| Aumento de pool "para ver se melhora"; pior sob carga | Medir saturação e espera; separar pools por tipo; limitar entrada |
| Alerta só por média de latência; incidente de laço bloqueado invisível | Alertar por p99 e por atraso do laço |
| Um único dump analisado, lock "segurado por A" concluído sem repetição | Vários dumps; só vale quem permanece |
| Linhas do pool todas em espera por resultado de tarefas do próprio pool | Separar pools, remover espera bloqueante dentro do pool, usar continuação |
| Espera sem tempo limite (travamento eterno silencioso) | Tempo limite e log de contexto; falha observável |
| Chamada de rede ou E/S dentro de seção crítica | Copiar o necessário, soltar o lock e então chamar |
| Detector de corrida ligado só em desenvolvimento, nunca sob carga | Rodar em homologação com carga realista e dados reais anonimizados |
| Relatório do detector ignorado como "corrida benigna" sem análise | Triagem formal; suprimir só com justificativa escrita; benignas no modelo de memória costumam ser reais |
| Correção do tipo "adicionar um sleep" | Impor a ordem com sincronização explícita ou com sinal de pronto |
| Teste que "passa 20 vezes" aceito como prova | Calcular probabilidade e repetir o suficiente ou controlar o escalonamento |
| Corrigir só uma variável quando o invariante envolve duas ou mais | Proteger o invariante inteiro com a mesma seção crítica ou tornar o estado um valor imutável único |
| Tarefa fora de escopo (disparada e esquecida) que nunca termina | Concorrência estruturada: dono, cancelamento, tempo limite |

## Exemplo agnóstico

**1. Árvore de triagem em incidente (pseudocódigo do runbook)**

```
função triar(servico):
    carga   = taxa_de_chegada(servico)
    cpu_thr = uso_de_processador_por_linha(servico)

    se carga > 0 e vazao(servico) == 0:
        # parou de progredir
        dumps = [dump_de_linhas(servico) para i em 1..4, intervalo 3s]
        guardar(dumps)                      # antes de qualquer reinício
        ciclo = achar_ciclo_de_espera(dumps[0])
        se ciclo: retornar "deadlock", ciclo
        presas = linhas_com_mesma_pilha_em_todos(dumps)
        se presas sao do mesmo pool e esperam tarefa do mesmo pool:
            retornar "esgotamento de pool", presas
        se presas esperam o mesmo lock:
            detentor = quem_segura(lock, dumps[0])
            retornar "contencao ou detentor preso", detentor
        retornar "espera por sinal ou recurso externo", presas

    se max(cpu_thr) alto e vazao baixa:
        retornar "laço ocupado ou computação ilimitada",
                 pilha_mais_frequente(amostras_de_pilha(servico))

    se atraso_do_laco_p99(servico) alto:
        retornar "laço de eventos bloqueado", callback_mais_longo(servico)

    se saturacao(pools, locks) > 0 e cpu_total baixa:
        retornar "contencao", off_cpu_por_pilha(servico, 30s)
```

**2. Achar ciclo de espera num dump**

```
# dump: lista de (linha, recurso_que_espera, recursos_que_segura)
função achar_ciclo_de_espera(dump):
    dono = mapa recurso -> linha que o segura
    para cada linha t em dump onde t.espera != nulo:
        visitado = {}
        atual = t
        enquanto atual != nulo e atual nao em visitado:
            visitado.add(atual)
            r = atual.espera
            atual = dono[r] se r em dono senao nulo
        se atual == t: retornar caminho(visitado)   # voltou ao ponto de partida
    retornar nenhum
```
Observação: só enxerga recursos que o dump informa. Espera por sinal, por E/S ou por recurso externo não forma ciclo visível.

**3. Instrumentar um executor**

```
executor.tarefa_enfileirada(t):  t.instante_fila = agora_monotonico(); fila_tamanho++
executor.tarefa_iniciada(t):     espera = agora_monotonico() - t.instante_fila
                                 histograma_espera_em_fila.registrar(espera)
                                 fila_tamanho--; ativas++
executor.tarefa_concluida(t):    histograma_execucao.registrar(agora - t.instante_inicio)
                                 ativas--
alerta: histograma_espera_em_fila.p99 > limite  OU  fila_tamanho sempre > 0 por 1 min
```
Saturação sustentada com utilização total do pool indica esgotamento; com utilização baixa, linhas esperam algo (lock, E/S, tarefa dependente).

**4. Medir o atraso do laço de eventos**

```
cada 100 ms, agendar tick no laço:
    esperado = agora_anterior + 100 ms
    atraso = agora - esperado
    histograma_atraso_laco.registrar(max(0, atraso))
alerta: p99(atraso) > 50 ms por 1 min
```

**5. Registro para reconstruir intercalações**

```
evento = {
  correlacao, entidade_id, seq_da_entidade,
  linha, instante_monotonico, instante_parede,
  tipo, estado_anterior, novo_estado, versao, ator
}
# regra de leitura: ordenar por (entidade_id, seq_da_entidade);
# gaps ou seq repetida revelam atualização perdida ou escrita concorrente.
```

**6. Transformar defeito intermitente em determinístico**

```
# Defeito: ordem A depois B falha raramente.
# 1) Marque os pontos de ordenação suspeitos com ganchos no teste:
ponto("depois_de_ler_saldo")
ponto("antes_de_gravar_saldo")

# 2) Controlador de escalonamento do teste impõe a ordem:
controlador.sequencia([
    ("transferencia_1", "depois_de_ler_saldo"),
    ("transferencia_2", "depois_de_ler_saldo"),   # intercala aqui
    ("transferencia_1", "antes_de_gravar_saldo"),
    ("transferencia_2", "antes_de_gravar_saldo"),
])
executar_teste_com(controlador)   # falha em 100% das execuções: reprodução determinística

# 3) Sem controlador: injetar atraso aleatório curto nos pontos e repetir
#    n >= 3/p vezes; gravar a semente do atraso que falhou para repetir.
# 4) Após a correção, o mesmo teste determinístico deve passar.
```
Se o número de preempções necessárias é pequeno (em geral duas ou menos), uma exploração sistemática limitada a poucas preempções encontra a intercalação sem precisar adivinhá-la.

## Referências

**Livros**

- Brendan Gregg, *Systems Performance: Enterprise and the Cloud*, 2ª ed., capítulo 2 (Methodology) e capítulos de CPUs e de aplicações — https://www.brendangregg.com/systems-performance-2nd-edition-book.html — embasa: estrutura do livro e papel das metodologias (USE, off-CPU, latência) no diagnóstico; confirmado pelas páginas do autor abaixo.
- Brian Goetz et al., *Java Concurrency in Practice*, capítulo 11 (Performance and Scalability) — https://dan-chow.github.io/notes/Java_Concurrency_in_Practice/Ch11_Performance_and_Scalability.html (resumo por capítulo de terceiros, não o texto do livro) — embasa: custo de troca de contexto e de sincronização, três estratégias para reduzir contenção de lock (reduzir tempo retido, reduzir frequência, trocar por mecanismo mais concorrente), divisão e listras de lock, campos quentes. Capítulo 10 (Avoiding Liveness Hazards) citado por conhecimento consolidado (não aberto: citado por conhecimento consolidado), confirmado pela regra de ciclo de espera na documentação de dump de threads abaixo.

**Artigos/papers**

- Shan Lu, Soyeon Park, Eunsoo Seo, Yuanyuan Zhou, *Learning from Mistakes: A Comprehensive Study on Real World Concurrency Bug Characteristics* (ASPLOS 2008) — https://www.microsoft.com/en-us/research/?p=1123215 (resumo do artigo) — embasa: ordem entre no máximo 4 acessos dispara cerca de 92% dos defeitos, 34% dos defeitos sem deadlock envolvem várias variáveis, um terço são violações de ordem, 73% não se corrigem só com locks.
- Madanlal Musuvathi et al., *Finding and Reproducing Heisenbugs in Concurrent Programs* (OSDI 2008) — https://www.usenix.org/legacy/event/osdi08/tech/full_papers/musuvathi/musuvathi_html/index.html — embasa: escalonamento controlado, limite de preempções, gravação e repetição da sequência que falha, escalonamento justo para livelock, limitações do replay.
- Página resumo do mesmo artigo — https://www.microsoft.com/en-us/research/publication/finding-and-reproducing-heisenbugs-in-concurrent-programs/ — embasa: exploração sistemática e reprodução consistente.
- Detectores dinâmicos (Eraser, lockset, Savage et al. 1997; FastTrack, Flanagan e Freund 2009): conceitos de lockset versus happens-before e custo foram confirmados por resumo de busca e pela documentação abaixo; os artigos originais não foram abertos (não aberto: citado por conhecimento consolidado).

**Blogs**

- Brendan Gregg, *Off-CPU Analysis* — https://www.brendangregg.com/offcpuanalysis.html — embasa: método off-CPU, tempo fora do processador por pilha, filtros, limites (pilhas sem símbolos, ruído de linhas ociosas, overhead de eventos de escalonamento).
- Brendan Gregg, *Linux Wakeup and Off-Wake Profiling* — https://www.brendangregg.com/blog/2016-02-01/linux-wakeup-offwake-profiling.html — embasa: pilha de despertar identifica quem libera a linha bloqueada.
- Brendan Gregg, *Linux perf Off-CPU Flame Graph* — https://www.brendangregg.com/blog/2015-02-26/linux-perf-off-cpu-flame-graph.html — embasa: custo da coleta ingênua de eventos de escalonamento e uso de agregação no kernel.

**Sites/guias de referência**

- Brendan Gregg, *The USE Method* — https://www.brendangregg.com/usemethod.html — embasa: utilização, saturação e erros para pools de threads e locks; saturação como fila; médias escondem rajadas.
- Documentação de diagnóstico de travamento e laço de um runtime gerenciado — https://docs.oracle.com/en/java/javase/11/troubleshoot/troubleshoot-process-hangs-and-loops.html — embasa: separar laço de espera por uso de processador por linha, múltiplos dumps, estados de thread, detecção de ciclo de locks no dump, espera por notificação não detectada como deadlock.
- Documentação de detector de corridas de um runtime — https://go.dev/doc/articles/race_detector — embasa: detecta apenas corridas que ocorrem na execução, custo de memória de 5 a 10 vezes e tempo de 2 a 20 vezes, formato do relatório com os dois acessos e criação da tarefa.
- Documentação de diagnósticos de um runtime — https://go.dev/doc/diagnostics — embasa: perfis de bloqueio e de contenção desligados por padrão, dump de tarefas como instantâneo de baixo custo, rastreamento de execução, cuidados de custo em produção.
- Guia de laço de eventos — https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop — embasa: callback longo bloqueia todos os clientes, medição do atraso do laço, particionar ou delegar trabalho, pool de trabalho e variação de duração das tarefas.
