---
assunto: concorrencia-e-estado
topico: fundamentos-de-concorrencia-e-estado-compartilhado
resumo: "Vocabulário e modelo mental do assunto: concorrência × paralelismo, estado mutável compartilhado, atomicidade, invariantes compostas, seção crítica, segurança × progresso, thread safety e as três saídas (não compartilhar, não mutar, sincronizar)."
quando_ler: "ao projetar qualquer componente que será acessado por mais de uma linha de execução, requisição ou processo, ou ao revisar código com estado mutável compartilhado"
relacionados: [concorrencia-e-estado/02-condicoes-de-corrida, concorrencia-e-estado/03-modelo-de-memoria-e-visibilidade, concorrencia-e-estado/04-modelos-de-concorrencia, concorrencia-e-estado/07-primitivas-de-sincronizacao, concorrencia-e-estado/08-deadlock-livelock-e-starvation, concorrencia-e-estado/10-confinamento-imutabilidade-e-estruturas-concorrentes, concorrencia-e-estado/16-antipadroes-e-criterios-de-escolha-em-concorrencia, sistemas-distribuidos-e-consistencia, escalabilidade-e-performance]
---
# Fundamentos de concorrência e estado compartilhado

## Conceitos

**Concorrência × paralelismo.** Concorrência é uma propriedade de estrutura: várias computações estão em andamento em intervalos de tempo que se sobrepõem, compostas de partes que executam de forma independente. Paralelismo é uma propriedade de execução: várias computações rodam no mesmo instante físico, o que exige mais de uma unidade de processamento. Um sistema pode ser concorrente sem paralelismo (um único núcleo alternando tarefas), paralelo sem concorrência de aplicação (um laço dividido em fatias idênticas e independentes) ou ambos. Consequência de projeto: o objetivo do paralelismo é throughput de cálculo; o objetivo da concorrência é lidar com muitas coisas ao mesmo tempo (muitos clientes, E/S sobreposta, eventos independentes). Os defeitos descritos neste assunto decorrem da concorrência, não do paralelismo: um programa concorrente em um único núcleo ainda sofre intercalação em pontos imprevisíveis. Rodar em um só núcleo não torna o código correto, apenas esconde defeitos que aparecem quando o escalonamento ou o hardware mudam.

**Fontes de concorrência numa aplicação.** Threads de um mesmo processo; várias requisições atendidas ao mesmo tempo; tarefas assíncronas intercaladas em um laço de eventos (concorrência sem paralelismo, mas com intercalação em pontos de suspensão); processos distintos sobre o mesmo arquivo ou banco; várias instâncias da mesma aplicação; tarefas agendadas e consumidores de fila; o próprio usuário com duas abas abertas. O modelo mental vale para todas: sempre que duas sequências de passos podem ter seus passos intercalados e ambas tocam o mesmo estado, existe um problema de concorrência.

**Indeterminismo.** Um programa concorrente tem muitas intercalações possíveis dos passos de suas linhas de execução. Se o resultado depende de qual intercalação ocorre, o programa é indeterminado: a saída varia de execução para execução. Cada intercalação é uma execução legítima do ponto de vista da linguagem e do hardware; não há "execução normal". O trabalho do projetista é garantir que **toda** intercalação possível produza um resultado aceitável, não apenas as que aparecem em teste.

**Estado mutável compartilhado.** O ingrediente comum de quase todos os defeitos de concorrência é a conjunção de três fatores: (1) o estado é **compartilhado** entre linhas de execução, (2) é **mutável** e (3) a mudança acontece **sem coordenação**. Remover qualquer um dos três elimina a classe de defeito. Estado que só uma linha de execução enxerga não corre risco; estado imutável pode ser lido por todos sem coordenação; estado mutável e compartilhado exige que todo acesso siga uma política de sincronização. Daí as três saídas clássicas:

| Saída | Idéia | Custo típico |
|---|---|---|
| Não compartilhar | Cada linha de execução tem sua cópia ou seu dono exclusivo (confinamento, propriedade única, troca de mensagens) | Cópias, comunicação, divisão do trabalho |
| Não mutar | Dados imutáveis; mudança produz um novo valor publicado de forma segura | Alocação, necessidade de trocar a referência de forma atômica |
| Sincronizar | Acesso mutável coordenado por exclusão mútua, operações atômicas ou transações | Contenção, risco de deadlock, raciocínio mais difícil |

