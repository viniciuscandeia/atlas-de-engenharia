---
assunto: concorrencia-e-estado
topico: programacao-assincrona-e-concorrencia-estruturada
resumo: "Como compor trabalho assíncrono dentro do processo sem perder falhas, vazar tarefas ou travar: futuros, corrotinas, coloração de funções, limite de simultaneidade, cancelamento cooperativo, prazos e concorrência estruturada."
quando_ler: "ao escrever ou revisar código que dispara tarefas assíncronas, faz chamadas em leque, define timeouts e cancelamento, ou mistura código bloqueante com assíncrono"
relacionados: [concorrencia-e-estado/01-fundamentos-de-concorrencia-e-estado-compartilhado, concorrencia-e-estado/02-condicoes-de-corrida, concorrencia-e-estado/04-modelos-de-concorrencia, concorrencia-e-estado/05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads, concorrencia-e-estado/07-primitivas-de-sincronizacao, concorrencia-e-estado/08-deadlock-livelock-e-starvation, concorrencia-e-estado/15-diagnostico-de-problemas-de-concorrencia, concorrencia-e-estado/16-antipadroes-e-criterios-de-escolha-em-concorrencia, mensageria-e-processamento-assincrono, resiliencia-e-tolerancia-a-falhas, observabilidade-e-operacao, engenharia-de-dados-e-analitica]
---
# Programação assíncrona e concorrência estruturada

## Conceitos

**Escopo do tópico.** Este tópico trata de compor trabalho assíncrono **dentro de um processo**: como iniciar, esperar, limitar, cancelar e encerrar tarefas concorrentes sem perder resultados, erros ou recursos. Fora do escopo, com link: mensageria entre serviços e jobs em background em [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/); propagação de prazos entre serviços em [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/); rastreamento distribuído e propagação de contexto de observabilidade em [observabilidade-e-operacao](../observabilidade-e-operacao/); fluxos reativos em pipeline de dados em [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/). Dimensionamento de pools e E/S não bloqueante em [05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads](./05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads.md).

**Operação assíncrona.** Operação cuja conclusão não coincide com o retorno da chamada que a iniciou. O chamador recebe um **identificador do resultado futuro** e continua; o resultado (valor ou erro) chega depois. O ganho vem de não ocupar uma linha de execução enquanto se espera algo externo (rede, disco, temporizador). Assíncrono não significa paralelo nem multithread: uma única linha de execução pode intercalar milhares de tarefas suspensas.

**Três gerações de abstração**, todas representando "continuar depois":

| Abstração | Como compõe | Problema típico |
|---|---|---|
| Callback | Passa-se a função a executar na conclusão | Aninhamento, controle de fluxo e tratamento de erro divergentes do código síncrono, inversão de controle (quem chama o callback, quantas vezes, em qual contexto) |
| Futuro/promessa | Objeto que representa o resultado pendente; combinadores (aguardar todos, aguardar o primeiro, encadear) | Erros viram valores que alguém precisa consultar; o futuro pode ser descartado sem ninguém ver a falha; não resolve controle de fluxo (laços, condicionais, tratamento estruturado de erro) |
| Corrotina com suspensão (async/await) | Função que pode suspender em pontos marcados e retomar; o código se lê como sequencial | Divisão de funções em coloridas (ver abaixo); pontos de suspensão são pontos de intercalação |

Futuro e promessa são os dois lados do mesmo canal: a **promessa** é a ponta de escrita (quem produz o resultado) e o **futuro** é a ponta de leitura (quem espera). Muitas linguagens fundem os dois em um tipo só. Corrotina é o mecanismo que produz e consome futuros com sintaxe sequencial; por baixo, o compilador ou o runtime transforma a função em uma máquina de estados e os pontos de espera em continuações.

**Futuro quente × frio.** Futuro **quente** já começou a executar quando é criado; criá-lo e descartá-lo ainda deixa o trabalho rodando. Futuro **frio** (preguiçoso) só executa quando alguém o aguarda ou o agenda; descartá-lo cancela ou nunca inicia o trabalho. A diferença decide quem é dono do tempo de vida do trabalho, o que é central na concorrência estruturada. Documente qual dos dois sua API devolve.

**Garantias de ordem.** Um futuro completa **uma vez**, e a conclusão acontece-antes de qualquer continuação ou `await` que a observe (a ordem causal vale, inclusive para visibilidade de memória, ver [03-modelo-de-memoria-e-visibilidade](./03-modelo-de-memoria-e-visibilidade.md)). Entre futuros distintos **não há ordem** de conclusão: iniciar A e depois B não implica A terminar antes de B. Combinadores que devolvem resultados de vários futuros normalmente preservam a ordem **de entrada**, não a de conclusão. Continuações de um mesmo futuro podem rodar em qualquer ordem, a menos que a abstração documente o contrário. Chamadas assíncronas feitas em sequência sobre o mesmo recurso externo não chegam necessariamente na mesma ordem, e o chamador que precisa de ordem deve esperar cada uma antes de iniciar a seguinte (ou serializar por uma fila ou lock assíncrono).

