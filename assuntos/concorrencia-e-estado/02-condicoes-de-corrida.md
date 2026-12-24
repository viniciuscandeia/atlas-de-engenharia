---
assunto: concorrencia-e-estado
topico: condicoes-de-corrida
resumo: "Anatomia das condições de corrida (data race × race condition, check-then-act, read-modify-write, TOCTOU, composição de operações atômicas, corridas entre requisições e instâncias), como reconhecê-las no código e as correções típicas."
quando_ler: "ao revisar ou escrever código que lê estado compartilhado e depois decide ou escreve com base nele, ao tratar duplo clique ou duplo envio, ao escalar um serviço para várias instâncias ou ao investigar valor perdido, duplicado ou inconsistente sem erro explícito"
relacionados: [concorrencia-e-estado/01-fundamentos-de-concorrencia-e-estado-compartilhado, concorrencia-e-estado/03-modelo-de-memoria-e-visibilidade, concorrencia-e-estado/07-primitivas-de-sincronizacao, concorrencia-e-estado/09-operacoes-atomicas-e-algoritmos-sem-bloqueio, concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito, concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens, concorrencia-e-estado/14-maquinas-de-estado-explicitas, concorrencia-e-estado/15-diagnostico-de-problemas-de-concorrencia, banco-de-dados/12-transacoes-e-niveis-de-isolamento]
---
# Condições de corrida

## Conceitos

### Duas coisas diferentes com nomes parecidos

- **Data race (corrida de dados):** propriedade de baixo nível, definida sobre acessos à memória. Ocorre quando dois fluxos de execução concorrentes acessam a mesma posição de memória, pelo menos um acesso é escrita e nenhum mecanismo de sincronização ordena os acessos. É detectável sem conhecer a aplicação. Em linguagens com modelo de memória formal, a maioria dos modelos trata data race como comportamento indefinido: o compilador e o processador podem assumir que ela não existe (ver [Modelo de memória e visibilidade](./03-modelo-de-memoria-e-visibilidade.md)).
- **Race condition (condição de corrida):** propriedade de nível de aplicação. Uma falha em que a correção do resultado depende do tempo ou da ordem relativa de eventos não controlados (troca de contexto, escalonamento, latência de rede, ordem de chegada de requisições). É definida por um **invariante de negócio** violado, não por um padrão de acesso à memória.

As duas são independentes (matriz clássica):

| | Com race condition | Sem race condition |
|---|---|---|
| **Com data race** | Transferência sem nenhuma sincronização: dinheiro criado ou perdido. | Escritas sem sincronização em um contador de auditoria que ninguém usa para decidir nada, e ainda assim a política da linguagem as torna indefinidas. |
| **Sem data race** | Cada leitura e cada escrita é atômica isoladamente, mas a sequência "debita A, credita B" expõe estado intermediário a outros fluxos. | Toda a operação protegida como uma unidade. |

Consequências práticas:

1. Ausência de data race **não é suficiente** para correção: é possível ter todos os acessos sincronizados e ainda assim violar um invariante.
2. Ausência de data race **não é necessária** para correção em sentido estrito de aplicação (um contador de diagnóstico impreciso pode ser aceitável), mas depender disso é frágil: uma data race "benigna" pode ser reescrita pelo compilador de forma que deixe de ser benigna (ver Notas).
3. Detectores automáticos de data race não encontram race conditions de aplicação, porque não conhecem o invariante.

### A raiz comum: falta de atomicidade e de exclusividade

Uma sequência de operações precisa de **acesso exclusivo temporário** a um recurso compartilhado (nenhum outro fluxo altera o recurso até a sequência terminar) e de **atomicidade** (nenhum outro fluxo executa as mesmas instruções contra o recurso ao mesmo tempo). Uma janela de tempo em que outro fluxo consegue alterar o recurso no meio da sequência é a condição de corrida. A propriedade pertence à **sequência de código**, que pode ser uma função, algumas instruções ou uma série de invocações de programas e requisições.

Estudos empíricos de bugs de concorrência reais mostram que quase todos os bugs não deadlock caem em dois padrões:

