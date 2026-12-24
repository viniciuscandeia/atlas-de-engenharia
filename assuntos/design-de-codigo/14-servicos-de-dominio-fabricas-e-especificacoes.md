---
assunto: "design-de-codigo"
topico: "servicos-de-dominio-fabricas-e-especificacoes"
resumo: "Blocos táticos de DDD que complementam entidades, valores e agregados: serviço de domínio, fábrica, especificação, política como objeto, módulos nomeados pela linguagem do domínio e duplo despacho."
quando_ler: "ao decidir onde colocar uma regra de negócio que não cabe em uma entidade ou valor, ao encapsular criação complexa de agregados, ao expressar critérios combináveis de validação ou seleção, ou ao ver o modelo virar um conjunto de serviços sobre estruturas de dados."
relacionados: [design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/07-contratos-invariantes-e-modelagem-com-tipos, design-de-codigo/09-injecao-de-dependencia, design-de-codigo/10-padroes-de-projeto-gof, design-de-codigo/11-organizacao-da-logica-de-negocio, design-de-codigo/12-entidades-e-objetos-de-valor, design-de-codigo/13-agregados, design-de-codigo/16-servicos-de-aplicacao-e-objetos-de-transferencia, design-de-codigo/18-repository, design-de-codigo/20-modularizacao-em-pacotes]
---
# DDD tático: serviços de domínio, fábricas e especificações

## Conceitos

Este tópico cobre os blocos que sobram depois de entidades ([12](./12-entidades-e-objetos-de-valor.md)) e agregados ([13](./13-agregados.md)). Todos existem para uma finalidade: manter a regra de negócio dentro do modelo, expressa na linguagem do domínio, sem forçá-la para onde ela não pertence.

**Serviço de domínio.** Operação significativa do domínio que não é responsabilidade natural de nenhuma entidade ou valor. Forçar a operação em um objeto distorce a definição dele ou cria um objeto artificial sem significado. A saída é declarar a operação como interface autônoma, com nome e contrato escritos na linguagem ubíqua do contexto delimitado. Características de um bom serviço de domínio:

- a operação corresponde a um conceito do domínio, não a uma peça técnica;
- a interface é definida em termos de outros elementos do modelo (recebe e devolve entidades, valores, agregados);
- não guarda estado mutável entre chamadas (sem estado não significa sem leitura: significa que o resultado depende só dos argumentos e do estado do modelo, não de memória do próprio serviço);
- tem granularidade compatível com a operação de negócio, não com a de uma API técnica.

**Três tipos de serviço, três camadas.** A distinção é de responsabilidade, não de sintaxe:

| Tipo | Onde vive | O que faz | Contém regra de negócio? |
|---|---|---|---|
| Serviço de domínio | Camada de domínio | Toma decisões de negócio que não cabem em um objeto do modelo | Sim |
| Serviço de aplicação | Camada de aplicação | Orquestra um caso de uso: carrega agregados, chama o domínio, controla transação, publica resultados ([16](./16-servicos-de-aplicacao-e-objetos-de-transferencia.md)) | Não (idealmente) |
| Serviço de infraestrutura | Borda técnica | Implementa capacidade técnica: enviar mensagem, chamar sistema externo, gravar arquivo | Não |

**Fábrica.** Objeto ou método responsável por criar objetos complexos ou agregados inteiros, escondendo a montagem. A criação pode ser uma operação grande em si, e a montagem complexa não é responsabilidade do objeto criado. Se o cliente conduz a construção, ele se acopla à estrutura interna e às classes concretas. A fábrica cria o agregado inteiro como uma peça, impondo as invariantes. Existem dois caminhos de vida distintos, com regras distintas:

- **criação** de objeto novo: aplica todas as regras de criação, gera identidade, define padrões;
- **reconstituição** de objeto já existente (vindo de armazenamento): restaura estado, não reaplica regras de criação nem dispara eventos de criação.

**Especificação.** Predicado nomeado, em forma de objeto, que diz se um candidato satisfaz um critério. Separa a declaração de como casar um candidato do candidato que será casado. Três usos: **validação** (este objeto serve para este fim?), **seleção** (quais objetos satisfazem o critério?) e **construção sob encomenda** (descrever o que um objeto deve fazer, sem dizer como, de forma que um candidato possa ser construído para cumprir). O contrato central é `satisfeitaPor(candidato): booleano`. Três estratégias de implementação, em ordem crescente de flexibilidade e custo:

1. **Codificada** (um código fixo por critério; é uma aplicação de Strategy, ver [10](./10-padroes-de-projeto-gof/INDICE.md)): simples, expressiva, inflexível.
2. **Parametrizada**: atributos para os valores que variam; flexível só nos parâmetros previstos.
3. **Composta**: folhas atômicas combinadas por `e`, `ou`, `não` (é um interpretador). Muito flexível, exige investir em um pequeno arcabouço.

Extensões: **subsunção** (comparar duas especificações para saber se uma é caso especial da outra, sem candidato concreto) e **especificação parcialmente satisfeita** (calcular o que falta para satisfazer, útil para explicar por que um critério falhou).

**Política como objeto.** Estratégia nomeada do domínio: uma regra ou algoritmo intercambiável que o negócio reconhece e que muda por razões próprias (política de atraso, de desconto, de arredondamento, de prioridade). Torna explícito um conceito que estava implícito em condicionais espalhadas. Estruturalmente é Strategy; semanticamente é parte da linguagem do domínio.

**Módulos do modelo.** Agrupamentos de conceitos que contam a história do sistema. Fazem parte do modelo, e seus nomes entram na linguagem ubíqua. Não são pastas técnicas (por tipo de classe) nem divisões por quem trabalha em quê. Coesão e acoplamento aqui são conceituais: o limite de quantas ideias uma pessoa sustenta ao mesmo tempo (baixo acoplamento) e a necessidade de que cada módulo seja uma ideia inteira, não fragmentos (alta coesão). Mecânica de pacotes em [20](./20-modularizacao-em-pacotes.md).

**Duplo despacho entre agregado e serviço.** Técnica para que um agregado use uma capacidade externa sem depender de infraestrutura nem de injeção em campo. O agregado recebe o serviço (uma abstração) como **parâmetro** do método de negócio e o serviço devolve o resultado chamando de volta o agregado, passando o próprio agregado como argumento. O agregado continua dono do estado e da consistência; o serviço só calcula, sem efeito colateral, sobre uma leitura do agregado.

**Por que o conjunto existe.** Sem eles, a lógica que não cabe em entidades escorre para serviços procedurais sobre estruturas de dados, o modelo anêmico: tem o custo de um modelo de domínio (mapeamento, camadas) e nenhum dos benefícios. A camada de serviços é legítima quando fina e delegando, e é problemática quando concentra as regras ([11](./11-organizacao-da-logica-de-negocio.md)).

## Regras