**Coloração de funções.** Quando a linguagem separa funções síncronas de assíncronas, a "cor" é contagiosa: função assíncrona só é chamada de forma natural por outra assíncrona; chamar assíncrona de síncrona exige bloquear ou criar um ponto de entrada. Consequências: a cor sobe pela cadeia de chamadas; funções de ordem superior e interfaces precisam de variantes duplicadas; bibliotecas inteiras se bifurcam. Modelos com pilhas leves independentes (linhas de execução leves gerenciadas pelo runtime) eliminam a divisão, ao custo de runtime mais complexo e de outro conjunto de armadilhas (ver [04-modelos-de-concorrencia](./04-modelos-de-concorrencia.md)). Posição dominante: se a linguagem tem async/await, aceite a coloração e projete para ela ("assíncrono de ponta a ponta"); não tente escondê-la com bloqueio.

**Código de thread única ainda tem condição de corrida.** Em laço de eventos com uma só linha de execução, nada executa em paralelo, mas **cada ponto de suspensão é um ponto de intercalação**: entre o `await` e a retomada, qualquer outra tarefa pode rodar e alterar o estado. Logo, ler-modificar-escrever que atravessa um `await` perde atualizações, e verificar-depois-agir que atravessa um `await` age sobre premissa obsoleta:

```
// defeituoso: o valor lido antes da suspensão é usado depois dela
valor = await calcular_proximo(valor)   // lê 'valor', suspende, escreve 'valor'
```

Duas tarefas executando isso intercalam e uma atualização some. Regras: (a) trecho **sem** ponto de suspensão é atômico em relação às demais tarefas do mesmo laço, então estado compartilhado deve ser lido e escrito dentro de um trecho sem suspensão; (b) se a atualização precisa atravessar suspensão, use exclusão mútua **assíncrona** (a espera pelo lock suspende em vez de bloquear), confinamento a uma tarefa dona ou comparação-e-troca com repetição ([02-condicoes-de-corrida](./02-condicoes-de-corrida.md), [07-primitivas-de-sincronizacao](./07-primitivas-de-sincronizacao.md)). Não se pode suspender dentro de um lock comum de thread: o lock fica retido enquanto a tarefa está suspensa e quem tenta adquiri-lo bloqueia a linha de execução do laço, o que causa travamento total.

**Cancelamento cooperativo.** Cancelar é **pedir** que uma tarefa pare; a tarefa decide quando e como, em pontos de verificação. Não há morte forçada segura: interromper uma tarefa em ponto arbitrário deixaria locks retidos, arquivos abertos e invariantes quebradas. Mecanismos:

- **Disparado por evento (edge-triggered):** um sinal único levanta uma exceção de cancelamento na tarefa, no próximo ponto de suspensão. Simples, mas a limpeza que faz nova espera pode travar de novo, e o sinal pode ser engolido.
- **Disparado por nível (level-triggered):** o cancelamento é um **estado** do escopo ou token; depois de cancelado, toda espera bloqueante dentro dele falha imediatamente. Protege também a fase de limpeza e é a base dos escopos de cancelamento.
- **Token explícito:** objeto passado como parâmetro por todas as funções; funciona, mas depende de disciplina humana para repassá-lo e uma omissão silenciosa quebra a cadeia.
- **Escopo implícito:** o cancelamento é propriedade do bloco/escopo e se aplica a todas as esperas dentro dele, sem repasse manual.

Garantias que o código assíncrono precisa dar: (1) a espera cancelada **termina em tempo curto**; (2) a limpeza (`finally`/liberação de recurso) roda; (3) a limpeza que precisa esperar roda protegida contra novo cancelamento e com prazo próprio; (4) o cancelamento **propaga** (não é engolido nem convertido em falha comum); (5) a tarefa que decidiu terminar por cancelamento sinaliza o estado "cancelada", distinto de "concluída" e de "falhou". Trabalho puramente computacional sem pontos de suspensão não é cancelável: exige verificações explícitas periódicas ou execução em pool separado com fatias curtas.

**Prazo (deadline) × tempo limite relativo.** Tempo limite relativo (`timeout=5s`) aplicado por operação não compõe: o limite vale por chamada, e uma operação composta de várias chamadas pode durar a soma, ou indefinidamente se cada pedaço progride devagar (servidor que envia um byte a cada poucos segundos). **Prazo absoluto** (instante em que o resultado deixa de ser útil) repassa-se por camadas sem recalcular e dá um limite total garantido. Boa prática: o prazo é definido **uma vez**, na borda de quem sabe o orçamento, e as camadas internas consultam o tempo restante; prazo é caso particular de cancelamento (cancelar no instante T). Propagação de prazo **entre serviços** é assunto de [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/).