- **Violação de atomicidade:** uma região de código era para ser executada como unidade (serializável), mas a atomicidade não é imposta. É o padrão desta página.
- **Violação de ordem:** o código assume que A acontece antes de B, mas a ordem não é imposta (por exemplo, uso de um recurso antes de sua inicialização terminar). Cobre-se em [Primitivas de sincronização](./07-primitivas-de-sincronizacao.md); aqui só aparece quando a inicialização tardia insegura mistura os dois.

Números do estudo de referência (105 bugs reais em quatro aplicações grandes de código aberto; valores específicos daquelas aplicações): cerca de 97% dos bugs não deadlock são violação de atomicidade ou de ordem; cerca de 34% envolvem **mais de uma variável** (o que a maioria dos detectores por variável não vê); cerca de 73% dos bugs não deadlock foram corrigidos por técnicas diferentes de "adicionar ou trocar locks" (verificação de condição, reordenação de código, mudança de projeto de estrutura de dados ou algoritmo). Leitura para o projetista: a correção correta raramente é "colocar um lock em volta"; é decidir qual unidade precisa ser atômica e qual mecanismo a impõe no menor custo.

### Os dois padrões de código que sinalizam corrida

**Check-then-act (verificar e depois agir):** uma observação do estado é usada para decidir uma ação, mas a observação pode ficar obsoleta antes da ação.

```
if (condição sobre estado)      // check
    ação que supõe a condição   // act
```

Exemplos: criar se não existe, reservar se há estoque, usar o ponteiro se não é nulo, enviar se ainda não foi enviado, inicializar se ainda não foi inicializado.

**Read-modify-write (ler, calcular, escrever):** o novo valor depende do antigo.

```
v = ler(x)
x = f(v)        // outro fluxo pode ter escrito x entre a leitura e a escrita
```

Resultado: **atualização perdida** (lost update). Duas leituras do mesmo valor antigo produzem duas escritas, e uma sobrescreve a outra sem tê-la visto. O exemplo mínimo é o incremento de contador, que é três passos (ler, somar, escrever) apesar de ser escrito em uma linha. Vale em memória, entre processos e entre instâncias: o "x" pode ser uma variável, um arquivo, uma linha de banco, uma chave de cache, um documento.

Os dois padrões são **operações compostas**: cada passo é inofensivo; o conjunto precisa ser indivisível.

### Composição de operações atômicas não é atômica

Cada operação de uma estrutura segura para concorrência (mapa, lista, contador, cache) é atômica **individualmente**. Uma sequência delas não é. Entre a chamada 1 e a chamada 2, outro fluxo executa. Exemplos típicos:

- `se !mapa.contém(k) então mapa.põe(k, v)`: dois fluxos passam no teste e ambos escrevem; um resultado é descartado ou, pior, os dois criam efeitos colaterais.
- `n = mapa.lê(k); mapa.põe(k, n + 1)`: atualização perdida.
- `lista.adiciona(x); copia = lista.paraArray()`: outro fluxo pode inserir entre as chamadas, e a cópia tem mais elementos que o esperado.
- Duas variáveis atômicas que formam um invariante conjunto (por exemplo, `mínimo ≤ máximo`): cada uma é atômica; ler as duas pode observar um par que nunca existiu.

Regra: **atomicidade é uma propriedade da unidade lógica, não do componente**. O invariante de negócio define o tamanho da unidade. A estrutura segura só resolve a unidade que ela mesma expõe como uma operação (por exemplo, "põe se ausente", "calcula e atualiza", "compara e troca").

### Inicialização tardia insegura

Caso particular de check-then-act, frequentemente misturado com violação de ordem:

```
se instância == nulo:
    instância = criar()     // dois fluxos criam duas instâncias
retorna instância
```