1. **DEVE** tentar colocar a regra em entidade, valor ou agregado antes de criar serviço de domínio. Porque: comportamento junto aos dados que ele governa é a essência do modelo orientado a objetos e a defesa contra o modelo anêmico.
2. **DEVE** criar serviço de domínio apenas quando a operação é um conceito do domínio sem dono natural, ou quando a decisão atravessa vários agregados, ou depende de informação que o objeto não pode obter sem romper o isolamento. Porque: serviço sem critério vira depósito de lógica.
3. **DEVE** manter o serviço de domínio sem estado mutável próprio. Porque: estado oculto entre chamadas impede raciocinar sobre o resultado e dificulta teste e concorrência ([../concorrencia-e-estado/](../concorrencia-e-estado/)).
4. **DEVE** definir a interface do serviço de domínio em termos do modelo (entidades, valores, agregados) e nomeá-lo com termo da linguagem ubíqua. Porque: o serviço é cidadão do modelo, não utilitário técnico.
5. **DEVE** manter no serviço de aplicação apenas orquestração: carregar, delegar ao domínio, persistir, controlar transação, publicar. Porque: decisão de negócio fora do domínio é duplicada por cada ponto de entrada.
6. **DEVE** manter infraestrutura (E/S de rede, arquivos, relógio de parede, aleatoriedade) fora do serviço de domínio, atrás de uma abstração declarada no domínio quando a decisão realmente a exigir. Porque: o domínio testável isoladamente não conhece mecanismo.
7. **DEVERIA** preferir serviço de domínio **puro** (só entidades, valores e tipos primitivos, sem E/S). Porque: pode ser referenciado por agregados e testado sem dublês.
8. **DEVE** passar serviços que o agregado precisa como parâmetro do método de negócio (duplo despacho) em vez de injetá-los em campos do agregado. Porque: a dependência fica visível no contrato, o agregado não ganha ciclo de vida de contêiner e o teste usa uma implementação falsa.
9. **DEVE** fazer o serviço usado em duplo despacho ler o agregado sem alterá-lo; só o agregado altera o próprio estado. Porque: preserva a fronteira de consistência ([13](./13-agregados.md)).
10. **EVITAR** serviço de domínio que apenas encadeia chamadas de operações do domínio sem ramificação nem regra de ordem. Porque: não é decisão de negócio; pertence ao serviço de aplicação.
11. **EVITAR** serviço de domínio com consultas de leitura, autorização, usuário corrente, DTOs ou controle de transação. Porque: são preocupações de aplicação; trazê-las mistura camadas.
12. **EVITAR** nomes genéricos (`Gerenciador`, `Processador`, `Utilitario`, `atualizar`). Porque: escondem o conceito de negócio; nome genérico indica que o conceito não foi descoberto.
13. **DEVE** usar fábrica quando a criação exige montar vários objetos, escolher variante, gerar identidade, aplicar padrões ou consultar colaboradores, ou quando o cliente precisaria conhecer a estrutura interna. Porque: a montagem não é responsabilidade do objeto criado nem do cliente.
14. **DEVERIA** preferir construtor, método de criação nomeado ou função simples quando a criação usa só os argumentos recebidos. Porque: fábrica dedicada é cerimônia quando não há montagem complexa.
15. **DEVE** deixar a verificação das invariantes em um único lugar (no objeto ou na criação dele); a fábrica reúne insumos e delega. Porque: duas definições de "válido" divergem com o tempo.
16. **DEVE** criar o agregado inteiro e consistente de uma vez, sem estados intermediários observáveis. Porque: a invariante vale desde o primeiro instante em que o objeto existe.
17. **DEVE** separar o caminho de criação do caminho de reconstituição e **não** reaplicar regras de criação nem emitir eventos de criação ao reconstituir. Porque: um registro antigo pode já não satisfazer regras de hoje e ainda assim deve carregar; reemitir eventos duplica efeitos colaterais ([15](./15-eventos-de-dominio-no-codigo.md)).
18. **DEVERIA** rejeitar na reconstituição apenas corrupção estrutural (campo obrigatório ausente, referência impossível). Porque: dado estruturalmente quebrado não pode virar objeto de domínio; a restrição estrutural também pode ser imposta pelo armazenamento.
19. **DEVE** restringir a fábrica a abstrações: o cliente não deve referenciar as classes concretas criadas. Porque: desacopla o cliente da implementação.
20. **DEVE** usar especificação quando o mesmo critério é usado em mais de um lugar (validação, seleção, geração) ou quando o negócio nomeia e combina critérios. Porque: o critério vira conceito explícito, reutilizável e testável sozinho.
21. **DEVERIA** começar pela especificação codificada e evoluir para parametrizada e depois composta só quando a variação real exigir. Porque: cada degrau custa mais; o arcabouço composto só compensa com muitas combinações.
22. **DEVE** manter a especificação com responsabilidade única: dizer se um candidato satisfaz e combinar-se com outras. Porque: se ela acumula comportamento do objeto especificado, torna-se uma entidade disfarçada.
23. **DEVE** retornar nova especificação nas operações `e`, `ou`, `não`, sem mutar as originais. Porque: especificações são valores compartilhados.
24. **EVITAR** a especificação para montar consulta no repositório como único uso. Porque: é uma preocupação de acesso a dados (ver [18](./18-repository.md)); o conceito de critério do domínio e a tradução dele para consulta devem ser pensados separadamente.
25. **DEVERIA** modelar política como objeto quando a regra é um conceito do negócio que varia por contexto, por tempo ou por cliente. Porque: condicionais repetidas sobre um mesmo critério sinalizam uma estratégia não nomeada.
26. **DEVE** nomear módulos do modelo com termos do domínio e agrupar por conceito, não por tipo técnico de classe. Porque: o módulo conta a história do sistema e entra na linguagem ubíqua.
27. **DEVE** tratar um serviço de domínio crescente como sinal para reexaminar o modelo. Porque: concentrar lógica em serviço costuma indicar conceito de domínio não descoberto (valor, política, especificação, agregado).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A operação usa só o estado de uma entidade ou valor e é conceito dele | Método na entidade ou valor | Avalie as próximas linhas |
| A regra envolve dois ou mais agregados e nenhum é dono natural | Serviço de domínio (receba os agregados como argumento) | Método no agregado dono |
| A regra precisa de informação externa que o agregado não pode obter | Serviço de domínio recebido como parâmetro (duplo despacho) com abstração declarada no domínio | Mantenha no agregado |
| O agregado só precisa de um cálculo sem efeito colateral | Passe a estratégia como parâmetro do método (duplo despacho) | Calcule dentro do agregado |
| O código só carrega, chama duas operações do domínio e salva | Serviço de aplicação | Se há ramificação e regra de ordem, extraia serviço de domínio |
| Há E/S, autorização, DTO, transação | Serviço de aplicação ou de infraestrutura | Serviço de domínio |
| O serviço de domínio precisa chamar sistema externo | Declare uma abstração no domínio, implemente na infraestrutura, e entregue ao serviço (ou deixe o serviço de aplicação buscar o dado e passá-lo) | Serviço puro |
| A criação usa só argumentos e uma invariante simples | Construtor ou método de criação nomeado | Fábrica |
| A criação gera identidade, escolhe variante, consulta colaboradores ou monta agregado com várias partes | Fábrica dedicada (objeto ou método) | Método de criação nomeado |
| A fábrica dependeria de colaborador de infraestrutura | Serviço de aplicação reúne insumos e chama a fábrica pura | Fábrica no domínio |
| Dados vêm do armazenamento | Caminho de reconstituição separado, sem regras de criação nem eventos | Caminho de criação |
| O critério é usado em um só lugar e é simples | Condicional comum ou método do objeto | Especificação |
| O critério se repete, é nomeado pelo negócio ou combinado | Especificação | Método do objeto |
| Poucos critérios, sem novos em tempo de execução | Especificação codificada | Parametrizada |
| Varia só em valores (limite, faixa) | Especificação parametrizada | Composta |
| Usuário ou negócio monta combinações livremente | Especificação composta (`e`, `ou`, `não`) | Parametrizada |
| É preciso explicar por que um candidato não satisfaz | Composta com especificação parcialmente satisfeita | `satisfeitaPor` simples |
| É preciso saber se uma exigência cobre outra sem candidato | Subsunção | `satisfeitaPor` |
| A regra é algoritmo intercambiável reconhecido pelo negócio | Política (estratégia nomeada) | Condicional local |
| Vários agregados mudam e a consistência pode ser eventual | Evento de domínio com tratador separado ([15](./15-eventos-de-dominio-no-codigo.md)) | Serviço de domínio em uma transação, como exceção registrada ([13](./13-agregados.md), regra 16) |