**Tarefa órfã e vazamento de tarefa.** Tarefa órfã é a que continua executando sem que nenhum código tenha a responsabilidade de esperá-la, cancelá-la ou observar seu erro. Consequências: (a) a função que a iniciou retorna "concluída" enquanto trabalho dela ainda corre (recursos fechados sob uma tarefa viva); (b) exceções são descartadas, às vezes com um aviso tardio no coletor de lixo; (c) o cancelamento do chamador não alcança a tarefa; (d) a tarefa pode ser **coletada** antes de terminar se o runtime guarda só referência fraca; (e) o processo não consegue desligar de forma ordenada; (f) tarefas acumulam sem limite sob carga (vazamento de memória e de conexões). A origem comum é a primitiva "dispare e esqueça": iniciar tarefa sem escopo que a contenha.

**Concorrência estruturada.** Princípio: **o tempo de vida de toda tarefa concorrente é limitado pelo bloco léxico (escopo) que a criou**. O escopo só termina quando todas as filhas terminaram; o fluxo de controle tem uma entrada e uma saída, como um `if` ou um laço, mesmo com concorrência por dentro. Regras do modelo:

1. Tarefas só nascem dentro de um escopo que as possui; não existe "iniciar solto".
2. O escopo não termina antes das filhas (pai espera filhas).
3. Erro não tratado em uma filha **cancela as irmãs**, espera-as terminarem e é **relançado no pai**; erros simultâneos são agregados.
4. Cancelar o pai cancela, recursivamente, todas as filhas; cancelamento nunca interrompe a limpeza.
5. Criar tarefa em escopo já encerrado é erro.
6. Tarefas de vida mais longa que uma chamada recebem o escopo dono **como parâmetro explícito** (o escopo é passado, a propriedade fica visível na assinatura), em vez de iniciar tarefas soltas escondidas.

Classes de defeito eliminadas: tarefa órfã e vazamento de tarefa; erro perdido em segundo plano; recurso fechado sob tarefa viva (a regra "o `with` fecha o recurso" volta a valer); cancelamento que não alcança parte do trabalho; encerramento desordenado; funções-caixa-preta que deixam trabalho rodando ao retornar (ao ler uma função, o retorno garante que tudo que ela iniciou acabou). Não elimina: condições de corrida em estado compartilhado, deadlock por locks, inanição de pool, bloqueio do laço de eventos.

**Limite de simultaneidade em leque.** Um leque (fan-out) inicia N chamadas concorrentes sobre uma coleção. Sem limite, N grande esgota conexões, descritores, memória, cota do serviço chamado e a capacidade do próprio laço; a falha típica aparece só em produção, quando N cresce. Mecanismos: **semáforo assíncrono** com K permissões (cada tarefa adquire antes de trabalhar); **grupo de tarefas com limite** (o `iniciar` bloqueia/suspende quando K estão ativas); **pool de K consumidores** lendo de uma fila; processamento em **lotes** de K (pior: espera pelo mais lento de cada lote). K vem do gargalo real: limite do recurso a jusante, não do número de núcleos. Ver [05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads](./05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads.md) para dimensionamento.

**Composição em paralelo e em sequência.**

- **Sequência:** aguardar cada passo antes do próximo; use quando há dependência de dado ou de ordem de efeito.
- **Paralelo, todos devem dar certo (join/all):** inicia filhas, espera todas; no primeiro erro cancela as demais (semântica estruturada). Variante que **continua apesar de falhas** e devolve sucesso/erro por item (ordem de entrada) é a escolha para lotes onde falha parcial é aceitável.
- **Corrida (race/any):** o primeiro a concluir vence; as perdedoras **devem ser canceladas** e esperadas, senão viram órfãs.
- **Tempo limite:** corrida entre a operação e um temporizador, melhor modelada como escopo com prazo.

**Propagação de contexto.** Dados que acompanham a cadeia lógica de execução (prazo, sinal de cancelamento, identificador de requisição, identidade do chamador, metadados de log) não podem ficar em variável de thread, pois a tarefa muda de linha de execução ao retomar. Devem viajar com a tarefa: parâmetro explícito, objeto de contexto herdado por filhas na criação, ou armazenamento local de tarefa que o runtime copia para as filhas. Regras de herança devem ser claras: filha **herda** prazo e cancelamento do pai; mutações feitas pela filha não vazam de volta ao pai. Contexto de **observabilidade** (propagação de rastros) tem dono em [observabilidade-e-operacao](../observabilidade-e-operacao/).