Falhas possíveis: duas instâncias (singleton duplicado, duas conexões, duas filas), efeitos colaterais duplicados na criação, e **publicação insegura** (outro fluxo enxerga a referência antes de o objeto estar totalmente construído, por reordenação de memória). A variante "verificação dupla com lock" (testa sem lock, testa de novo com lock) só é correta se a leitura sem lock tiver garantia explícita de visibilidade/ordenação do modelo de memória; sem isso é uma data race que "funciona" em uma plataforma e quebra em outra. Detalhes em [Modelo de memória e visibilidade](./03-modelo-de-memoria-e-visibilidade.md).

### TOCTOU (time-of-check to time-of-use)

Subclasse de check-then-act em que o recurso verificado é **externo ao código que decide**: arquivo, diretório, permissão, linha de banco, saldo em outro serviço, estado de um pedido. O código verifica uma propriedade e depois usa o recurso, e o estado muda no intervalo, invalidando o resultado da verificação.

- Não precisa de múltiplas threads: basta outro processo, outra requisição ou outra instância.
- Não se restringe a arquivos e links simbólicos. Qualquer par "consulta, uso" sobre estado compartilhado mutável é TOCTOU: "usuário tem crédito?" seguido de "debita"; "slot livre?" seguido de "reserva"; "arquivo existe?" seguido de "abre/cria"; "token válido?" seguido de "usa o token".
- Eliminação: **remover a verificação separada** e fazer o próprio uso falhar de forma atômica se a condição não valer (operação condicional atômica, criação exclusiva, abertura que falha se existir), ou **travar o recurso antes da verificação** e manter o travamento até o uso. Verificar de novo depois do uso apenas detecta o problema; não o evita.
- Corrida usada como vetor de ataque é assunto de [Segurança por design](../seguranca-por-design/); aqui basta saber que TOCTOU em verificação de autorização ou de limite é a forma de maior impacto.

### Corridas sem threads explícitas

O código pode ser single-thread por requisição e ainda ter corrida, porque **o estado compartilhado está fora do processo**:

- **Requisições concorrentes do mesmo usuário:** duplo clique, reenvio por impaciência, retry automático do cliente, timeout seguido de nova tentativa enquanto a primeira ainda executa, duas abas, dois dispositivos. Duas requisições percorrem `ler saldo → validar → gravar` em paralelo e ambas passam na validação.
- **Várias instâncias do mesmo serviço:** o lock local (em memória) protege threads do mesmo processo e não protege outra instância. O cache local, o contador em memória e a flag "já processado" em memória divergem entre instâncias.
- **Tarefas agendadas e consumidores de fila:** duas instâncias do mesmo job executam o mesmo trabalho ao mesmo tempo; duas entregas da mesma mensagem processadas em paralelo.
- **Event loop single-thread:** código assíncrono que faz `await` entre o check e o act é intercalado com outros trechos do mesmo laço de eventos. Não há data race, e a race condition continua.
- **Cliente e servidor:** o cliente verifica ("botão habilitado", "campo único") e o servidor age depois; a verificação do cliente nunca é garantia.

Regra de modelagem: **estado que mais de um fluxo pode alterar precisa de um dono ou de uma operação atômica no lugar onde o estado vive** (no recurso compartilhado), não no código de cada cliente dele.

## Regras

