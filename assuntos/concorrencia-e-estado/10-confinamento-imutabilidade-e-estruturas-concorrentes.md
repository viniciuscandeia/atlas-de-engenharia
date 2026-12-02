---
assunto: concorrencia-e-estado
topico: confinamento-imutabilidade-e-estruturas-concorrentes
resumo: "Como evitar sincronização explícita eliminando o compartilhamento: confinamento, escritor único, serialização por chave, imutabilidade, cópia na escrita, coleções concorrentes e filas limitadas."
quando_ler: "ao decidir como proteger estado mutável dentro de um processo, antes de recorrer a locks, ou ao escolher entre coleção concorrente, cópia na escrita e fila produtor-consumidor"
relacionados: [concorrencia-e-estado/01-fundamentos-de-concorrencia-e-estado-compartilhado, concorrencia-e-estado/02-condicoes-de-corrida, concorrencia-e-estado/03-modelo-de-memoria-e-visibilidade, concorrencia-e-estado/04-modelos-de-concorrencia, concorrencia-e-estado/05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads, concorrencia-e-estado/06-programacao-assincrona-e-concorrencia-estruturada, concorrencia-e-estado/07-primitivas-de-sincronizacao, concorrencia-e-estado/09-operacoes-atomicas-e-algoritmos-sem-bloqueio, concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito, concorrencia-e-estado/14-maquinas-de-estado-explicitas, concorrencia-e-estado/16-antipadroes-e-criterios-de-escolha-em-concorrencia]
---
# Confinamento, imutabilidade e estruturas concorrentes

## Conceitos

**Ideia central.** Uma corrida de dados exige três condições simultâneas: o dado é compartilhado, é mutável e há acesso sem coordenação (ver [condições de corrida](./02-condicoes-de-corrida.md)). Sincronizar protege o dado mantendo as três condições e coordenando. Esta família de técnicas remove uma das condições: não compartilhar (confinamento, escritor único, transferência de posse), não mutar (imutabilidade, cópia na escrita) ou delegar a coordenação a uma estrutura já correta (coleção concorrente, fila limitada). Primeiro tente eliminar; só depois proteja (ver [primitivas de sincronização](./07-primitivas-de-sincronizacao.md)).

**Confinamento.** O objeto é alcançável por um único contexto de execução, de modo que nenhuma sincronização é necessária. Há três formas:

- *Ad hoc*: a disciplina é só convenção do programa; frágil, a linguagem não ajuda a impor.
- *De pilha*: o objeto vive em variável local e nunca escapa da função; é a forma mais forte e mais barata.
- *Por contexto local* (estado local de thread, de tarefa ou de requisição): cada contexto tem sua própria instância associada a um identificador implícito.

**Escape.** Confinamento quebra quando uma referência vaza: publicada em campo compartilhado, devolvida a chamador de outro contexto, capturada por callback executado em outro contexto, ou inserida em coleção compartilhada. Um objeto confinado só continua seguro enquanto nenhuma referência atravessa a fronteira sem transferência explícita de posse.

**Princípio do escritor único.** Todo dado ou recurso é mutado por um único contexto de execução; os demais apenas leem cópias ou recebem mensagens pedindo a mutação. Contenção de escritores é o maior limite de escalabilidade: exclusão mútua exige arbitragem do núcleo do sistema e gera filas de espera; retentativas otimistas crescem com a contenção. Leitores múltiplos escalam bem porque leitura de dado já replicado nos caches não disputa propriedade. O princípio vale também em nível de serviço: um serviço que é o único escritor do seu armazenamento escala e faz cache melhor do que vários serviços escrevendo na mesma base.

**Serialização por chave dentro do processo.** Variante do escritor único com granularidade fina: cada chave (cliente, conta, agregado) tem uma fila lógica de trabalho executada em ordem, uma tarefa por vez; chaves diferentes executam em paralelo. Implementações: N filas fixas com roteamento por hash da chave (cada fila atendida por um único executor), ou mapa de chave para "caixa de entrada" criada sob demanda e descartada quando vazia. Dá exclusão por chave sem bloquear o processo inteiro e sem segurar lock durante trabalho lento. Vale só dentro do processo; com várias instâncias a garantia some (ver [controle otimista e pessimista](./11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md) e [locks distribuídos](./12-locks-distribuidos-leases-e-fencing-tokens.md)). Particionamento por chave em broker é outro assunto: ver [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/).