**Propagação de erros.** Três lugares onde falhas se perdem: tarefa sem dono (nunca observada); futuro descartado; combinador que devolve só o primeiro erro e abandona os outros. Em concorrência estruturada o erro sobe para o pai como numa pilha de chamadas. Regras de agregação: erro de filha cancela irmãs; cancelamentos causados por esse erro **não** são reportados como falha adicional; falhas simultâneas de várias filhas viram um erro composto (grupo de erros), e o código que trata precisa lidar com o composto, não só com o primeiro.

**Misturar síncrono com assíncrono.** Fronteiras são onde nascem os defeitos:

- **Bloquear à espera de resultado assíncrono** (esperar o futuro de forma síncrona): (a) **travamento**: se a retomada da corrotina precisa do mesmo contexto/linha de execução que está bloqueada esperando-a (laço de eventos de uma só thread, contexto de interface, contexto que admite um trecho por vez), ambos esperam um ao outro; (b) **inanição do pool**: threads do pool bloqueadas esperando tarefas que precisam de thread do mesmo pool, até esgotar; (c) **perda de ergonomia de erro**: erros chegam embrulhados num agregado; (d) **parada do laço**: uma tarefa que bloqueia congela todas as demais do mesmo laço.
- **Bloquear dentro de código assíncrono** (chamada bloqueante, E/S síncrona, dormir com a thread, lock comum prolongado, laço de CPU longo): congela o laço e dá a falsa impressão de que o código assíncrono é lento. Solução: variante assíncrona da operação, ou despachar o trecho bloqueante a um pool dedicado a trabalho bloqueante, com limite.
- **Disparar tarefa assíncrona de função síncrona sem esperar** ("dispare e esqueça") em contexto sem laço, ou em uma função de retorno vazio assíncrona cujo erro vai direto ao contexto global.
- **Ponto de entrada:** único lugar legítimo de bloqueio sobre código assíncrono é a borda do programa (o `main`), onde não há laço de eventos concorrente a ser travado; mesmo ali, prefira um único ponto de entrada assíncrono.
- **Retorno antecipado de síncrono:** uma função assíncrona roda de forma síncrona até a primeira suspensão real; pode completar sem nunca ceder. Não suponha que a chamada "volta imediatamente" nem que "cede o controle".

## Regras