Preferir, nesta ordem, as saídas que removem o problema (não compartilhar, não mutar) às que o administram (sincronizar). Detalhes em [10-confinamento-imutabilidade-e-estruturas-concorrentes](./10-confinamento-imutabilidade-e-estruturas-concorrentes.md) e [07-primitivas-de-sincronizacao](./07-primitivas-de-sincronizacao.md).

**Atomicidade.** Uma operação é atômica, em relação a outras operações sobre o mesmo estado, se qualquer outra operação a vê como se tivesse ocorrido por inteiro ou não tivesse ocorrido, sem estados intermediários observáveis. Atomicidade é sempre relativa: define-se "atômico em relação a quê". Uma sequência de passos individualmente atômicos não é atômica como conjunto. Duas famílias de ações compostas exigem atenção especial:

- **Ler-modificar-escrever**: `x = x + 1` são três passos (ler, calcular, escrever); duas linhas de execução podem ler o mesmo valor e uma atualização se perde.
- **Verificar-depois-agir**: `se não existe(k) então criar(k)`; entre a verificação e a ação, outra linha de execução pode ter alterado a premissa.

Ambas são **ações compostas** e devem ser executadas como unidade atômica para que o componente seja correto.

**Invariante composta.** Invariante é uma condição que deve valer sempre que o estado é observado fora de uma operação em andamento. Invariante simples envolve uma variável (saldo ≥ 0). Invariante composta envolve duas ou mais (total = soma dos itens; mínimo ≤ máximo; índice consistente com a coleção). Atomicidade por variável não protege invariante composta: cada escrita individual pode ser atômica e ainda assim o par ser observado pela metade. Regra de ouro: todas as variáveis que participam de uma mesma invariante devem ser protegidas pela **mesma** política (o mesmo lock, a mesma transação, o mesmo dono) e atualizadas dentro de uma única seção atômica.

**Seção crítica e exclusão mútua.** Seção crítica é o trecho de código que acessa um recurso compartilhado e não pode ser executado concorrentemente por mais de uma linha de execução. Exclusão mútua é a propriedade que garante que, se uma linha está dentro da seção crítica, as demais são impedidas de entrar. A seção crítica deve ser definida a partir da **invariante** a proteger, não a partir do código: ela cobre do primeiro acesso que depende da premissa até o último que restabelece a invariante.

**Condição de corrida e corrida de dados.** Condição de corrida: o resultado depende da temporização relativa das linhas de execução. Corrida de dados (caso particular, em nível de memória): dois acessos à mesma posição, ao menos um de escrita, sem ordenação definida entre eles. Nem toda condição de corrida é corrida de dados (duas operações atômicas na ordem errada ainda formam uma corrida lógica), e nem toda corrida de dados é percebida como defeito em um dado hardware. Tratamento em [02-condicoes-de-corrida](./02-condicoes-de-corrida.md) e [03-modelo-de-memoria-e-visibilidade](./03-modelo-de-memoria-e-visibilidade.md).

**Os três requisitos de um acesso correto: atomicidade, visibilidade e ordenação.**

- *Atomicidade*: nenhuma outra linha de execução observa ou intercala-se no meio de uma ação composta.
- *Visibilidade*: o que uma linha escreve torna-se observável para as outras em algum momento previsível. Sem sincronização, caches e otimizações do compilador podem manter uma escrita invisível por tempo indefinido.
- *Ordenação*: as escritas de uma linha são observadas pelas outras na ordem esperada. Compiladores e processadores reordenam instruções desde que a execução de uma única linha pareça igual; outras linhas podem observar a reordenação.
Um mecanismo de sincronização correto fornece os três juntos. Um mecanismo que fornece só um deles (por exemplo, só visibilidade) não protege uma ação composta.

**Segurança (safety) × progresso (liveness).** Propriedade de segurança afirma que "nada de ruim acontece": a violação ocorre em um ponto identificável da execução e não pode ser desfeita depois (duas linhas dentro da seção crítica ao mesmo tempo, invariante violada, deadlock já instalado). Propriedade de progresso afirma que "algo de bom eventualmente acontece": nenhum prefixo finito da execução a viola, pois sempre pode ser estendido para satisfazê-la (toda requisição de entrada na seção crítica é eventualmente atendida, a operação termina). Impor um prazo explícito transforma progresso em segurança (violação em instante definido). Qualquer propriedade pode ser decomposta em uma parte de segurança e uma de progresso. As duas se verificam de formas diferentes: segurança por invariantes ("isto vale em todo estado alcançável"); progresso por argumentos de avanço ("isto sempre aproxima de terminar") e hipóteses de justiça do escalonador. O desenho típico tem tensão entre elas: sincronização excessiva garante segurança e ameaça progresso (deadlock, starvation); sincronização insuficiente preserva progresso e perde segurança. Ver [08-deadlock-livelock-e-starvation](./08-deadlock-livelock-e-starvation.md).