**Imutabilidade.** Um objeto cujo estado não muda após a construção. É seguro para compartilhar entre contextos sem lock, desde que seja construído por completo antes de ser publicado e que todos os seus campos sejam imutáveis (ou profundamente imutáveis: o que ele referencia também não muda). A segurança da publicação depende da visibilidade garantida pelo modelo de memória (ver [modelo de memória e visibilidade](./03-modelo-de-memoria-e-visibilidade.md)). Imutabilidade como princípio de design de código é tema de [design de código](../design-de-codigo/); aqui interessa só o efeito sobre concorrência.

**Instantâneo imutável e troca de referência.** O estado compartilhado é uma única referência para um valor imutável. Escritor cria um novo valor derivado do atual e troca a referência atomicamente; leitores pegam a referência uma vez e trabalham sobre uma visão consistente e estável. Se há vários escritores, a troca usa comparação-e-troca com retentativa (ver [operações atômicas](./09-operacoes-atomicas-e-algoritmos-sem-bloqueio.md)); com escritor único, basta publicar com visibilidade garantida.

**Cópia na escrita.** Caso particular em que cada mutação copia a estrutura inteira (ou o caminho afetado, em estruturas persistentes com compartilhamento estrutural) e troca a referência. Leitura e iteração são livres de lock e nunca veem estado intermediário; escrita custa O(tamanho) na versão ingênua. Vantajosa quando leituras e iterações superam em muito as escritas e a coleção é pequena a média (listas de ouvintes, tabelas de configuração, roteamento). Estruturas persistentes (com compartilhamento estrutural) reduzem o custo de cópia para logarítmico.

**Transferência de posse por passagem de mensagem.** Em vez de compartilhar, o produtor entrega o objeto a um consumidor e deixa de usá-lo; a partir da entrega só o consumidor o toca. A fila entre eles estabelece a relação "acontece-antes" necessária. A garantia de que o produtor não retém nem mutam a referência é de disciplina ou, em linguagens com sistema de posse, imposta em tempo de compilação. É a base dos modelos de atores e canais (ver [modelos de concorrência](./04-modelos-de-concorrencia.md)).

**Estado local de thread e seus riscos.** Cada thread enxerga seu próprio valor de uma variável. Útil para contexto implícito (identificador de requisição, transação corrente) e para reutilizar objetos caros e não thread-safe (buffers, formatadores). Riscos:

- *Vazamento entre tarefas em pool*: threads são reutilizadas e o valor persiste por toda a vida da thread; sem limpeza explícita ao fim da tarefa, a próxima tarefa vê dado da anterior (identidade de outro usuário, transação aberta).
- *Vazamento de memória*: o valor vive enquanto a thread viver; em pools de longa duração, referências a objetos grandes ou a carregadores de classe nunca são coletadas.
- *Quebra em código assíncrono*: uma continuação pode rodar em outra thread, então o valor "sumiu"; ou rodar na thread de outra tarefa e ver o dado errado. Em modelos com muitas tarefas leves por thread (corrotinas, promessas), o contexto deve viajar com a tarefa, não com a thread.
- *Dependência oculta*: o valor é parâmetro implícito, difícil de testar e de raciocinar.
- *Tarefas filhas*: threads criadas pela tarefa não herdam o valor por padrão; herdar copia o valor e pode compartilhar objeto mutável por engano.

**Coleções concorrentes.** Estruturas que aceitam acesso simultâneo sem lock externo. Garantias típicas:

- Operações individuais (inserir, remover, consultar) são atômicas e thread-safe.
- Inserir um elemento acontece-antes de quem o obtém depois em outra thread.
- *Iteração fracamente consistente*: o iterador não lança erro por modificação concorrente, percorre cada elemento existente na criação no máximo uma vez e pode ou não refletir modificações posteriores. Não é um instantâneo, e dois percursos podem ver conjuntos diferentes.
- Leituras em geral não bloqueiam e refletem as últimas atualizações *concluídas*.
- Operações agregadas (tamanho, vazio, contém-valor) são estimativas sob concorrência: servem para monitoração, não para decisão de controle.
- Operações compostas atômicas oferecidas pela própria estrutura (inserir-se-ausente, calcular-por-chave, mesclar, substituir-se-igual, remover-se-igual) são atômicas por chave; a função passada deve ser curta, sem efeitos colaterais e sem tocar a própria coleção, pois outras atualizações podem ficar bloqueadas enquanto ela roda.
- Elementos nulos geralmente são proibidos, para que "nulo" signifique "ausente" sem ambiguidade.

**Operações compostas que continuam inseguras.** Thread-safe por operação não é thread-safe por sequência. Padrões quebrados mesmo com coleção concorrente: "se não contém, então insere" (verificar-e-agir), "lê valor, calcula, escreve valor", "consulta tamanho e decide", "itera e remove baseado em estado lido antes", invariantes que envolvem duas coleções ou uma coleção e outra variável. A correção é usar a operação composta atômica da estrutura, trocar a referência de um valor imutável, ou proteger todo o grupo com um único mecanismo (lock, escritor único).

**Fila produtor-consumidor limitada dentro do processo.** Estrutura de capacidade fixa com operações de inserir e retirar que bloqueiam (ou falham/expiram) quando cheia/vazia. Desacopla ritmos de produtor e consumidor, transfere posse entre contextos e impõe pressão de retorno local: se o consumidor é lento a fila enche e o produtor é forçado a esperar, rejeitar ou descartar. Fila ilimitada apenas adia o problema e acaba em estouro de memória e latência crescente. Tamanho da fila é um parâmetro de projeto: pequeno demais causa bloqueio frequente; grande demais esconde sobrecarga e aumenta a latência de cauda. Pressão de retorno entre sistemas e filas de mensagens duráveis são tema de [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/).

**Memória transacional (em nível conceitual).** Blocos atômicos sobre memória compartilhada: o programador declara que um trecho é atômico e o runtime executa de forma especulativa, registrando leituras e escritas; no fim valida se houve conflito e, se sim, descarta e repete. Promete composição (dois blocos atômicos compostos formam um bloco atômico), ausência de deadlock por ordem de lock e formas modulares de espera (aguardar até que uma condição seja verdadeira) e escolha (tentar alternativa). Custos: sobrecarga de rastreamento, retentativas sob contenção, proibição de efeitos colaterais irreversíveis (E/S) dentro do bloco. Na prática é raro fora de ecossistemas específicos; serve como modelo mental para controle otimista (ver [controle otimista e pessimista](./11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md)). Estruturas replicadas sem conflito entre nós são outro tema: ver [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/).

## Regras