> Nota (posição minoritária): a regra de ouro "serviço de domínio não acessa repositório" não é unânime. Uma corrente permite que o serviço de domínio dependa de abstração de repositório quando o caso de uso não consegue carregar de forma razoável os dados entre agregados; outra, dominante neste tópico, mantém o serviço puro e deixa o serviço de aplicação carregar e passar os dados. Adote a posição dominante e relaxe só com justificativa registrada.

> Nota (posição minoritária): o duplo despacho de parâmetro é a preferência aqui, mas há quem aceite referenciar serviços **puros** diretamente dentro da entidade, e há quem permita que o agregado raiz consuma o serviço injetado. O ponto comum a todos: serviços **impuros** (que dependem do mundo externo) não entram em entidades por campo.

> Nota (posição minoritária): parte da literatura trata a fábrica como objeto sem papel no domínio, e parte atribui a ela a guarda de invariantes. A posição adotada: a regra de validade fica no objeto (ou em um único ponto de criação); a fábrica monta e fornece insumos.

## Checklist

**Ao planejar**

- [ ] Para cada operação nova, perguntei se ela é método de entidade ou valor antes de pensar em serviço.
- [ ] Nomeei o serviço de domínio com termo da linguagem ubíqua e escrevi o contrato (pré e pós-condições) no vocabulário do domínio.
- [ ] Defini a fronteira entre serviço de domínio, de aplicação e de infraestrutura para o caso de uso.
- [ ] Decidi se a dependência externa vira parâmetro (duplo despacho), abstração declarada no domínio, ou dado já carregado pela aplicação.
- [ ] Para cada criação complexa, listei as invariantes e o ponto único em que são verificadas.
- [ ] Defini separadamente a criação e a reconstituição.
- [ ] Para cada critério repetido, avaliei se vale especificação e em qual degrau (codificada, parametrizada, composta).
- [ ] Nomeei os módulos com conceitos do domínio.