1. **DEVE** iniciar toda tarefa concorrente dentro de um escopo que a possui (concorrência estruturada), e o escopo só deve terminar depois que todas as filhas terminarem. Porque: elimina tarefas órfãs, erros perdidos e recursos fechados sob tarefa viva.
2. **DEVE** propagar o erro de uma filha ao pai, cancelando as irmãs e esperando-as terminar antes de relançar. Porque: falha silenciosa em segundo plano é o defeito mais caro de diagnosticar.
3. **DEVE** tratar todo ponto de suspensão como ponto de intercalação e proteger estado compartilhado que atravessa suspensão (confinamento, lock assíncrono ou comparação-e-troca). Porque: código de thread única continua tendo condição de corrida.
4. **DEVE** liberar recursos em bloco de limpeza garantido (`finally`/escopo de recurso) e executar limpeza que espera sob proteção contra cancelamento e com prazo próprio. Porque: cancelamento interrompe no meio; sem limpeza vazam conexões, locks e arquivos.
5. **DEVE** deixar o cancelamento propagar: ao capturar o sinal de cancelamento para limpar, relançá-lo; nunca convertê-lo em erro comum nem engoli-lo. Porque: engolir cancelamento deixa o escopo pai esperando e quebra os tempos limite.
6. **DEVE** garantir pontos de verificação de cancelamento em laços de computação longos e em esperas próprias. Porque: cancelamento é cooperativo; sem verificação a tarefa ignora o pedido.
7. **DEVE** limitar a simultaneidade de qualquer leque cujo tamanho depende de dados de entrada, com limite derivado da capacidade do recurso a jusante. Porque: leque sem limite derruba o próprio processo ou o serviço chamado.
8. **DEVE** definir prazo absoluto na borda da operação e repassá-lo (ou o tempo restante) às camadas internas; toda espera por recurso externo **DEVE** estar sob um prazo. Porque: espera sem limite é defeito latente de travamento e tempos relativos por chamada não compõem.
9. **DEVE** cancelar e esperar as tarefas perdedoras de uma corrida e as irmãs de uma falha. Porque: perdedora não esperada vira órfã.
10. **DEVE** manter referência forte a toda tarefa iniciada fora de escopo estruturado (conjunto de tarefas vivas) e observar seu resultado. Porque: o runtime pode coletar tarefa referenciada apenas de forma fraca e o erro não observado se perde.
11. **DEVE** passar o escopo dono como parâmetro explícito quando uma função precisa iniciar tarefa que sobrevive à sua própria chamada. Porque: torna visível na assinatura que há trabalho de longa duração com dono definido.
12. **DEVERIA** propagar contexto (prazo, cancelamento, identidade, correlação) junto com a tarefa, por herança do escopo ou parâmetro explícito, e não por variável de thread. Porque: a tarefa troca de linha de execução a cada retomada.
13. **DEVERIA** adotar o estilo "assíncrono de ponta a ponta": a assincronia sobe até o ponto de entrada (manipulador de requisição, laço principal), sem pontes bloqueantes no meio. Porque: pontes bloqueantes são a origem de travamentos e inanição de pool.
14. **DEVERIA** devolver futuros/tarefas em vez de retorno vazio em toda função assíncrona; exceção só em manipuladores de evento cuja assinatura exige retorno vazio, e esses devem delegar a uma função que devolve a tarefa. Porque: sem objeto de resultado, o chamador não espera nem recebe o erro.
15. **DEVERIA** documentar, em cada API assíncrona, se o futuro é quente ou frio, se aceita cancelamento e em qual contexto/pool as continuações rodam. Porque: define quem é dono do tempo de vida e onde o código roda.
16. **DEVERIA** preferir paralelismo com semântica "todos ou nenhum" (cancela ao primeiro erro) por padrão e usar a variante tolerante a falhas parciais só quando o requisito for explícito. Porque: continuar trabalhando após uma falha que invalida o resultado desperdiça recursos.
17. **EVITAR** bloquear a linha de execução à espera de resultado assíncrono. Se for inevitável (fronteira com código síncrono legado), isolar em um único ponto, em linha de execução que não participa do laço, e documentar. Porque: travamento por contexto, inanição de pool e erros embrulhados.
18. **EVITAR** chamadas bloqueantes (E/S síncrona, dormir com a thread, lock prolongado, CPU pesada) dentro do laço de eventos; despachar a pool dedicado com limite. Porque: uma tarefa que bloqueia congela todas as outras do laço.
19. **EVITAR** blindar contra cancelamento (proteção/shield) fora de blocos de limpeza curtos. Porque: tarefa que não cancela anula prazos e desligamento ordenado.
20. **EVITAR** "dispare e esqueça" para trabalho cujo resultado ou falha importa; se for realmente desvinculado do chamador (auditoria, métrica), trate como job em background com fila e dono ([mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/)). Porque: trabalho sem dono não tem retry, observabilidade nem desligamento ordenado.
21. **EVITAR** agrupar o trabalho em lotes de tamanho fixo esperando cada lote inteiro; use janela deslizante (semáforo ou pool de consumidores). Porque: o lote espera pelo mais lento e desperdiça simultaneidade.
22. **EVITAR** retentativa de operação não idempotente ao cancelar ou estourar prazo sem verificar o efeito já produzido. Porque: cancelar do lado do chamador não desfaz o efeito no recurso remoto.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A linguagem oferece escopo/grupo de tarefas | Use-o para toda concorrência; trate "iniciar solto" como exceção revisada | Construa um escopo mínimo: conjunto de tarefas + espera no fim do bloco + cancelamento das irmãs ao primeiro erro |
| O trabalho precisa sobreviver à chamada | Receba o escopo dono por parâmetro, ou entregue a um componente de jobs em background com fila | Não inicie tarefa solta dentro de função de biblioteca |
| Preciso do resultado de N operações independentes | Leque com limite K, semântica todos-ou-nenhum | Se falha parcial é aceita, devolva resultado por item sem cancelar as demais |
| N é pequeno e fixo e o recurso a jusante aguenta | Leque sem limite explícito é aceitável | Limite com semáforo ou pool de K consumidores |
| Quero o primeiro resultado entre réplicas | Corrida, cancelando e esperando as perdedoras | Se a operação tem efeito colateral, não use corrida sem idempotência |
| Preciso de limite de tempo | Escopo com prazo absoluto definido na borda | Tempo relativo por operação só em chamada simples e isolada, nunca em operação composta |
| A tarefa executa laço de CPU longo | Pontos de verificação de cancelamento e cessão periódica; ou pool separado | Divida o trabalho em fatias curtas assíncronas |
| Preciso chamar código bloqueante de dentro do assíncrono | Pool dedicado a bloqueantes, com limite | Troque pela variante assíncrona da operação |
| Preciso chamar código assíncrono de síncrono legado | Crie um ponto de entrada único em linha de execução fora do laço; plano de migração para assíncrono de ponta a ponta | Nunca bloqueie dentro do laço de eventos ou de contexto de um trecho por vez |
| Estado compartilhado é lido antes e escrito depois de uma suspensão | Confine a uma tarefa dona, ou lock assíncrono, ou comparação-e-troca com repetição | Reestruture para ler e escrever sem suspensão no meio |
| A limpeza precisa de E/S | Proteja a limpeza do cancelamento, com prazo próprio | Se a limpeza pode falhar, registre e prossiga; não relance como erro novo mascarando o original |
| Cancelamento por evento é o único disponível | Verifique o cancelamento em todo loop e proteja a limpeza | Prefira escopo com cancelamento por nível quando disponível |
| Preciso de ordem entre efeitos | Sequencie com espera ou serialize por fila/lock assíncrono | Não presuma ordem de conclusão entre tarefas independentes |
| Concorrência sem pontos de suspensão explícitos (pilhas leves gerenciadas) | Trate cada chamada potencialmente bloqueante como ponto de intercalação | Documente quais chamadas podem ceder |