1. **DEVE** tentar eliminar o compartilhamento antes de sincronizá-lo: preferir confinamento, imutabilidade ou escritor único a locks. Porque: sem compartilhamento não há corrida, deadlock nem custo de arbitragem.
2. **DEVE** documentar, no tipo ou na API, qual contexto é dono de cada dado mutável e quem pode escrever. Porque: confinamento sem dono declarado decai para convenção e quebra na primeira refatoração.
3. **DEVE** garantir que objetos confinados não escapem: não devolver, não publicar, não capturar em callback executado em outro contexto. Porque: uma única referência vazada anula o confinamento inteiro.
4. **DEVE** publicar objetos compartilhados somente depois de totalmente construídos, por meio de mecanismo com garantia de visibilidade (campo com visibilidade garantida, fila, coleção concorrente, inicialização estática). Porque: sem publicação segura, outro contexto pode ver o objeto parcialmente construído, mesmo se ele for imutável.
5. **DEVE** tornar imutável todo valor que cruza fronteira de contexto, ou transferir sua posse e parar de usá-lo. Porque: valor compartilhado e mutável exige lock em todo acesso.
6. **DEVE** garantir imutabilidade profunda ao declarar um valor "imutável" (cópias defensivas de coleções recebidas e devolvidas). Porque: referência final para coleção mutável não é imutabilidade.
7. **DEVE** limpar todo estado local de thread ao fim de cada tarefa executada em pool, em bloco de finalização. Porque: threads reutilizadas vazam identidade e dados entre tarefas e retêm memória.
8. **DEVE** usar a operação composta atômica da coleção concorrente (inserir-se-ausente, calcular, mesclar) para verificar-e-agir. Porque: verificar e depois inserir em duas chamadas deixa uma janela de corrida.
9. **DEVE** manter curta, pura e sem efeitos colaterais a função passada a operações compostas de coleção. Porque: ela roda sob exclusão do segmento da coleção e bloqueia outras atualizações; efeitos nela podem executar mais de uma vez em implementações otimistas.
10. **DEVE** usar filas limitadas, com política explícita para fila cheia (bloquear com limite de tempo, rejeitar, descartar o mais antigo, executar no chamador). Porque: fila ilimitada converte sobrecarga em estouro de memória e latência sem limite.
11. **DEVE** tratar tamanho, vazio e iteração de coleção concorrente como aproximações. Porque: dão estimativa de um instante indeterminado; decisões de controle baseadas nelas são corridas.
12. **DEVERIA** aplicar o princípio do escritor único a cada recurso mutável relevante, com leitores consumindo cópias ou instantâneos. Porque: elimina contenção de escrita e permite leitura escalável.
13. **DEVERIA** serializar por chave quando o requisito é "operações da mesma entidade em ordem, entidades distintas em paralelo", em vez de um lock global ou um lock por chave segurado durante E/S. Porque: preserva paralelismo entre chaves e evita bloqueio de contextos inteiros.
14. **DEVERIA** preferir cópia na escrita quando leituras e iterações superam muito as escritas e a coleção é pequena. Porque: leitura livre de lock com visão consistente; a cópia só é paga em escrita rara.
15. **DEVERIA** trocar um instantâneo imutável por referência atômica para estado de configuração ou roteamento lido o tempo todo e alterado raramente. Porque: leitores nunca bloqueiam nem veem meio-termo.
16. **DEVERIA** dimensionar filas limitadas por medição (capacidade e número de consumidores) e expor sua ocupação como métrica. Porque: ocupação crescente é o primeiro sinal de consumidor lento.
17. **DEVERIA** carregar o contexto implícito (requisição, usuário, transação) junto com a tarefa, não com a thread, em código assíncrono. Porque: continuações mudam de thread.
18. **EVITAR** usar estado local de thread como mecanismo de passagem de parâmetros em geral. Porque: cria dependência oculta, vaza em pools e quebra em código assíncrono.
19. **EVITAR** iteração fracamente consistente quando a lógica precisa de um conjunto coerente (totais, validação de invariante). Porque: o percurso pode ver mistura de estados anteriores e posteriores.
20. **EVITAR** cópia na escrita para coleções grandes ou com escrita frequente. Porque: cada escrita é O(n) em tempo e gera lixo proporcional.
21. **EVITAR** serialização por chave com número ilimitado de caixas de entrada vivas. Porque: caixa sem descarte quando vazia é vazamento de memória; chaves quentes viram gargalo e precisam de observação.
22. **EVITAR** memória transacional como solução geral quando a plataforma não a oferece nativamente. Porque: implementações improvisadas por cima de locks perdem as garantias de composição.
23. **EVITAR** compartilhar uma coleção mutável não concorrente "porque só lê": a leitura concorrente com uma única escrita já é corrida. Porque: estruturas internas podem ficar inconsistentes durante redimensionamento.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O dado pode ser local a uma função ou tarefa | Confinamento de pilha: variável local, sem compartilhar | Considere confinar a um dono (thread, tarefa, laço de eventos) |
| Um contexto pode ser o dono do dado e os demais pedem mutação | Escritor único com caixa de entrada (mensagens) | Instantâneo imutável com troca atômica |
| Operações da mesma chave precisam de ordem e chaves distintas podem paralelizar | Serialização por chave (N filas por hash ou caixa por chave) | Executor único se o volume for pequeno; lock por chave só se o trabalho for curto e sem E/S |
| O valor é lido por muitos e alterado raramente | Instantâneo imutável + referência atômica | Se a coleção for pequena e já existe estrutura pronta, cópia na escrita |
| Leituras superam escritas e a coleção é grande | Estrutura persistente (compartilhamento estrutural) ou coleção concorrente | Escritor único com leitores em instantâneos periódicos |
| Escritas são frequentes | Coleção concorrente com operações compostas atômicas ou escritor único | Particionar o estado e confinar cada partição |
| Precisa de verificar-e-agir sobre um mapa | Operação composta atômica do próprio mapa | Instantâneo imutável com troca por comparação-e-troca; lock sobre o grupo |
| Invariante envolve mais de uma coleção ou variável | Lock único sobre o grupo ou escritor único | Reduzir a um único valor imutável composto trocado atomicamente |
| Produtor e consumidor têm ritmos diferentes dentro do processo | Fila limitada com política de fila cheia | Se for entre processos ou precisar de durabilidade, mensageria ([aqui](../mensageria-e-processamento-assincrono/)) |
| Vários produtores, um consumidor e latência crítica | Fila limitada multi-produtor, ou uma fila por produtor mais multiplexação | Medir antes de otimizar; fila comum limitada basta na maioria dos casos |
| Contexto implícito por requisição | Passar o contexto explicitamente ou ligá-lo à tarefa | Estado local de thread com limpeza obrigatória em bloco de finalização |
| Objeto caro e não thread-safe precisa ser reutilizado | Pool de objetos ou uma instância por tarefa confinada | Estado local de thread com limpeza; avaliar se criar um novo custa menos |
| Precisa de composição de operações atômicas sobre estado compartilhado e há suporte nativo | Memória transacional | Locks com ordem fixa ou escritor único |