1. **DEVE** tratar toda sequência "ler estado, decidir, escrever estado" sobre dado compartilhado mutável como candidata a corrida e demonstrar qual mecanismo a torna atômica. Porque: check-then-act e read-modify-write são os dois padrões que originam quase todas as violações de atomicidade.
2. **DEVE** definir a unidade atômica a partir do invariante de negócio (o que não pode ser observado pela metade), não a partir das operações que o componente oferece. Porque: componentes seguros garantem atomicidade só por operação individual.
3. **DEVE** preferir uma operação **atômica no próprio recurso** (incremento no lugar, "insere se ausente", "atualiza se a versão ainda é V", "atualiza com condição na própria instrução") a ler e depois escrever. Porque: elimina a janela em vez de tentar encurtá-la, e funciona entre processos e instâncias.
4. **DEVE** garantir exclusividade no mesmo escopo do compartilhamento: lock de processo para estado de processo; mecanismo no recurso compartilhado (condição atômica, restrição de unicidade, versão) para estado que várias instâncias alteram. Porque: lock em memória não impede outra instância.
5. **DEVE** fazer toda escrita derivada de uma leitura carregar a evidência dessa leitura (versão, valor esperado, condição de estado) quando a atomicidade no recurso não for possível. Porque: transforma a corrida em conflito detectável, que pode ser repetido ou rejeitado (ver [Controle otimista × pessimista](./11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md)).
6. **DEVE** usar a mesma disciplina de proteção (mesmo lock, mesma condição) em **todos** os caminhos que acessam o dado, inclusive leituras que alimentam decisões. Porque: um único acesso fora da disciplina reintroduz a corrida; leitura sem proteção que decide algo é check sem exclusividade.
7. **DEVE** tornar a inicialização tardia correta por construção: inicialização antecipada, inicializador com garantia da plataforma (executa uma vez, com publicação segura), ou operação "cria se ausente" atômica. Porque: o teste manual `se nulo, cria` é check-then-act e pode publicar objeto incompleto.
8. **DEVE** impor a unicidade de efeito no armazenamento (restrição de unicidade, transição de estado condicional) para ações que não podem ocorrer duas vezes por usuário, mesmo que o cliente desabilite o botão. Porque: duplo clique, retry e abas múltiplas contornam qualquer proteção só do cliente. A noção geral de idempotência e de chaves de idempotência está em [Resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/) e [APIs e contratos](../apis-e-contratos/).
9. **DEVE** tratar a falha da operação condicional (conflito, violação de unicidade, versão desatualizada) como resultado esperado com tratamento definido: repetir o ciclo, devolver o estado vigente ou rejeitar com erro claro. Porque: condicionais atômicas só transferem a corrida para o resultado; ignorar o resultado a reintroduz.
10. **DEVERIA** reduzir o estado compartilhado mutável (imutabilidade, confinamento a um fluxo, propriedade única). Porque: o que não é compartilhado e mutável não corre (ver [Confinamento, imutabilidade e estruturas concorrentes](./10-confinamento-imutabilidade-e-estruturas-concorrentes.md)).
11. **DEVERIA** manter a seção crítica pequena e livre de chamadas externas lentas (rede, disco, outro serviço). Porque: protege a correção sem destruir vazão e evita ampliar o intervalo em que outros fluxos esperam ou conflitam.
12. **DEVERIA** modelar entidades com ciclo de vida como máquinas de estado com transições condicionais ("de PENDENTE para PAGO somente se estiver PENDENTE"). Porque: a transição condicional atômica elimina o check-then-act sobre o status (ver [Máquinas de estado explícitas](./14-maquinas-de-estado-explicitas.md)).
13. **EVITAR** assumir que uma coleção ou contador "thread-safe" torna seguro o código que a usa em sequência. Porque: sequências de operações atômicas não são atômicas.
14. **EVITAR** classificar uma data race como "benigna" sem demonstração formal. Porque: compiladores e processadores podem reescrever acessos não sincronizados (partir, repetir, reordenar), e o resultado deixa de ser o que o autor viu em teste.
15. **EVITAR** corrigir com `sleep`, atraso, reordenação "que dá sorte" ou redução da janela. Porque: só muda a probabilidade, e a corrida reaparece sob carga.
16. **EVITAR** verificar permissão ou limite em um passo e aplicar a ação em outro sem prender a condição à ação. Porque: é o formato TOCTOU de maior impacto.
17. **EVITAR** deixar o estado de exclusividade apenas na memória de uma instância quando o serviço roda (ou pode passar a rodar) em mais de uma. Porque: a corrida entre instâncias nasce quando se escala, longe do código que a causa.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Mutação é um incremento, soma ou ajuste simples sobre um valor | Operação atômica de atualização no lugar, expressa pelo recurso (o novo valor é calculado onde o dado vive) | Ver linha de leitura-cálculo-escrita abaixo |
| O novo valor depende de lógica que não cabe em uma instrução atômica | Leitura com versão (ou valor esperado) e escrita condicional; em conflito, repetir o ciclo inteiro com leitura nova | Se conflitos são frequentes ou o custo de repetir é alto, travar o recurso antes de ler (pessimista) |
| "Criar se não existe" | Operação atômica "insere se ausente" ou restrição de unicidade no armazenamento; tratar a violação como resultado | Lock com escopo do compartilhamento, e verificação dentro do lock |
| Invariante envolve várias variáveis ou várias linhas | Proteger o conjunto por um único mecanismo (um lock, uma transação, um único registro/agregado que contém o invariante) | Reduzir o invariante a uma só variável (por exemplo, valor derivado calculado na leitura) |
| Estado é local ao processo e só threads do processo o alteram | Lock ou estrutura que ofereça a operação composta necessária; ou confinar a um único fluxo | Se há mais de um processo, o mecanismo precisa viver no recurso compartilhado |
| Várias instâncias alteram o mesmo estado | Operação atômica ou condicional no armazenamento compartilhado | Lock distribuído com fencing (ver [Locks distribuídos, leases e fencing tokens](./12-locks-distribuidos-leases-e-fencing-tokens.md)); evitar como primeira escolha |
| Ação não pode ocorrer duas vezes (cobrança, envio, criação de pedido) | Transição de estado condicional ou unicidade por chave de operação, validada no servidor | Aceitar duplicidade só se o efeito for comprovadamente inofensivo e documentar |
| Só uma instância pode executar um job ou consumir um recurso por vez | Exclusão com lease e verificação no recurso (ver [Execução exclusiva e eleição de líder na aplicação](./13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao.md)) | Tornar o job seguro para execução duplicada |
| Inicialização tardia de objeto caro ou com efeito colateral | Inicialização antecipada, ou inicializador com garantia de "uma vez" e publicação segura | Operação "cria se ausente" atômica; nunca teste e atribuição soltos |
| Verificação de autorização, limite ou saldo antes de uma ação | Fundir verificação e ação em uma operação condicional; ou travar antes de verificar | Verificar de novo dentro da região exclusiva |
| Uma data race parece inofensiva | Corrigir com operação atômica de leitura/escrita com ordenação apropriada | Remover o compartilhamento; não confiar na inocuidade |
| Duplo clique ou reenvio vindo da interface | Defesa em camadas: desabilitar no cliente (conveniência) e impor unicidade no servidor (garantia) | — |