> Nota (posição minoritária): defende-se que a coloração de funções é custo aceitável e até desejável, pois torna **visíveis** no código os pontos de suspensão (ponto de intercalação e de cancelamento) e a presença de E/S; o modelo de pilhas leves esconde essa informação. A posição dominante entre quem projeta linguagens para concorrência estruturada é aceitar a coloração e explorar a visibilidade que ela dá, o que é a base deste tópico.

> Nota (posição minoritária): parte da literatura trata o cancelamento por evento (sinal único) como suficiente e mais simples que o por nível. A posição dominante para sistemas que precisam de limpeza com E/S é o cancelamento por nível (escopos), porque a limpeza refaz esperas que o sinal único não protege.

> Nota (posição minoritária): alguns autores recomendam sempre repassar token de cancelamento explicitamente, para que o código seja legível sem conhecer regras do escopo. A prática dominante em linguagens com escopos é o cancelamento implícito do escopo, usando o token explícito nas bordas de bibliotecas e entre limites de processo.

## Checklist

**Ao planejar**

- [ ] Mapeei cada ponto onde se inicia trabalho concorrente e defini o escopo dono de cada tarefa.
- [ ] Defini o prazo total da operação na borda e como ele chega às camadas internas.
- [ ] Defini o limite de simultaneidade de cada leque a partir da capacidade do recurso a jusante.
- [ ] Decidi, para cada falha de filha, a política: cancelar irmãs (padrão) ou tolerar falha parcial.
- [ ] Identifiquei estado compartilhado que atravessa pontos de suspensão e escolhi a proteção.
- [ ] Listei as fronteiras síncrono/assíncrono e escolhi a estratégia de cada uma (subir a assincronia, pool dedicado, ponto de entrada único).
- [ ] Defini a ordem de desligamento: parar de aceitar trabalho, cancelar escopo raiz, esperar limpeza com prazo.
- [ ] Defini o que viaja no contexto da tarefa (prazo, cancelamento, identidade, correlação) e como é herdado.
- [ ] Para trabalho que sobrevive à requisição, decidi se é job em background com fila e dono.

**Ao revisar**

- [ ] Nenhuma tarefa é iniciada sem escopo; não há "dispare e esqueça" com resultado relevante.
- [ ] Toda tarefa iniciada fora de escopo estruturado tem referência forte e resultado observado.
- [ ] Nenhuma função assíncrona devolve retorno vazio fora de manipulador de evento.
- [ ] Nenhuma chamada bloqueante dentro do código assíncrono; nenhuma espera síncrona por resultado assíncrono fora do ponto de entrada.
- [ ] O sinal de cancelamento é relançado após a limpeza; nenhum bloco captura "qualquer erro" e engole o cancelamento.
- [ ] Laços longos têm pontos de verificação de cancelamento.
- [ ] Toda espera por recurso externo está sob prazo.
- [ ] Leques têm limite; o limite não depende do tamanho da entrada.
- [ ] Perdedoras de corrida e irmãs de falha são canceladas e esperadas.
- [ ] Leituras seguidas de escrita de estado compartilhado não atravessam suspensão sem proteção.
- [ ] Nenhum lock de thread comum é mantido através de uma suspensão.
- [ ] Erros simultâneos de várias filhas são agregados e tratados; nenhum é descartado.
- [ ] A limpeza que espera está protegida contra novo cancelamento e tem prazo próprio.
- [ ] Testes cobrem: cancelamento no meio, falha de uma filha, estouro de prazo, leque acima do limite e desligamento.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Função retorna "sucesso" mas trabalho continua rodando depois; logs de tarefa aparecem após a resposta | Iniciar a tarefa em escopo que a função espera; ou entregar a job em background com dono |
| Aviso de erro nunca observado/"exceção não recuperada" em log tardio, ou erro some sem rastro | Escopo estruturado; observar o resultado de todo futuro; agregar erros |
| Tarefa "fire-and-forget" some antes de terminar | Manter referência forte em conjunto de tarefas vivas e remover ao concluir; preferir escopo |
| Serviço trava por completo sob carga com poucas threads em uso | Procurar espera síncrona por resultado assíncrono; subir a assincronia até a borda |
| Travamento só em ambiente com laço de uma thread ou contexto de um trecho por vez, funciona em teste de console | Remover a ponte bloqueante; não depender do contexto de captura como solução permanente |
| Latência de todas as requisições sobe quando uma chamada específica é lenta | Chamada bloqueante dentro do laço de eventos; mover para variante assíncrona ou pool dedicado |
| Pool de threads esgotado, tarefas aguardando tarefas | Separar pools (bloqueantes × assíncronos), limitar, eliminar espera síncrona aninhada |
| Contador/saldo/cache perde atualizações apesar de "thread única" | Ler-modificar-escrever atravessa suspensão; proteger com lock assíncrono, confinar ou comparação-e-troca |
| Processo não encerra ou encerra com perda de trabalho | Escopo raiz com cancelamento e espera da limpeza; ordem de desligamento definida |
| Captura de "qualquer exceção" que engole cancelamento; tempo limite que "não funciona" | Relançar cancelamento; tratar cancelamento separado de falha |
| Cancelamento "não pega": tarefa continua processando | Laço sem pontos de verificação ou chamada bloqueante; inserir verificação ou usar fatias |
| Limpeza trava ao ser cancelada (fechamento de conexão espera para sempre) | Proteger a limpeza do cancelamento e dar-lhe prazo próprio; ou usar cancelamento por nível |
| Leque cria milhares de tarefas, esgota conexões ou estoura cota do serviço chamado | Semáforo/pool de K consumidores; janela deslizante |
| Lotes de tamanho K com cauda ociosa | Janela deslizante em vez de lote |
| Timeout por chamada, mas a operação composta passa de minutos | Prazo absoluto único na borda |
| Corrida entre réplicas deixa requisições perdedoras em andamento | Cancelar e esperar as perdedoras; exigir idempotência |
| Função de retorno vazio assíncrona cujo erro derruba o processo | Devolver tarefa; manipulador de evento apenas delega e trata erro |
| Contexto (usuário, correlação) "some" depois de um `await` | Propagar por escopo/parâmetro explícito; não usar variável de thread |
| Retentativa duplica efeito após timeout | Chave de idempotência; verificar efeito antes de repetir |
| Futuro frio nunca roda (ou quente roda sem dono) | Documentar o estilo; aguardar ou agendar explicitamente |