**Thread safety e seus graus.** Um componente é *thread-safe* se, quando acessado por várias linhas de execução, **continua correto** (cumpre sua especificação e suas invariantes) independentemente do escalonamento e da intercalação, **sem coordenação adicional do chamador**. Correção é medida contra a especificação; sem especificação não há como afirmar thread safety. Níveis práticos, do mais forte ao mais fraco:

| Grau | Significado | Exemplo genérico |
|---|---|---|
| Imutável | Estado não muda após a construção; seguro sem coordenação | Valor de dinheiro, configuração carregada uma vez |
| Incondicionalmente seguro | Sincroniza internamente; o chamador usa sem cuidado | Mapa concorrente, contador atômico |
| Condicionalmente seguro | Operações individuais são seguras; sequências de chamadas exigem lock externo do chamador | Coleção sincronizada: iterar exige travar a coleção inteira |
| Não seguro | O chamador deve sincronizar todo acesso | Coleção comum, objeto de uso local |
| Hostil | Inseguro mesmo com sincronização externa, por estado global escondido | Rotina que altera configuração global do processo |

Componente sem estado (cálculo que depende só dos argumentos) é seguro por construção. Compor componentes individualmente seguros **não** garante um composto seguro: o composto tem invariantes próprias que cruzam os componentes (ver ações compostas acima).

**Política de sincronização.** Declaração explícita de: quais variáveis formam o estado mutável do componente; qual invariante liga cada grupo de variáveis; qual mecanismo protege cada grupo (qual lock, qual dono, qual transação); como o objeto é publicado e quem pode mantê-lo. Documentar a política é parte do contrato do componente: é o que permite ao próximo mantenedor alterá-lo sem quebrá-lo.

**Onde o estado de uma aplicação vive.** Cada local tem regras próprias de concorrência:

| Local | Quem acessa | Mecanismo disponível | Risco típico |
|---|---|---|---|
| Memória do processo (variáveis, objetos, caches locais) | Linhas de execução e tarefas do mesmo processo | Locks, atômicos, confinamento, imutabilidade | Corrida de dados, visibilidade, deadlock |
| Armazenamento externo (banco, arquivo, cache distribuído) | Todas as instâncias, jobs e ferramentas | Transações, versionamento, travas do armazenamento | Atualização perdida, leitura obsoleta, anomalias de isolamento |
| Cliente (navegador, aplicativo, cookie, estado local) | O usuário, em várias abas ou dispositivos | Token de versão no servidor, idempotência | Escrita sobre estado velho, repetição de requisição |

Lock em memória protege só **um processo**. Com duas instâncias da aplicação, a mesma regra precisa de coordenação no armazenamento compartilhado ou em um mecanismo distribuído ([11](./11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md), [12](./12-locks-distribuidos-leases-e-fencing-tokens.md), [13](./13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao.md)). Consistência entre réplicas e nós é tema de [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/). Serviços sem estado e externalização de estado como técnica de escala são tema de [escalabilidade-e-performance](../escalabilidade-e-performance/); aqui interessa apenas que mover estado para fora do processo troca o problema de memória compartilhada pelo problema de armazenamento compartilhado, não o elimina.

**Mapa do assunto.** Condições de corrida (02), memória e visibilidade (03), modelos de concorrência (04), E/S e pools (05), assíncrono e estruturada (06), primitivas (07), deadlock/livelock/starvation (08), atômicos e sem bloqueio (09), confinamento, imutabilidade e estruturas concorrentes (10), controle otimista e pessimista (11), locks distribuídos (12), execução exclusiva e líder (13), máquinas de estado (14), diagnóstico (15), antipadrões e critérios (16).

## Regras