> Nota (posição minoritária): parte da literatura e das ferramentas distingue "data races benignas" (por exemplo, flags de parada, estatísticas aproximadas, contadores de diagnóstico) e permite tolerá-las com anotação. A posição dominante, adotada aqui, é que sem uma operação atômica com a ordenação adequada a linguagem não dá garantia alguma e que compiladores já miscompilaram casos tidos como benignos; use leitura e escrita atômicas relaxadas quando o objetivo é tolerar valores imprecisos, e não acesso desprotegido.

> Nota (terminologia): textos usam "race condition" para ambas as noções. Neste tópico "data race" designa só o padrão de acesso à memória; "race condition" designa a violação de invariante dependente de temporização. Ao ler fontes, confirme qual sentido está em uso.

## Checklist

**Ao planejar**

- [ ] Listei os dados compartilhados mutáveis (em memória, em arquivo, em armazenamento, em cache, em outro serviço) e quem pode alterá-los.
- [ ] Para cada um, escrevi o invariante que não pode ser violado e a unidade que o preserva.
- [ ] Defini o escopo do compartilhamento: threads, processos, instâncias, usuários, dispositivos.
- [ ] O mecanismo de exclusividade escolhido vale nesse escopo (não é lock em memória para estado entre instâncias).
- [ ] Cada ação que não pode ocorrer duas vezes tem uma garantia de unicidade no servidor, não só no cliente.
- [ ] Previ o resultado de conflito (repetir, devolver estado vigente, rejeitar) e o que a interface mostra.
- [ ] A criação preguiçosa de recursos tem estratégia (antecipar, inicializador de "uma vez", cria se ausente).
- [ ] Verifiquei se a composição de operações de estruturas seguras forma um invariante maior.

**Ao revisar**