**Ao revisar**

- [ ] O serviço de domínio não tem campos mutáveis nem estado entre chamadas.
- [ ] Nenhum serviço de domínio recebe DTO, usuário corrente, nem controla transação.
- [ ] Não há serviço de domínio que só encadeia chamadas; essa lógica está na aplicação.
- [ ] Entidades e valores têm comportamento; os serviços não leem e gravam todos os campos deles.
- [ ] O agregado recebe serviços por parâmetro; o serviço só lê o agregado.
- [ ] A fábrica não duplica a verificação de invariantes do objeto.
- [ ] A reconstituição não reaplica regras de criação e não emite eventos de criação.
- [ ] Nenhum cliente instancia diretamente as classes concretas que a fábrica deveria esconder.
- [ ] Cada especificação tem responsabilidade única (`satisfeitaPor`, combinadores) e não é uma entidade disfarçada.
- [ ] Operações de composição devolvem novas especificações.
- [ ] Há teste para cada folha de especificação, para cada combinação com `não` e `ou`, e para a fronteira dos limites.
- [ ] O tamanho dos serviços de domínio não está crescendo mais rápido que o das entidades.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Entidades com apenas leitura e gravação de campos e serviços com todos os `se` | Mover comportamento para entidades e valores; serviço só onde não há dono natural |
| Serviço de domínio chamado `Gerenciador`, `Processador`, `Helper` | Renomear para o conceito do negócio; se não achar nome, o conceito falta |
| Todo caso de uso vira um serviço de domínio | Separar orquestração (aplicação) de decisão (domínio) |
| Serviço de domínio recebe e devolve DTO | Receber e devolver objetos do modelo; DTO fica na borda |
| Serviço de domínio chama banco, fila ou sistema externo diretamente | Abstração declarada no domínio ou dado carregado pela aplicação |
| Entidade com campo para serviço injetado por contêiner | Passar o serviço como parâmetro do método (duplo despacho) |
| Serviço de domínio com estado em campo (cache, contador) | Retirar o estado; guardar no modelo ou na infraestrutura |
| Interface de serviço com uma só implementação sem necessidade | Classe concreta; interface só quando houver variação ou isolamento de infraestrutura |
| Serviço de aplicação com a regra de negócio, duplicada em duas entradas | Extrair a regra para o modelo ou serviço de domínio |
| Construtor público que o cliente chama com dez argumentos e invariante fora dele | Criação nomeada ou fábrica com invariante no objeto |
| Fábrica com a verificação de invariantes que o objeto também tem | Deixar a verificação em um só lugar |
| Carga do armazenamento que chama a criação com validação e emite eventos | Caminho de reconstituição separado |
| Fábrica para criar objeto trivial de dois campos | Construtor |
| Especificação usada uma só vez, sem nome de negócio | Condicional ou método do objeto |
| Especificação que acumula atributos do objeto especificado | Separar: o objeto tem comportamento, a especificação só testa |
| Arcabouço composto de especificações sem nenhuma combinação real | Voltar para codificada ou parametrizada |
| Especificação parametrizada com dezenas de parâmetros | Quebrar em folhas atômicas e compor |
| Especificação que muda de estado depois de criada | Torná-la imutável; combinar gera nova |
| Mesma condicional sobre o mesmo critério em vários métodos | Nomear como política ou especificação |
| Módulos por tipo técnico (`entidades`, `servicos`, `fabricas`) | Módulos por conceito do domínio |
| Serviço de domínio com mais de uma responsabilidade de negócio e centenas de linhas | Reexaminar o modelo: valor, política, especificação ou novo agregado |

## Exemplo agnóstico

Pseudocódigo. Domínio: cobrança com saldo, transferência entre contas e envio de carga a contêiner.

**1. Serviço de domínio: transferência entre duas contas.** A regra envolve dois agregados e nenhum é dono natural. O serviço é sem estado e recebe os agregados.