1. **DEVE** identificar, antes de escrever código, todo estado mutável alcançável por mais de uma linha de execução, requisição ou instância. Porque: sem esse inventário não há como saber onde a política de sincronização é necessária.
2. **DEVE** escrever as invariantes do componente (inclusive as compostas) e associar cada uma a um único mecanismo de proteção. Porque: invariante sem dono é violada por quem não sabia dela.
3. **DEVE** proteger **todos** os acessos (leituras e escritas) a uma mesma variável com o mesmo mecanismo. Porque: proteger só as escritas deixa leituras vendo estado parcial ou obsoleto.
4. **DEVE** tratar ler-modificar-escrever e verificar-depois-agir como ações compostas e executá-las como unidade atômica. Porque: cada passo isolado ser atômico não torna a sequência atômica.
5. **DEVE** atualizar dentro da mesma seção atômica todas as variáveis ligadas por uma invariante composta. Porque: o observador não pode ver o par pela metade.
6. **DEVE** documentar a política de sincronização de todo componente que tenha estado mutável e seja acessível por mais de uma linha de execução (quais variáveis, qual proteção, qual invariante, como é publicado). Porque: é a única forma de manter a correção após mudanças.
7. **DEVE** declarar o grau de thread safety do componente (imutável, seguro, condicionalmente seguro, não seguro) em sua documentação pública. Porque: o chamador precisa saber se deve adicionar coordenação.
8. **DEVE** considerar concorrência desde o projeto quando o componente for compartilhado, mesmo que "hoje só haja uma instância ou um núcleo". Porque: reforçar a segurança depois de o código estar espalhado é mais caro e propenso a erro do que projetá-la desde o início.
9. **DEVERIA** aplicar, nesta ordem, as saídas: não compartilhar, não mutar, sincronizar. Porque: cada uma remove mais superfície de defeito que a seguinte.
10. **DEVERIA** manter seções críticas curtas e sem chamadas bloqueantes (E/S, rede, código desconhecido de terceiros). Porque: seções longas viram gargalo e aumentam o risco de deadlock.
11. **DEVERIA** raciocinar sobre correção em termos de invariantes (segurança) e de avanço (progresso) separadamente. Porque: confundir as duas esconde, por exemplo, um sistema "seguro" que nunca avança.
12. **DEVERIA** preferir tipos e estruturas já projetados para uso concorrente a combinar à mão componentes individualmente seguros. Porque: a composição cria invariantes novas que ninguém protege.
13. **EVITAR** compartilhar estado mutável entre linhas de execução quando uma cópia, uma mensagem ou um valor imutável resolve. Porque: todo estado compartilhado mutável é custo permanente de raciocínio e de revisão.
14. **EVITAR** depender de testes que passam "na maioria das vezes" como prova de correção. Porque: o resultado depende da intercalação; a ausência de falha observada não prova ausência de intercalação perigosa.
15. **EVITAR** assumir que um componente é seguro por ser feito de partes seguras, ou por rodar num único núcleo ou num único processo. Porque: segurança do composto, do escalonamento e do número de instâncias é propriedade do projeto, não herdada.
16. **EVITAR** chamar código externo (callbacks, ouvintes, plugins) enquanto se mantém um lock. Porque: não se controla o que ele fará, inclusive adquirir outros locks, o que cria ciclos de espera.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O dado pode ser privado de uma linha de execução, requisição ou tarefa | Confinar (variável local, dono único, cópia); sem sincronização | Passar para a próxima linha |
| O dado é compartilhado e raramente muda | Torná-lo imutável e publicar a nova versão trocando a referência de forma atômica | Passar para a próxima linha |
| Compartilhado e mutável, com invariante de uma só variável e operação simples | Operação atômica de hardware ou estrutura concorrente pronta | Passar para a próxima linha |
| Compartilhado e mutável, com invariante composta ou ação composta | Exclusão mútua única sobre todas as variáveis da invariante (ou transação) | Redesenhar para reduzir o conjunto de variáveis ligadas |
| O estado vive em armazenamento externo e há várias instâncias | Coordenação no armazenamento (transação, versionamento) e não em lock de memória | Lock local só é suficiente se houver garantidamente uma instância |
| O componente é usado por chamadores que compõem chamadas (verificar-depois-agir de fora) | Oferecer operação composta atômica na própria API | Documentar que o chamador deve travar externamente |
| Há necessidade de throughput de cálculo em dados independentes | Paralelismo por divisão de dados, sem estado compartilhado | Concorrência de estrutura e sincronização mínima |
| O problema é lidar com muitas tarefas aguardando E/S | Concorrência (não necessariamente paralelismo); ver 05 e 06 | Considerar paralelismo só se o gargalo for CPU |