> Nota (posição minoritária): uma linha de pensamento argumenta que filas entre estágios (usadas em modelos de atores e arquiteturas em estágios) violam o escritor único porque as extremidades da fila têm vários escritores e cada passagem custa troca de contexto e perda de cache. Dessa visão nasceram estruturas em anel pré-alocado com contadores de sequência, em que um único ponto escreve cada posição. A posição dominante na prática é usar fila limitada comum, que é correta e simples, e só migrar para o anel quando medição mostrar a fila como gargalo.

> Nota (posição minoritária): o estado local de thread é por vezes defendido como mais limpo do que passar contexto explícito. A posição dominante, adotada aqui, é preferir contexto explícito ou preso à tarefa, pelos riscos em pools e em código assíncrono.

## Checklist

**Ao planejar**

- [ ] Para cada dado mutável, nomear o contexto dono e quem pode escrever.
- [ ] Verificar se o compartilhamento pode ser eliminado (pilha, dono único, imutável) antes de escolher um mecanismo de sincronização.
- [ ] Definir o que cruza fronteiras de contexto: valores imutáveis ou posse transferida.
- [ ] Decidir granularidade do escritor único (por processo, por partição, por chave).
- [ ] Para ordem por chave, escolher o esquema (N filas por hash ou caixa por chave) e o descarte de caixas vazias.
- [ ] Para cada coleção compartilhada, definir se é concorrente, cópia na escrita ou instantâneo, com a razão (proporção leitura/escrita, tamanho).
- [ ] Listar as operações compostas sobre cada coleção e mapear cada uma para operação atômica da estrutura ou para um mecanismo de grupo.
- [ ] Dimensionar filas limitadas e escolher a política de fila cheia.
- [ ] Decidir como o contexto implícito viaja em código assíncrono.
- [ ] Registrar que a serialização por chave não vale entre instâncias; planejar o que garante a exclusão entre processos.

**Ao revisar**