## Exemplo agnóstico

Pseudocódigo de um leque estruturado com limite, prazo e propagação de erro. Notação: `escopo` é um bloco que possui as tarefas filhas; `iniciar` cria filha; `cancelar_escopo` pede cancelamento de nível.

```
funcao buscar_todos(ids, prazo_total):
    // 1. o prazo é um escopo: ao estourar, cancela tudo dentro dele
    com escopo_com_prazo(prazo_total):
        semaforo = novo_semaforo(K)            // limite de simultaneidade
        resultados = mapa_vazio()

        // 2. grupo estruturado: só termina quando todas as filhas terminam
        com grupo_de_tarefas() como g:
            para cada id em ids:
                g.iniciar(buscar_um(id, semaforo, resultados))
        // 3. ao sair do bloco:
        //    - sucesso: todas terminaram
        //    - falha de uma filha: irmãs foram canceladas e esperadas,
        //      e o erro (ou grupo de erros) é relançado aqui
        retornar resultados

funcao buscar_um(id, semaforo, resultados):
    esperar semaforo.adquirir()                // suspende, não bloqueia a thread
    tente:
        valor = esperar cliente.buscar(id)     // ponto de suspensão e de cancelamento
        resultados[id] = valor                 // escrita fora de suspensão; mapa só escrito por filhas, cada uma chave distinta
    finalmente:
        semaforo.liberar()                     // roda também no cancelamento

// Cancelamento com limpeza que espera: protegida e com prazo próprio
funcao processar(conexao):
    tente:
        esperar trabalho_longo(conexao)
    finalmente:
        com protecao_contra_cancelamento(), prazo(5 segundos):
            esperar conexao.fechar_com_aviso()

// Corrida estruturada: o primeiro vence, o resto é cancelado e esperado
funcao primeiro_de(replicas):
    com grupo_de_tarefas() como g:
        para cada r em replicas:
            g.iniciar(consultar_e_resolver(r, g))   // ao ter resultado, chama g.cancelar_escopo()
    retornar g.resultado
```

Contraexemplo (a evitar):

```
funcao buscar_todos_ruim(ids):
    para cada id em ids:
        iniciar_solto(buscar_um(id))    // sem escopo, sem limite, sem dono
    retornar                             // retorna antes de terminar; erros somem
```

Leitura-escrita atravessando suspensão, versão corrigida com exclusão mútua assíncrona:

```
trava = nova_trava_assincrona()
valor = 0

funcao atualizar():
    esperar trava.adquirir()               // a espera suspende; não retém a thread
    tente:
        valor = esperar calcular_proximo(valor)   // lê e escreve sob a mesma trava
    finalmente:
        trava.liberar()
```

## Referências

**Livros**