> Nota (posição minoritária): Edward A. Lee argumenta que threads com sincronização "podada" são um modelo inerentemente indeterminado e que o correto seria partir de componentes determinísticos e composáveis, introduzindo indeterminismo explicitamente só onde necessário. A posição dominante na prática, adotada aqui, é que sincronização disciplinada (com política documentada) é viável e necessária, mas que **reduzir** estado compartilhado mutável antes de sincronizar é a diretriz consistente com a crítica dele.

> Nota (terminologia): "condição de corrida" e "corrida de dados" são usados de formas diferentes por autores diferentes. Aqui: corrida de dados é o caso de acessos sem ordenação à mesma posição de memória, com ao menos uma escrita; condição de corrida é o gênero (resultado dependente de temporização), inclusive em nível lógico sem corrida de dados.

## Checklist

**Ao planejar**

- [ ] Listei todo estado mutável e quem pode acessá-lo (linhas de execução, requisições, instâncias, jobs, cliente).
- [ ] Para cada grupo de variáveis, escrevi a invariante (inclusive compostas).
- [ ] Tentei primeiro confinar, depois tornar imutável, e só então sincronizar.
- [ ] Defini onde cada pedaço de estado vive (processo, armazenamento externo, cliente) e qual mecanismo o protege lá.
- [ ] Defini a política de sincronização e o grau de thread safety do componente.
- [ ] Identifiquei ações compostas (ler-modificar-escrever, verificar-depois-agir) e como serão atômicas.
- [ ] Defini propriedades de segurança e de progresso esperadas (o que nunca pode acontecer; o que sempre deve acontecer).

**Ao revisar**

- [ ] Todo acesso (leitura e escrita) a uma variável compartilhada passa pelo mesmo mecanismo.
- [ ] Nenhuma invariante composta é atualizada em passos separados e visíveis.
- [ ] Nenhuma verificação é seguida de ação sem que a premissa seja garantida até o fim da ação.
- [ ] Seções críticas são curtas e não chamam código externo nem fazem E/S bloqueante.
- [ ] A política de sincronização e o grau de thread safety estão documentados junto ao componente.
- [ ] O código não depende de ter uma só instância, um só núcleo ou um só processo sem declarar isso.
- [ ] Os testes não dependem de sorte de escalonamento para passar.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Contador, saldo ou estoque perde atualizações sob carga | Tratar como ler-modificar-escrever: operação atômica ou seção crítica sobre todo o ciclo |
| Código `se não existe então cria` gera duplicatas ocasionais | Operação atômica "criar se ausente" ou restrição de unicidade no armazenamento |
| Leitura vê dois campos relacionados inconsistentes entre si | Proteger os dois campos com o mesmo mecanismo e atualizá-los juntos; ou trocar por valor imutável único |
| Só as escritas travam; as leituras "são só leitura" | Leituras usam o mesmo mecanismo |
| Cada operação de uma coleção é segura, mas o composto (verificar, depois inserir) falha | Oferecer operação composta atômica ou travar externamente toda a sequência |
| "Funciona na minha máquina" e quebra com mais núcleos, mais carga ou mais instâncias | Revisar suposições de escalonamento e número de instâncias; o defeito já existia |
| Lock em memória usado para coordenar várias instâncias | Coordenar no armazenamento compartilhado (ver 11 a 13) |
| Variável global mutável acessada de qualquer parte | Confinar, injetar como dependência com dono definido ou tornar imutável |
| Tudo sob um único lock gigante, "para garantir" | Dividir por invariante; manter exclusão mútua só onde há invariante comum |
| Callback ou ouvinte chamado dentro de uma seção crítica; travamentos esporádicos | Copiar o necessário, soltar o lock e só então chamar o externo |
| Sistema nunca entra em estado inválido, mas requisições ficam pendentes | Problema de progresso: investigar deadlock, starvation, justiça (08) |
| Sincronização adicionada "até o teste parar de falhar" | Voltar à invariante: definir o que protege o quê, e remover a sincronização sem dono |

## Exemplo agnóstico

Transferência entre contas, em pseudocódigo. Invariante composta: `saldo(A) + saldo(B)` não muda numa transferência, e nenhum saldo fica negativo.