- [ ] Procurei por `se (estado) então escreve`, `lê, calcula, escreve` e `consulta, depois usa` sobre dado compartilhado.
- [ ] Cada operação composta está dentro de uma região exclusiva, é uma única operação atômica ou é condicional com verificação do resultado.
- [ ] Todo acesso ao dado (inclusive leituras para decidir) segue a mesma disciplina de proteção.
- [ ] Não há leitura do estado fora da região exclusiva alimentando decisão dentro dela sem releitura.
- [ ] Não existe `await`, chamada de rede ou I/O lento entre o check e o act sem proteção.
- [ ] Nenhuma verificação de autorização ou limite fica separada da ação que ela protege.
- [ ] Contadores, saldos e totais usam atualização no lugar, não valor lido e regravado.
- [ ] A violação de unicidade ou de versão tem tratamento explícito, sem captura silenciosa.
- [ ] Não há `sleep`, atraso ou ordem "de sorte" mascarando a janela.
- [ ] O que roda hoje em uma instância continua correto com duas.
- [ ] Data races "intencionais" estão eliminadas ou substituídas por acessos atômicos documentados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| `se !existe(k) então cria(k)` com a consulta e a criação como chamadas separadas | Criação atômica com falha em caso de existência, ou restrição de unicidade |
| `x = lê(); x = x + 1; grava(x)` sobre dado compartilhado | Atualização no lugar (`x = x + 1` executado pelo recurso) ou escrita condicional por versão |
| Contador ou saldo "thread-safe" lido, alterado pelo chamador e regravado | Operação atômica de ajuste oferecida pelo componente |
| Mapa seguro usado com `lê`, `calcula`, `põe` em sequência | Operação composta do próprio componente ("calcula e atualiza", "põe se ausente") ou lock sobre a sequência inteira |
| Um lock protege escritas e as leituras que decidem não o usam | Mesmo lock em todos os acessos |
| Cada variável de um invariante conjunto é atômica, mas lidas separadamente | Agrupar sob um mecanismo só, ou agregar em um único valor |
| Singleton ou conexão criados com `se nulo, cria` | Inicialização antecipada, "uma vez" garantido, ou cria-se-ausente atômico |
| Verificação dupla (testa sem lock, testa com lock) sem garantia de ordenação na leitura | Inicializador com garantia da plataforma, ou leitura com ordenação explícita |
| Lock em memória para estado que várias instâncias alteram | Condição atômica no armazenamento compartilhado, ou lock distribuído com fencing |
| Job agendado que roda em todas as instâncias e grava o mesmo resultado | Exclusão com lease e escrita condicional, ou tornar a tarefa repetível sem efeito duplo |
| Botão "desabilitar após clicar" como única proteção contra envio duplo | Unicidade validada no servidor; o botão é só conforto |
| Validação de saldo, estoque ou limite em uma consulta e débito em outra | Débito condicional (`só se saldo ≥ valor`) em uma única operação |
| Checagem de existência ou permissão de arquivo ou recurso antes de abrir ou usar | Abrir ou criar com falha se a condição não valer, e tratar o erro |
| Teste "passa" depois de adicionar `sleep` no código | Remover o `sleep` e eliminar a janela; um atraso não é correção |
| Valor perdido ou duplicado sem erro, só sob carga ou em horários de pico | Procurar leitura-modificação-escrita e check-then-act no caminho; reproduzir com concorrência artificial (técnicas em [Testes e qualidade](../testes-e-qualidade/)) |
| Flag de parada ou "pronto" lida em laço sem ordenação explícita, "porque é só um booleano" | Acesso atômico com a ordenação adequada, ou mecanismo de sinalização |
| Lock correto, mas ordem de aquisição varia entre caminhos | Ordem fixa e global de aquisição (ver [Deadlock, livelock e starvation](./08-deadlock-livelock-e-starvation.md)) |
| Correção de deadlock que remove um lock sem repensar a atomicidade | Rechecar o invariante: remover lock costuma criar violação de atomicidade |

## Exemplo agnóstico