- Rust Project (async-book), *Asynchronous Programming in Rust*, capítulos introdutórios e guia — https://rust-lang.github.io/async-book/ — embasa: futuros preguiçosos (a função assíncrona nada faz até ser aguardada), cessão explícita em pontos de espera, I/O bloqueante em código assíncrono como má ideia, construções de junção/seleção, limitação de simultaneidade e dificuldades abertas (fluxos assíncronos, destruição assíncrona).
- Rust Project (async-book), *Asynchronous Programming in Rust*, capítulo sobre futuros — https://rust-lang.github.io/async-book/part-guide/futures.html — embasa: "descartar = cancelar" para futuros e tarefas (cancelamento por abandono); página ainda em esboço.
- Stephen Cleary, *Concurrency in C# Cookbook* (cap. Cancelamento; capítulos de async e paralelismo) — (não aberto: citado por conhecimento consolidado; o texto do capítulo não pôde ser lido e o acesso à página da editora retornou 403) — embasa: cancelamento é cooperativo (pode ser solicitado, não imposto) e o padrão de repasse de token; regra confirmada pelas fontes abertas de Smith e do guia oficial de .NET abaixo.

**Artigos/papers**

- Nathaniel J. Smith, *Notes on structured concurrency, or: Go statement considered harmful* (2018) — https://vorpus.org/blog/notes-on-structured-concurrency-or-go-statement-considered-harmful/ — embasa: "go" como goto, escopo (nursery) que possui as tarefas, garantias de tempo de vida, propagação de erro com cancelamento das irmãs, cancelamento que respeita a limpeza, escape pelo escopo passado como parâmetro.
- Nathaniel J. Smith, *Timeouts and cancellation for humans* — https://vorpus.org/blog/timeouts-and-cancellation-for-humans/ — embasa: prazo absoluto × timeout por chamada, cancelamento por evento × por nível, escopos de cancelamento, limpeza, laços de CPU sem pontos de cancelamento, tarefas de fundo que escapam ao cancelamento.
- Bob Nystrom, *What Color is Your Function?* (2015) — https://journal.stuffwithstuff.com/2015/02/01/what-color-is-your-function/ — embasa: coloração de funções, propagação da cor pela cadeia de chamadas, comparação entre callbacks, promessas, async/await e pilhas leves.
- Stephen Cleary, *Async/Await: Best Practices in Asynchronous Programming* (MSDN Magazine, 2013) — https://learn.microsoft.com/en-us/archive/msdn-magazine/2013/march/async-await-best-practices-in-asynchronous-programming — embasa: evitar retorno vazio assíncrono, assíncrono de ponta a ponta, travamento ao bloquear em código assíncrono, erros agregados ao bloquear, bloqueio dentro de código assíncrono, e condição de corrida em estado que atravessa `await` (exclusão mútua assíncrona).
- Barbara Liskov e Liuba Shrira, *Promises: Linguistic Support for Efficient Asynchronous Procedure Calls in Distributed Systems* (1988) — (não aberto: acesso a páginas do paper retornou 403/404; citado por conhecimento consolidado) — embasa: origem do conceito de promessa/futuro como resultado pendente.

**Blogs**

- Roman Elizarov, *Structured Concurrency* (Hydra 2019, slides) — https://speakerdeck.com/elizarov/structured-concurrency — embasa: origem do conceito em bibliotecas de corrotinas, vazamento de tarefas, escopo que espera filhas e propaga exceções, analogia com a programação estruturada, equivalentes em outros ecossistemas, eliminação de escopo global.

**Sites/guias de referência**

- Documentação oficial de corrotinas, *Coroutines basics* — https://kotlinlang.org/docs/coroutines-basics.html — embasa: árvore pai-filho, escopo que só termina quando as filhas terminam, cancelamento recursivo, criação de tarefas apenas em escopo.
- Documentação oficial de tarefas assíncronas, *Coroutines and Tasks* — https://docs.python.org/3/library/asyncio-task.html — embasa: grupo de tarefas com agregação de erros e cancelamento das irmãs, cancelamento como exceção não capturada por engano, prazo como escopo, referência fraca a tarefas e risco de coleta, proteção contra cancelamento, combinador que não cancela as demais ao primeiro erro, despacho de bloqueantes a outra linha de execução, avisos sobre corrotina não aguardada.
- Documentação oficial do padrão assíncrono baseado em tarefas, *Task-based Asynchronous Pattern (TAP)* — https://learn.microsoft.com/en-us/dotnet/standard/asynchronous-programming-patterns/task-based-asynchronous-pattern-tap — embasa: cancelamento opcional e cooperativo, estado "cancelada" distinto de falha/concluída, exceções atribuídas ao resultado, tarefas quentes × frias, `async` não implica outra thread.
- Documentação do pacote de grupo de erros de Go (`errgroup`) — https://pkg.go.dev/golang.org/x/sync/errgroup — embasa: grupo com contexto cancelado no primeiro erro, espera de todas as funções, primeiro erro devolvido, limite de goroutines ativas e tentativa sem bloqueio.