```
servico TransferenciaDeFundos
    operacao transferir(origem: Conta, destino: Conta, valor: Dinheiro)
        # decisão de negócio: ordem e regra
        se origem.id == destino.id entao lancar MesmaConta
        se origem.moeda != destino.moeda entao lancar MoedaIncompativel
        origem.sacar(valor)        # a conta protege o próprio saldo (invariante)
        destino.depositar(valor)
```

O serviço de aplicação carrega as contas, chama o serviço, grava e controla a transação. O padrão é alterar um agregado por transação ([13](./13-agregados.md), regra 3). Este exemplo é a exceção (a) da regra 16 do mesmo tópico: o negócio exige que débito e crédito valham juntos, e uma conta não contém a outra. Condições: as duas contas no mesmo armazenamento transacional, versão conferida em cada uma, gravação em ordem fixa de identificador e a exceção registrada. As outras exceções aceitas estão na mesma regra: módulos de um monolito de banco único sem extração planejada, criação em lote, falta de mecanismo assíncrono e transação global imposta. Se a consistência entre as contas puder ser eventual, prefira evento de domínio e dois tratadores.

```
servicoDeAplicacao TransferirFundos
    executar(comando)
        iniciarTransacao
            origem  = contas.obter(comando.idOrigem)
            destino = contas.obter(comando.idDestino)
            TransferenciaDeFundos.transferir(origem, destino, comando.valor)
            para cada c em ordenarPorId([origem, destino]):   # ordem fixa evita impasse entre transferências cruzadas
                contas.salvar(c)                              # condicionada à versão lida
        confirmar                                             # conflito em qualquer uma desfaz as duas
```

Se o chamador puder repetir o comando, o identificador da operação é reservado nesta mesma transação ([idempotência](../resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito.md)); sem isso, a repetição transfere duas vezes.

**2. Duplo despacho: o agregado usa um cálculo sem depender de infraestrutura.**

```
interface CalculadoraDeSaldo
    calcular(taxa: Taxa): Dinheiro        # sem efeito colateral

agregado Taxa
    registrarPagamento(pagamento, calc: CalculadoraDeSaldo)
        self.pagamentos.adicionar(pagamento)
        self.saldo = calc.calcular(self)   # serviço lê o agregado; só o agregado grava seu saldo
```

O chamador não precisa "lembrar" de atualizar o saldo, a assinatura revela o que é necessário, e o teste passa uma calculadora falsa.

**3. Fábrica: criação e reconstituição separadas.**

```
fabrica FabricaDeReserva
    constructor(geradorDeId, politicaDePreco)

    criar(pedido): Reserva
        id    = geradorDeId.proximo()
        preco = politicaDePreco.cotar(pedido)
        # a regra de validade fica no objeto
        retorna Reserva.nova(id, pedido.cliente, pedido.itens, preco)   # lança se violar invariante

    reconstituir(registro): Reserva
        se registro.itens.vazio entao lancar RegistroCorrompido   # só dano estrutural
        retorna Reserva.restaurar(registro.id, registro.cliente, registro.itens, registro.preco, registro.estado)
        # não reaplica regras de criação, não emite evento de criação
```

**4. Especificação composta: validar carga em contêiner.**

```
interface Especificacao<T>
    satisfeitaPor(candidato: T): booleano
    e(outra): Especificacao<T>   = Conjuncao(self, outra)
    ou(outra): Especificacao<T>  = Disjuncao(self, outra)
    nao(): Especificacao<T>      = Negacao(self)

classe TemperaturaMaxima(limite) implementa Especificacao<Conteiner>
    satisfeitaPor(c) = c.mantemAbaixoDe(limite)

classe HigienicoParaAlimento implementa Especificacao<Conteiner>
    satisfeitaPor(c) = c.eHigienicoParaAlimento()

especificacaoDeArmazenamentoDeCongelado =
    HigienicoParaAlimento().e(TemperaturaMaxima(-4))

carga.exigeArmazenamento(especificacaoDeArmazenamentoDeCongelado)
se !carga.armazenamento.satisfeitaPor(conteiner) entao recusar
```

A mesma especificação serve para validar a atribuição, selecionar contêineres candidatos e orientar a busca de um contêiner sob encomenda. Para traduzi-la em consulta ao armazenamento, ver [18](./18-repository.md).