Pedido de resgate de pontos: o saldo deve ser debitado uma única vez por pedido, mesmo com duplo clique, retry e duas instâncias do serviço.

**Versão com corrida (read-modify-write e check-then-act):**

```
função resgatar(usuario, pedidoId, custo):
    saldo = armazem.lê("saldo", usuario)          # leitura
    se saldo < custo:                              # check
        retorna ERRO_SALDO
    se armazem.existe("resgate", pedidoId):        # check (outro)
        retorna JA_RESGATADO
    armazem.grava("saldo", usuario, saldo - custo) # act: sobrescreve o que outro tenha escrito
    armazem.grava("resgate", pedidoId, usuario)    # act
    retorna OK
```

Falhas: duas requisições leem o mesmo saldo e ambas gravam `saldo - custo` (um débito perdido); duas requisições do mesmo `pedidoId` passam em `existe` antes de qualquer `grava`; uma queda entre as duas gravações deixa débito sem registro.

**Versão corrigida (condição atômica no recurso, unidade única):**

```
função resgatar(usuario, pedidoId, custo):
    resultado = armazem.unidadeAtomica:
        # 1. Unicidade do efeito, imposta pelo armazenamento
        inserir("resgate", chave = pedidoId, valor = usuario)
            # falha se a chave já existir
        # 2. Débito condicional, calculado onde o dado vive
        linhasAfetadas = atualizar("saldo")
            definir saldo = saldo - custo
            onde usuario = usuario E saldo >= custo
        se linhasAfetadas == 0:
            desfazer()                     # desfaz também a inserção do passo 1
            retorna ERRO_SALDO

    se resultado falhou por chave duplicada:
        retorna estadoDoResgate(pedidoId)  # devolve o resultado existente: resposta igual à da primeira
    retorna OK
```

Pontos: (1) a verificação de saldo faz parte da própria escrita, então não há janela entre check e act; (2) a unicidade por `pedidoId` converte o duplo clique em conflito tratável, com resposta igual; (3) as duas mudanças formam uma unidade, preservando o invariante "débito e registro existem juntos"; (4) nada depende de memória local, então vale com N instâncias; (5) o cliente pode desabilitar o botão, mas a garantia vem do servidor. Se o armazenamento só oferecer escrita condicional por registro, sem unidade que abranja dois registros, guarde o saldo e os pedidos já aplicados **no mesmo registro** e grave os dois na mesma escrita condicional:

```
repetir até N vezes:
    (conta, versão) = armazem.lêComVersão("conta", usuario)     # { saldo, resgates }
    se pedidoId em conta.resgates: retorna OK                   # repetição: já debitado
    se conta.saldo < custo: retorna ERRO_SALDO
    nova = { saldo: conta.saldo - custo, resgates: conta.resgates + pedidoId }
    ok = armazem.gravaSe("conta", usuario, nova, versãoEsperada = versão)
    se ok: retorna OK
retorna ERRO_CONFLITO                                           # esgotou as tentativas
```

Débito e registro do pedido entram juntos ou não entram: queda antes de `gravaSe` não deixa rastro, e queda depois é reconhecida na repetição. Gravar o registro do pedido em separado, antes ou depois do débito, reabre o problema, porque após uma queda não se sabe se o débito ocorreu. Descarte identificadores de `resgates` só depois da janela em que o cliente ainda pode repetir o pedido.

Variante em memória (mesma ideia, escopo de processo): em vez de `se !cache.contém(k) então cache.põe(k, calcular())`, usar `cache.calculaSeAusente(k, calcular)` do componente, que é uma única operação atômica, ou proteger a sequência inteira com um único lock.

## Referências

**Livros**