```
-- Incorreto: verificar-depois-agir, e dois escritores separados
funcao transferir(de, para, valor):
    se de.saldo >= valor:          -- verificação
        de.saldo   = de.saldo - valor   -- escrita 1
        para.saldo = para.saldo + valor -- escrita 2
-- Intercalações possíveis: dois saques passam na verificação antes de
-- qualquer escrita (saldo negativo); outro leitor vê o dinheiro "sumido"
-- entre as escritas 1 e 2 (invariante composta quebrada).

-- Correto (sincronizar): uma seção crítica para toda a invariante,
-- com ordem global fixa de aquisição para evitar deadlock
funcao transferir(de, para, valor):
    se de.id == para.id: retornar CONTAS_IGUAIS   -- adquirir a mesma trava duas vezes trava a si mesmo
    primeiro, segundo = ordenar_por_id(de, para)
    adquirir(primeiro.trava)
    adquirir(segundo.trava)
    tente:
        se de.saldo >= valor:
            de.saldo   = de.saldo - valor
            para.saldo = para.saldo + valor
            retornar OK
        retornar SALDO_INSUFICIENTE
    finalmente:
        liberar(segundo.trava)
        liberar(primeiro.trava)

-- Leituras que somam as contas também adquirem as mesmas travas
-- (mesma ordem), ou leem um instantâneo imutável.

-- Alternativa (não compartilhar): um único dono processa todas as
-- transferências sequencialmente a partir de uma fila de comandos.
-- Alternativa (não mutar): cada transferência anexa um lançamento
-- imutável a um registro; o saldo é derivado do registro.
```

Política de sincronização deste componente (a ser escrita junto ao código): estado = saldos das contas; invariante = soma conservada e saldo ≥ 0; proteção = trava por conta, adquirida em ordem crescente de id, cobrindo verificação e as duas escritas; leituras de total usam as mesmas travas; grau = condicionalmente seguro (somente a operação `transferir` é composta atômica; compor `transferir` com outras chamadas exige coordenação do chamador).

## Referências

**Livros**

- Remzi H. Arpaci-Dusseau e Andrea C. Arpaci-Dusseau, *Operating Systems: Three Easy Pieces*, cap. 26 "Concurrency: An Introduction" — https://pages.cs.wisc.edu/~remzi/OSTEP/threads-intro.pdf (capítulo lido; livro gratuito pelos autores, página do livro: https://pages.cs.wisc.edu/~remzi/OSTEP/) — embasa: definições de condição de corrida, corrida de dados, programa indeterminado, seção crítica, exclusão mútua e desejo de atomicidade.
- Brian Goetz et al., *Java Concurrency in Practice*, cap. 2 "Thread Safety" (não aberto: citado por conhecimento consolidado; o texto do livro não foi acessível, confirmado por notas de leitura abertas abaixo) — embasa: definição de thread safety como correção sob qualquer intercalação sem coordenação do chamador, ações compostas (ler-modificar-escrever, verificar-depois-agir), invariantes sobre várias variáveis e proteção com o mesmo lock. Página do livro aberta: https://jcip.net/

**Artigos/papers**

- Edward A. Lee, *The Problem with Threads*, 2006 — https://www2.eecs.berkeley.edu/Pubs/TechRpts/2006/EECS-2006-1.pdf — embasa: indeterminismo do modelo de threads, "podar" indeterminismo com monitores, exemplo de código não thread safe que, ao ser corrigido com exclusão mútua, abre risco de deadlock; posição minoritária de partir de componentes determinísticos.
- Leslie Lamport, *Proving the Correctness of Multiprocess Programs*, 1977 — https://www.microsoft.com/en-us/research/publication/proving-correctness-multiprocess-programs/ (página de comentário do autor aberta; o PDF não pôde ser lido) — embasa: origem das noções de segurança (invariância) e progresso (liveness) para programas concorrentes.

**Blogs**

- Andrew Gerrand, *Concurrency is not parallelism* (resumo da palestra de Rob Pike), The Go Blog, 2013 — https://go.dev/blog/waza-talk — embasa: concorrência como composição de processos independentes e paralelismo como execução simultânea.
- Notas de leitura do cap. 2 de Java Concurrency in Practice (Mike's Blog) — https://mike2ykme.github.io/posts/2021/01/java-concurrency-in-practice-chapter-2 — embasa: thread safety como correção sem coordenação do chamador, atomicidade, ações compostas, manter o acesso ao mesmo estado sob o mesmo lock e seções curtas.

**Sites/guias de referência**

- Wikipedia, *Safety and liveness properties* — https://en.wikipedia.org/wiki/Safety_and_liveness_properties — embasa: definições de segurança e progresso, decomposição de Alpern-Schneider, relação com prazo.
- Wikipedia, *Concurrent computing* — https://en.wikipedia.org/wiki/Concurrent_computing — embasa: concorrência × paralelismo (sobreposição de tempo × mesmo instante), exemplo de corrida em saldo compartilhado, mitigações.