- [ ] Nenhuma referência a objeto confinado vaza por retorno, campo estático, callback ou coleção compartilhada.
- [ ] Objetos "imutáveis" têm todos os campos imutáveis e cópias defensivas.
- [ ] Publicação de objetos só ocorre após a construção completa e por mecanismo seguro.
- [ ] Todo estado local de thread é limpo em bloco de finalização no fim da tarefa.
- [ ] Nenhum verificar-e-agir sobre coleção concorrente usa duas chamadas separadas.
- [ ] Funções passadas a operações compostas são curtas, puras e não tocam a coleção.
- [ ] Tamanho, vazio e iteração não são usados para decisões de controle ou invariantes.
- [ ] Toda fila tem limite e política para estar cheia; ocupação é observável.
- [ ] Cópia na escrita só aparece em coleções pequenas com poucas escritas.
- [ ] Caixas de entrada por chave são descartadas quando vazias e chaves quentes são observadas.
- [ ] Nenhuma coleção mutável não concorrente é lida enquanto outro contexto a escreve.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Coleção concorrente com "se não contém então insere" em duas chamadas | Usar inserir-se-ausente ou calcular-por-chave atômico |
| Duas threads criam a mesma instância "única" ou sobrescrevem a entrada uma da outra | Operação composta atômica; instanciar dentro da função atômica ou usar valor preguiçoso confinado |
| Contador manual com ler, somar e escrever sobre valor de coleção concorrente | Operação mesclar ou acumulador concorrente próprio |
| Decisão baseada em tamanho de coleção concorrente | Contador atômico mantido junto à operação, ou operação atômica da estrutura |
| Totais inconsistentes ao somar iterando coleção sendo alterada | Operar sobre instantâneo imutável ou proteger o grupo com escritor único |
| Dado de um usuário aparece na requisição de outro após reaproveitar thread | Limpar o estado local de thread em finalização; passar contexto explícito |
| Memória cresce com o tempo em pool de longa duração, com referências em estado local de thread | Remover o valor ao fim da tarefa; evitar guardar objetos grandes ali |
| Contexto de requisição "some" depois de uma chamada assíncrona | Ligar o contexto à tarefa ou passá-lo como parâmetro |
| Objeto "imutável" muda porque expõe lista interna | Cópia defensiva na entrada e saída, ou coleção imutável |
| Cópia na escrita lenta e muito lixo gerado em coleção grande com escritas frequentes | Coleção concorrente, estrutura persistente ou escritor único |
| Fila ilimitada cresce até esgotar a memória | Fila limitada com política de fila cheia e métrica de ocupação |
| Produtor bloqueado para sempre porque o consumidor morreu | Consumidor supervisionado, tempo-limite no inserir, descarte com alarme |
| Lock global em volta de processamento de todas as entidades | Serialização por chave ou escritor único por partição |
| Lock por chave segurado durante chamada de rede | Serialização por chave com caixa de entrada; liberar antes da E/S ou mover E/S para fora da região exclusiva |
| Mapa de caixas por chave cresce sem parar | Descartar caixa vazia com cuidado para não perder mensagem em trânsito |
| Função de cálculo da operação composta faz E/S ou altera a própria coleção | Calcular fora, inserir valor pronto; ou usar valor preguiçoso confinado |
| Duas coleções atualizadas em separado quebram a invariante entre elas | Um valor imutável composto trocado atomicamente, ou um único dono |
| Várias threads escrevendo o mesmo campo "porque o lock é rápido" | Escritor único; medir a contenção antes de aceitar o custo |
| Objeto compartilhado publicado antes de a construção terminar (referência vazada do construtor) | Publicar só ao fim; fábrica estática que constrói e depois publica |
| Retentativas em memória transacional ou comparação-e-troca com efeito colateral dentro | Tirar efeitos do bloco; aplicá-los depois do commit |

## Exemplo agnóstico

Cenário: processar comandos por conta bancária, em ordem por conta, com paralelismo entre contas, com fila limitada e configuração trocada por instantâneo. Pseudocódigo.