- Remzi H. Arpaci-Dusseau e Andrea C. Arpaci-Dusseau, *Operating Systems: Three Easy Pieces*, cap. 32 "Common Concurrency Problems" — https://pages.cs.wisc.edu/~remzi/OSTEP/threads-bugs.pdf — embasa: violação de atomicidade (verifica ponteiro não nulo e depois usa) e violação de ordem, definições de Lu et al., correção por lock em todos os acessos e por sinalização de ordem.
- Brian Goetz et al., *Java Concurrency in Practice*, cap. 2 "Thread Safety" (não aberto: citado por conhecimento consolidado) — embasa: check-then-act, read-modify-write, ações compostas e inicialização tardia como corridas; confirmado pelas fontes abertas CERT VNA02 e VNA03 abaixo.
- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. de transações, seção "Preventing Lost Updates" (não aberto: citado por conhecimento consolidado; página da editora retornou acesso negado) — embasa: atualização perdida em read-modify-write, operações atômicas de escrita e escrita condicional; a regra de atomicidade no recurso foi confirmada também pelas fontes abertas de Regehr e CERT.

**Artigos/papers**

- Shan Lu, Soyeon Park, Eunsoo Seo e Yuanyuan Zhou, "Learning from Mistakes: A Comprehensive Study on Real World Concurrency Bug Characteristics", ASPLOS 2008 — https://www.cs.columbia.edu/~junfeng/10fa-e6998/papers/concurrency-bugs.pdf — embasa: padrões atomicidade e ordem, percentuais (97%, 34% multivariável, 73% corrigidos sem lock), estratégias de correção.
- Stefan Savage et al., "Eraser: A Dynamic Data Race Detector for Multithreaded Programs", ACM TOCS 1997 — https://www.cs.purdue.edu/homes/xyzhang/spring07/Papers/eraser.pdf — embasa: definição de data race, disciplina de locking, refinamento do conjunto de locks, falsos alarmes com inicialização e dados compartilhados somente para leitura.
- Hans-J. Boehm, "How to Miscompile Programs with 'Benign' Data Races", HotPar 2011 — https://www.usenix.org/conference/hotpar-11/how-miscompile-programs-benign-data-races — embasa: apenas a existência e o tema do artigo (página com título e autoria; o PDF não foi aberto); a recomendação contra "data races benignas" está fundamentada também em Regehr e Milewski.

**Blogs**

- John Regehr, "Race Condition vs. Data Race" — https://blog.regehr.org/archives/490 — embasa: definições distintas, matriz 2x2 das transferências, ausência de data race não é necessária nem suficiente.
- Bartosz Milewski, "Benign Data Races" — https://bartoszmilewski.com/2014/10/01/benign-data-races-2/ — embasa: data races com resultado indefinido pela linguagem, verificação dupla com lock como caso difícil, dependência de hardware.

**Sites/guias de referência**

- MITRE, CWE-362 "Concurrent Execution using Shared Resource with Improper Synchronization (Race Condition)" — https://cwe.mitre.org/data/definitions/362.html — embasa: definição por exclusividade e atomicidade, consequências, mitigações (operações atômicas, minimizar recursos compartilhados, evitar verificação dupla com lock).
- MITRE, CWE-367 "Time-of-check Time-of-use (TOCTOU) Race Condition" — https://cwe.mitre.org/data/definitions/367.html — embasa: definição de TOCTOU, mitigações (evitar a verificação separada, travar antes de verificar, operações atômicas).
- SEI CERT, VNA02-J "Ensure that compound operations on shared variables are atomic" — https://cmu-sei.github.io/secure-coding-standards/sei-cert-oracle-coding-standard-for-java/rules/visibility-and-atomicity-vna/vna02-j — embasa: incremento e atribuição composta como operações não atômicas, visibilidade não implica atomicidade, compare-and-set em laço.
- SEI CERT, VNA03-J "Do not assume that a group of calls to independently atomic methods is atomic" — https://cmu-sei.github.io/secure-coding-standards/sei-cert-oracle-coding-standard-for-java/rules/visibility-and-atomicity-vna/vna03-j — embasa: composição de operações atômicas não é atômica, exemplos de mapa e lista, correções por lock sobre a sequência ou operação composta do componente.
- Documentação do ThreadSanitizer (manual C/C++) — https://github.com/google/sanitizers/wiki/ThreadSanitizerCppManual — embasa: detectores dinâmicos de data race só veem corridas exercitadas na execução e não cobrem violações de invariante sem data race.