**5. Política como objeto.**

```
interface PoliticaDeAtraso
    estaAtrasada(entrega): booleano

classe Entrega
    estaAtrasada(politica: PoliticaDeAtraso) = politica.estaAtrasada(self)
```

A política é passada ao agregado (duplo despacho) e a regra de atraso muda sem tocar a entrega.

## Referências

**Livros**

- Eric Evans, *Domain-Driven Design: Tackling Complexity in the Heart of Software*, caps. 5 (Services, Modules), 6 (Factories), 9 e 10 (Specification, Strategy/Policy, Supple Design) (não aberto: citado por conhecimento consolidado); confirmado pela síntese do próprio autor em https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf e pela explicação de Khorikov abaixo — embasa: definição de serviço, módulos, fábricas, contrato e linguagem ubíqua, política como estratégia nomeada.
- Vaughn Vernon, *Implementing Domain-Driven Design*, cap. 7 (Services) e cap. 11 (Factories) (não aberto: citado por conhecimento consolidado; páginas da editora retornaram acesso negado); confirmado por Khorikov e Xebia abaixo — embasa: serviço de aplicação carrega o agregado e obtém serviços de domínio, serviço de domínio sem estado, interface separada.
- Scott Millett, Nick Tune, *Patterns, Principles, and Practices of Domain-Driven Design*, caps. 17 (Domain Services) e 20 (Factories) (não aberto: citado por conhecimento consolidado; páginas da editora retornaram acesso negado) — embasa: serviço de domínio e fábrica como blocos de baixo uso necessário.

**Artigos/papers**

- Eric Evans e Martin Fowler, *Specifications* — https://www.martinfowler.com/apsupp/spec.pdf — embasa: usos (validação, seleção, construção sob encomenda), estratégias codificada/parametrizada/composta, composição lógica, subsunção, parcialmente satisfeita, quando não usar, desempenho em consulta.
- Eric Evans, *Domain-Driven Design Reference: Definitions and Pattern Summaries* — https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf — embasa: definição de Service, Module, Factory, funções sem efeito colateral e interfaces que revelam intenção.

**Blogs**

- Vladimir Khorikov, *Domain services vs Application services* — https://enterprisecraftsmanship.com/posts/domain-vs-application-services/ — embasa: critérios práticos (encadear operações não é regra de negócio; decisão dependente de dado externo; serviço puro × impuro; entidades não recebem serviço impuro).
- Jimmy Bogard, *Strengthening your domain: The double dispatch pattern* — https://lostechies.com/jimmybogard/2010/03/30/strengthening-your-domain-the-double-dispatch-pattern/ — embasa: duplo despacho entre agregado e serviço, parâmetro em vez de injeção, serviço sem efeito colateral.
- Xebia, *Domain-Driven Design part 2: application services and domain services* — https://xebia.com/blog/domain-driven-design-part-2-application-services-and-domain-services/ — embasa: papéis de serviço de domínio e de aplicação, domínio serve vários agregados.
- ABP, *App Services vs Domain Services* — https://abp.io/community/articles/app-services-vs-domain-services-4dvau41u — embasa: armadilhas de serviço de domínio (DTO, autorização, nomes genéricos, consultas) e a tensão sobre acesso a repositório.
- Three Dots Labs, *Factory Pattern* — https://academy.threedots.tech/knowledge/factory-pattern/ — embasa: fábrica versus construtor, criação versus reconstituição, papel do repositório.
- Kinda Technical, *Factory Patterns: Creating Complex Aggregates and Reconstitution from Persistence* — https://kindatechnical.com/domain-driven-design/lesson-56-factory-patterns-creating-complex-aggregates-and-reconstitution.html — embasa: invariante em um só ponto, reconstituição sem regras de criação nem eventos, rejeição só de dano estrutural.
- Functorium, *Domain Services* — https://hhko.github.io/Functorium/guides/domain/09-domain-services/ — embasa: estado versus pureza (Evans exige ausência de estado, não ausência de E/S), serviço de domínio entre vários agregados.

**Sites/guias de referência**

- Martin Fowler, *Anemic Domain Model* — https://martinfowler.com/bliki/AnemicDomainModel.html — embasa: risco de esvaziar o modelo ao concentrar lógica em serviços; camada de serviços fina.