```text
# 1. Instantâneo imutável de configuração, troca atômica
type Config = imutável { limite: int, regras: lista_imutável }
referencia_config = ref_atomica(Config(...))

funcao ler_config():  retorna referencia_config.ler()      # leitores nunca bloqueiam
funcao trocar_config(nova): referencia_config.escrever(nova)  # escritor único (operador)

# 2. Serialização por chave com N executores, cada um dono de uma fila limitada
N = 16
filas = [ fila_limitada(capacidade = 1000) para i em 0..N-1 ]

funcao despachar(comando):
    i = hash(comando.conta) mod N              # mesma conta, mesma fila
    aceito = filas[i].inserir(comando, tempo_limite = 50ms)
    se não aceito:
        rejeitar(comando, motivo = "sobrecarga")  # política explícita para fila cheia

# Cada executor é o ÚNICO escritor das contas que caem na sua partição
funcao laco_executor(i):
    estado = mapa_comum()                      # confinado a este executor; sem lock
    repita:
        cmd = filas[i].retirar()               # bloqueia se vazia
        cfg = ler_config()                     # uma leitura por comando, valor estável
        conta = estado.obter_ou_criar(cmd.conta)
        conta.aplicar(cmd, cfg)                # sem sincronização: só este executor toca
        publicar_resultado(copia_imutavel(conta))   # entrega valor imutável

# 3. Verificar-e-agir correto em coleção compartilhada entre contextos
cache = mapa_concorrente()
funcao obter(chave):
    # errado:  se não cache.contem(chave): cache.inserir(chave, carregar(chave))
    # certo:   operação atômica por chave, função curta e pura
    retorna cache.calcular_se_ausente(chave, k -> carregar_valor_rapido(k))

# 4. Estado local de thread em pool: limpar sempre
funcao tarefa(req):
    contexto_local.definir(req.id)
    tente:
        processar(req)
    finalmente:
        contexto_local.remover()               # evita vazamento para a próxima tarefa
```

Pontos a observar: nenhum lock aparece. A exclusão por conta decorre de a conta ter um único executor. Se o sistema rodar em várias instâncias, o roteamento por hash deve ocorrer também entre instâncias (partição por chave no nível do broker), pois este esquema só garante ordem dentro de um processo.

## Referências

**Livros**

- Brian Goetz et al., *Java Concurrency in Practice*, cap. 3 (Sharing Objects: confinamento, imutabilidade, publicação segura) e cap. 5 (Building Blocks: coleções concorrentes, filas bloqueantes, produtor-consumidor) — https://www.informit.com/store/java-concurrency-in-practice-9780321349606 — embasa: estrutura dos capítulos e a taxonomia confinamento, imutabilidade e publicação segura; o texto dos capítulos não foi aberto (não aberto: citado por conhecimento consolidado), e as regras correspondentes foram confirmadas pelas fontes abertas abaixo.

**Artigos/papers**

- Martin Fowler, "The LMAX Architecture" — https://martinfowler.com/articles/lmax.html — embasa: lógica de negócio em uma única thread, anel pré-alocado com contadores de sequência, escritor único por posição, filas como fonte de contenção, medições de vazão.
- Tim Harris, Simon Marlow, Simon Peyton Jones, Maurice Herlihy, "Composable Memory Transactions" (2005) — https://www.microsoft.com/en-us/research/publication/composable-memory-transactions/ — embasa: memória transacional como modelo que compõe abstrações concorrentes e evita deadlock (apenas o resumo foi aberto).

**Blogs**

- Martin Thompson, "Single Writer Principle" (Mechanical Sympathy) — https://mechanical-sympathy.blogspot.com/2011/09/single-writer-principle.html — embasa: definição do princípio, custo de locks e comparação-e-troca sob contenção, leitores escalando por cópia em cache, nota sobre filas e serviços como únicos escritores.

**Sites/guias de referência**

- Documentação do pacote de concorrência da biblioteca padrão Java — https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/package-summary.html — embasa: relação acontece-antes ao inserir em coleção concorrente, iteradores fracamente consistentes, cópia na escrita para leituras dominantes, filas bloqueantes limitadas e ilimitadas.
- Documentação de `ConcurrentHashMap` — https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ConcurrentHashMap.html — embasa: leituras sem bloqueio, tamanho como estimativa, operações compostas atômicas curtas e sem tocar o mapa, proibição de nulos.
- Documentação de `ThreadLocal` — https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ThreadLocal.html — embasa: semântica de cópia por thread, vida do valor atrelada à thread, remoção explícita; o risco em pools é inferência a partir dessa semântica.
