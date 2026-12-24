---
assunto: design-de-codigo
topico: injecao-de-dependencia
resumo: Como um objeto recebe seus colaboradores de fora (injeção de dependência), onde o grafo é montado (raiz de composição), como gerir ciclos de vida e quais práticas degradam o design (localizador de serviços, contexto ambiente, construtor inchado).
quando_ler: ao decidir como uma classe obtém colaboradores, ao montar o ponto de entrada de uma aplicação, ao avaliar um contêiner de injeção, ao revisar um construtor com muitos parâmetros ou ao tornar código testável.
relacionados: [design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/06-principios-solid, design-de-codigo/08-paradigma-funcional-e-imutabilidade, design-de-codigo/10-padroes-de-projeto-gof, design-de-codigo/22-code-smells, design-de-codigo/24-codigo-legado-e-costuras, design-de-codigo/26-calibragem-do-design-ao-contexto, arquitetura-e-estilos, testes-e-qualidade, infraestrutura-e-runtime, seguranca-por-design]
---
# Injeção de dependência e inversão de controle

## Conceitos

Três termos distintos costumam ser confundidos. Separe-os sempre.

| Termo | O que é | Nível |
|---|---|---|
| **Inversão de controle (IoC)** | Característica geral de frameworks: o código genérico controla o fluxo e chama o código da aplicação em pontos de extensão (princípio de Hollywood: "não nos chame, nós chamamos você"). Aparece como callbacks, eventos, métodos-gancho de classe base (método-modelo), interfaces de ciclo de vida. | Ideia geral |
| **Princípio da inversão de dependência (DIP)** | Módulos de alto nível não dependem de módulos de baixo nível; ambos dependem de abstrações, e a abstração pertence ao consumidor. Regra de projeto sobre *para onde apontam as dependências*. Detalhado em [Princípios SOLID](./06-principios-solid/INDICE.md). | Princípio |
| **Injeção de dependência (DI)** | Técnica: o objeto **recebe** seus colaboradores de fora em vez de criá-los ou procurá-los. É uma das formas de IoC aplicada à *obtenção de colaboradores*. | Técnica |

Relação: o DIP diz que a dependência deve apontar para uma abstração; a DI é o mecanismo que entrega a implementação concreta a quem declarou a abstração; IoC é o termo guarda-chuva (a ponto de ser considerado genérico demais para descrever só a DI, razão pela qual o nome "injeção de dependência" foi proposto). Um contêiner de injeção é uma biblioteca auxiliar **opcional**: DI não exige contêiner.

**Problema que resolve.** Sem DI, uma classe instancia ou localiza suas dependências e fica presa a implementações concretas, a configuração específica de ambiente e a efeitos externos. Isso impede substituição (testes, variações de implantação, decoradores), esconde dependências e espalha decisões de montagem pela base. A DI separa **uso** de **configuração/montagem**: a classe declara o que precisa; outro lugar decide qual implementação entregar. Esta separação é o ganho central; a escolha entre as técnicas é secundária.

**Formas de injeção**

- **Por construtor**: dependências obrigatórias chegam ao criar o objeto. O objeto nasce válido, os campos podem ser imutáveis, as dependências ficam visíveis na assinatura.
- **Por método**: a dependência chega como argumento da operação. Serve quando o colaborador varia a cada chamada ou é, na prática, dado de contexto da operação.
- **Por propriedade (setter)**: a dependência é atribuída depois da construção. Serve a dependência **opcional** com padrão local seguro; cria acoplamento temporal (objeto utilizável antes de configurado).
- **Por interface**: o componente implementa uma interface "injetora" que o montador chama. Invasiva (exige interfaces extras por dependência); rara.

**Raiz de composição (composition root).** Local único, o mais próximo possível do ponto de entrada do processo, onde os módulos são compostos e o grafo de objetos é montado. É infraestrutura da aplicação, não código de negócio. Cada aplicação/processo tem uma; bibliotecas e frameworks não têm.

**DI pura × contêiner.** *DI pura* é montar o grafo à mão no código, usando os princípios e padrões de DI sem biblioteca de contêiner. *Contêiner* é uma biblioteca que resolve o grafo a partir de registros (explícitos ou por convenção) e gere ciclos de vida.

**Dependência volátil × estável.**

- *Volátil*: exige configurar ambiente de execução (processo externo, arquivo, rede, banco), tem comportamento não determinístico (hora, aleatoriedade), ou ainda está em desenvolvimento/pode ser substituída. Deve ser injetada atrás de abstração.
- *Estável*: determinística, já existente, sem expectativa de mudança incompatível (por exemplo, funções puras de biblioteca padrão, tipos de valor, estruturas de dados). Pode ser usada diretamente; injetar é cerimônia sem retorno. A estabilidade é por exclusão: o que não é volátil é estável. Um tipo que depende de uma dependência volátil torna-se volátil também.

**Ciclos de vida (lifestyles).**

- *Único (singleton)*: uma instância para todo o processo; deve ser segura para uso concorrente.
- *Por escopo (por requisição/unidade de trabalho)*: uma instância por escopo lógico, compartilhada dentro dele.
- *Transitório*: nova instância para cada consumidor; nunca compartilhada.
- **Dependência cativa (captive dependency)**: componente de vida longa que retém componente de vida curta além do momento em que este deveria ser liberado; o de vida curta passa a viver tanto quanto o de vida longa (ex.: um serviço único que guarda uma unidade de trabalho não segura para concorrência, que passa a ser compartilhada entre requisições).

**Costura (seam).** Ponto onde se pode trocar o comportamento sem editar o código no ponto: a DI cria costuras explícitas em torno das dependências voláteis (ver [Trabalho com código legado: costuras](./24-codigo-legado-e-costuras.md)).

**Estilo funcional.** Em função, a "dependência" é um parâmetro. Passar funções como argumentos e **aplicação parcial** (fixar os primeiros argumentos) equivale à injeção por construtor: a função parcialmente aplicada é o objeto com campos preenchidos. Mas dependências são, em geral, impuras (não determinísticas ou com efeitos); injetá-las numa função a torna impura. A alternativa funcional é a **rejeição de dependências**: a lógica de decisão recebe dados (entrada direta) e devolve um valor que codifica a decisão (saída direta); a borda da aplicação lê, chama a função pura e executa o efeito (sanduíche impuro-puro-impuro). Ver [Paradigma funcional e imutabilidade](./08-paradigma-funcional-e-imutabilidade/INDICE.md).

**Fora de escopo aqui.** Princípio DIP em si: [Princípios SOLID](./06-principios-solid/INDICE.md). Portas e adaptadores e a regra de dependência arquitetural: [arquitetura-e-estilos](../arquitetura-e-estilos/). Dublês de teste e estratégia de testes: [testes-e-qualidade](../testes-e-qualidade/). Configuração em runtime: [infraestrutura-e-runtime](../infraestrutura-e-runtime/); segredos: [seguranca-por-design](../seguranca-por-design/). Padrões criacionais (fábrica abstrata, construtor, singleton como padrão): [Padrões de projeto GoF](./10-padroes-de-projeto-gof/INDICE.md).

## Regras

### Formas de injeção

1. **DEVE** usar injeção por construtor como forma padrão para dependências obrigatórias. Porque: o objeto nasce válido, campos podem ser imutáveis e as dependências ficam visíveis na assinatura, o que dá feedback em tempo de compilação a consumidores e mantenedores.
2. **DEVE** limitar o construtor a verificar argumentos (rejeitar nulo) e guardá-los em campos; **sem lógica, sem E/S, sem criar objetos colaboradores**. Porque: o construtor que faz trabalho real impede criar o objeto em teste e torna a montagem custosa e imprevisível.
3. **DEVERIA** usar injeção por método quando a dependência (ou o dado de contexto) varia a cada chamada ou pertence à operação, não ao ciclo de vida do objeto. Porque: evita campo que muda de significado entre chamadas e evita manter estado por chamada.
4. **DEVERIA** usar injeção por propriedade apenas para dependência genuinamente opcional com padrão local seguro (por exemplo, um objeto nulo que não faz nada). Porque: dependência obrigatória por propriedade cria acoplamento temporal e permite objeto semiconfigurado.
5. **EVITAR** injeção por interface. Porque: cada dependência exige interface injetora adicional e prende o componente ao protocolo do montador.
6. **EVITAR** construtor sobrecarregado com implementação padrão concreta de outro módulo ("injeção bastarda"). Porque: prende o consumidor ao módulo do padrão, impede que o montador conheça todas as dependências e esconde decisões de composição.

### Raiz de composição

7. **DEVE** montar o grafo de objetos em um único lugar, o mais próximo possível do ponto de entrada do processo. Porque: compor cedo limita opções futuras; o código de aplicação só deve depender de injeção, nunca compor.
8. **DEVE** manter a referência ao contêiner (se houver) **apenas** na raiz de composição. Porque: módulo que conhece o contêiner vira localizador de serviços e acopla-se a ele.
9. **DEVE** dar raiz de composição só a aplicações; bibliotecas e frameworks **NÃO DEVEM** ter raiz, nem registrar seus próprios tipos em contêiner do consumidor. Porque: o consumidor precisa poder escolher implementações e decoradores; auto-registro acopla módulos entre si e ao contêiner.
10. **DEVERIA** oferecer a bibliotecas uma fachada de conveniência (encadeamento de construtores ou construtor fluente) em vez de dependências padrão escondidas. Porque: simplifica o uso sem tirar o controle do consumidor.
11. **DEVE** liberar recursos descartáveis a partir da raiz (ou do escopo que os criou). Porque: quem cria é dono do ciclo de vida; consumidores que recebem por injeção não devem descartar o que não criaram.
12. **DEVERIA** usar uma fábrica abstrata injetada quando o consumidor precisa criar instâncias sob demanda, em quantidade variável ou com valor conhecido só em runtime. Porque: mantém a dependência visível e evita acessar o contêiner.
13. **EVITAR** compor cedo para economizar recursos; usar construção preguiçosa (decorador ou proxy de carga tardia) para dependências caras e raramente usadas, ainda dentro da raiz. Porque: o custo de composição raramente importa e a inicialização preguiçosa preserva a montagem centralizada.

### Contêiner × injeção manual

14. **DEVERIA** começar por DI pura e adotar contêiner quando o uso for sofisticado, baseado em **convenções** (registro automático por varredura). Porque: DI pura é simples, totalmente tipada e dá erro em compilação; contêiner traz manutenção baixa em bases grandes, ao custo de curva de aprendizado e erros em runtime.
15. **EVITAR** registro explícito tipo a tipo num contêiner. Porque: é mais verboso que DI pura, exige conhecer a API do contêiner, e perde a verificação em compilação, sem a vantagem das convenções.
16. **DEVERIA** executar a verificação do grafo (resolver todos os raízes e checar ciclos de vida) em teste ou na partida quando houver contêiner. Porque: misconfiguração só aparece em runtime e deve falhar cedo.

### Ciclos de vida

17. **DEVE** garantir que um componente nunca retenha dependência de vida mais curta que a sua (única → por escopo/transitório não seguro; por escopo → transitório compartilhado). Porque: gera dependência cativa, com estado compartilhado indevido, erros de concorrência e vazamento de recursos.
18. **DEVERIA** reduzir o ciclo de vida do consumidor, ampliar o da dependência (se for segura para concorrência) ou injetar uma fábrica quando houver incompatibilidade. Porque: são as três saídas legítimas; esconder o problema com exceção de configuração não resolve.
19. **DEVERIA** preferir poucos ciclos de vida (único e transitório) e projetar componentes não descartáveis quando possível. Porque: reduz a superfície de erros de descarte e de escopo.
20. **DEVE** tornar seguro para concorrência todo componente registrado com vida única. Porque: ele será usado por múltiplas threads/requisições simultâneas.

### Antipadrões e sinais de projeto

21. **EVITAR** localizador de serviços (consulta a um repositório global ou injetado de "tudo", pedindo `resolver(Tipo)` no corpo dos métodos). Porque: esconde as dependências, falha em runtime (não em compilação), torna impossível saber se uma mudança quebra código existente e exige reiniciar estado estático entre testes.
22. **EVITAR** contexto ambiente (acessor estático global para relógio, usuário atual, registro de logs). Porque: é dependência oculta com estado global, acoplamento temporal e testes que interferem entre si; **injete** o relógio, o provedor de usuário etc. Exceção estreita: preocupação transversal genuína onde injetar polui tudo, com padrão seguro e sem estado mutável compartilhado.
23. **EVITAR** o "controle obsessivo" (control freak): criar dependências voláteis com `novo`, chamar fábricas estáticas ou ter construtor alternativo que cria padrão concreto, dentro do consumidor. Porque: a classe retém o controle da escolha e fica impossível substituir.
24. **DEVE** tratar construtor com muitos parâmetros como **sintoma** de excesso de responsabilidades (violação de responsabilidade única), não como problema de DI. Porque: a correção está no design da classe, não na ferramenta.
25. **EVITAR** esconder o excesso de parâmetros atrás de objeto de parâmetros ou "catálogo de dependências". Porque: apenas disfarça o cheiro e o catálogo viola segregação de interface (cada consumidor usa subconjuntos diferentes).
26. **DEVERIA** injetar apenas dependências **voláteis**; usar diretamente as estáveis. Porque: abstrair o que não varia multiplica interfaces de implementação única e cerimônia.
27. **DEVERIA**, em lógica de decisão pura, preferir receber dados e devolver decisões em vez de injetar dependências impuras. Porque: separa decisão de efeito, simplifica testes (valores em vez de dublês) e deixa visível onde ocorrem efeitos.

### Testes e configuração

28. **DEVERIA** deixar as costuras de substituição para testes serem as mesmas da produção (os parâmetros do construtor), sem construtor ou propriedade criados só para teste. Porque: construtor "para teste" é design degradado e deixa a produção sem cobertura da composição real.
29. **DEVERIA** preferir montagem em código como base e, se for preciso, camada opcional de configuração externa por cima. Porque: código é mais claro, refatorável e verificável pelo compilador; arquivos por componente proliferam e saem de sincronia.
30. **DEVE** separar configuração (escolha das implementações) de uso (lógica de negócio). Porque: é o princípio mais importante da técnica; permite implantações diferentes sem tocar nas classes.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Dependência obrigatória e estável durante a vida do objeto | Injeção por construtor | — |
| Colaborador ou dado muda a cada chamada | Injeção por método (argumento) | Construtor |
| Dependência opcional com padrão seguro (ex.: objeto nulo) | Propriedade com padrão no próprio módulo | Construtor com objeto nulo explícito |
| O consumidor precisa criar instâncias em runtime ou em quantidade variável | Fábrica abstrata injetada | Passar o valor de runtime como argumento de método |
| Dependência é estável (determinística, sem efeito externo, já existe) | Usar diretamente | — |
| Dependência é volátil (E/S, hora, aleatório, sob desenvolvimento) | Abstração + injeção | — |
| Aplicação pequena/média, grafo cabe na cabeça da equipe | DI pura na raiz de composição | Contêiner por convenção |
| Muitos tipos novos por mês, convenções claras, equipe dominando o contêiner | Contêiner com registro por convenção, só na raiz | DI pura dividida em módulos de composição |
| Vida única precisaria de dependência por escopo | Reduzir o consumidor a escopo/transitório ou injetar fábrica | Ampliar a dependência se for segura para concorrência |
| Construtor com mais de ~4 parâmetros | Procurar preocupações transversais para decoradores; agrupar em fachada; dividir responsabilidades | Aceitar só se a classe for legitimamente de coordenação |
| Função pura precisa de dado externo | Receber o dado como parâmetro (entrada direta) | Injetar função (aplicação parcial) na borda impura |
| Biblioteca reutilizável consumida por outras aplicações | Injeção por construtor; sem raiz própria; fachada opcional | — |
| Código legado cria colaborador com `novo` internamente | Extrair costura e injetar progressivamente ([código legado](./24-codigo-legado-e-costuras.md)) | — |

> Nota (posição minoritária): Fowler (2004) defende que, em código de **aplicação** onde o custo de depender do localizador é baixo, o localizador de serviços é equivalente à injeção e tem leve vantagem pela simplicidade de comportamento; reserva a injeção para componentes reutilizados por terceiros. A posição dominante na literatura posterior (Seemann e van Deursen) trata o localizador como antipadrão por esconder dependências e deslocar erros para runtime; esta base adota a posição dominante. Também minoritária: comunidades que preferem injeção por propriedade como padrão; a fonte original aceita migrar do construtor para propriedade quando há muitos parâmetros, mas a posição dominante trata muitos parâmetros como sintoma de design, não motivo para mudar de forma.

> Nota (divergência sobre injeção excessiva): argumenta-se que injetar por construtor dependências usadas só em alguns caminhos paga custo de criação sem necessidade. A resposta dominante não é trocar por localizador ou fábrica, e sim compartilhar instância de vida única ou envolver a dependência cara em decorador de carga preguiçosa.

## Checklist

**Ao planejar**

- [ ] Identificadas as dependências voláteis (E/S, hora, aleatoriedade, serviços externos, módulos ainda inexistentes) e estáveis.
- [ ] Cada dependência volátil tem abstração pertencente ao consumidor ([SOLID](./06-principios-solid/INDICE.md)).
- [ ] Definido o ponto de entrada de cada processo e, nele, a raiz de composição.
- [ ] Decidido DI pura × contêiner, com critério (tamanho do grafo, convenções, equipe).
- [ ] Definidos os ciclos de vida de cada componente com estado (único, escopo, transitório) e quem descarta o quê.
- [ ] Previstas as costuras de teste usando as mesmas entradas da produção.
- [ ] Decidido como lidar com dados de runtime (argumento de método ou fábrica).

**Ao revisar**

- [ ] Nenhuma classe fora da raiz de composição usa `novo` para criar dependência volátil.
- [ ] Nenhuma classe fora da raiz referencia o contêiner nem recebe localizador.
- [ ] Construtores só guardam e validam argumentos; sem E/S ou lógica.
- [ ] Nenhuma dependência obrigatória por propriedade.
- [ ] Nenhum acessor estático global para relógio, usuário, registro de eventos ou configuração.
- [ ] Construtores com muitos parâmetros foram tratados como sintoma e analisados para divisão.
- [ ] Ciclos de vida compatíveis: nada de vida longa retendo vida curta.
- [ ] Componentes únicos são seguros para concorrência.
- [ ] Descarte feito por quem criou.
- [ ] Verificação do grafo (resolve tudo, detecta ciclos de vida) existe em teste ou na partida.
- [ ] Interfaces com uma única implementação são justificadas por volatilidade, não por hábito.
- [ ] Biblioteca não tem raiz de composição nem registra tipos em contêiner alheio.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Corpo de método chama `resolver(Tipo)` ou `Localizador.obter(...)` | Injeção por construtor das dependências específicas; contêiner só na raiz |
| Construtor padrão sem parâmetros que "funciona", mas falha com "não registrado" em runtime | Construtor explícito com as dependências; remover o padrão escondido |
| Classe com `novo ConcretaVolatil()` no corpo ou no construtor | Receber a abstração pelo construtor; montar na raiz |
| Construtor alternativo que usa implementação padrão concreta de outro módulo | Remover; manter um único construtor; padrão fica na raiz ou em fachada da biblioteca |
| Acesso estático a relógio, usuário atual ou configuração global em lógica de negócio | Injetar provedor de relógio/usuário; tornar explícito |
| Construtor com 6+ parâmetros | Extrair preocupações transversais como decoradores; agrupar clusters em fachada; dividir a classe |
| Objeto de parâmetros ou "catálogo de serviços" injetado só para reduzir a lista | Desfazer; tratar a causa (responsabilidades demais) |
| Serviço de vida única que guarda unidade de trabalho/conexão não segura para concorrência | Reduzir o ciclo de vida do serviço ou injetar fábrica; checar a vida de cada nó do grafo |
| Contêiner referenciado em controladores/serviços de negócio | Mover tudo para a raiz; usar fábrica abstrata onde preciso |
| Módulos que registram seus próprios tipos no contêiner global | Centralizar registros na raiz da aplicação |
| Interface por classe, com uma só implementação, para tipos estáveis | Remover a interface; usar diretamente |
| Construtor ou setter criado "só para teste", ignorado pela produção | Usar o mesmo construtor; se não couber, refatorar a dependência |
| Dependência obrigatória por propriedade; objeto usado antes de configurado | Passar a construtor |
| Classe recebe o contêiner/localizador "por injeção" | Equivale a localizador; injetar as dependências concretas |
| Arquivo de configuração por componente, fora de sincronia com o código | Montagem em código como base; configuração externa só para o que varia entre implantações |
| Lógica de decisão pura recebe e chama repositório injetado | Passar dados como parâmetro; devolver decisão; efeito na borda |
| Teste precisa reiniciar estado estático entre casos | Eliminar localizador/contexto estático; injetar |

## Exemplo agnóstico

Alvo: caso de uso de confirmação de pedido. Dependências voláteis: fábrica de unidades de trabalho, gateway de pagamento, relógio. Dependência estável: cálculo de total (função pura sobre valores).

A cobrança é remota e fica fora da transação. Por isso o caso de uso tem duas transações curtas: uma registra a tentativa e congela o pedido, a outra registra o resultado.

```
// ---- Código de negócio: só declara o que precisa (construtor), sem novo, sem localizador ----

interface UnidadesDeTrabalho { nova(): UnidadeDeTrabalho }      // cada unidade expõe `pedidos`, confirmar(), descartar()
interface GatewayPagamento   { cobrar(valor, meio, chave): ResultadoCobranca }  // mesma chave = mesma cobrança
interface Relogio            { agora(): Instante }

classe ConfirmarPedido {
    campos somente-leitura: unidades, pagamentos, relogio

    construtor(unidades, pagamentos, relogio) {
        // só guarda e valida; nada mais
        this.unidades   = exigirNaoNulo(unidades)
        this.pagamentos = exigirNaoNulo(pagamentos)
        this.relogio    = exigirNaoNulo(relogio)
    }

    executar(idPedido, meio) {
        // 1) transação curta: valida o estado e registra a tentativa antes de cobrar
        com un = unidades.nova() {                  // sair do bloco sem confirmar() descarta
            p = un.pedidos.buscar(idPedido)
            se p.estado == CONFIRMADO: retorna APROVADO              // repetição: não cobra de novo
            se p.estado == RASCUNHO {
                // calcularTotal é estável: usado direto, não injetado
                p.iniciarCobranca(calcularTotal(p.itens), meio)      // AGUARDANDO_PAGAMENTO, tentativa + 1
                un.pedidos.salvar(p)                                 // itens não mudam mais nesse estado
                un.confirmar()
            } senão se p.estado != AGUARDANDO_PAGAMENTO: falhar(EstadoNaoPermiteConfirmar)
            c = p.cobrancaAtual                     // {tentativa, valor, meio}; se já aguardava, retoma a mesma
        }

        // 2) chamada remota, sem transação aberta
        r = pagamentos.cobrar(c.valor, c.meio, chave = idPedido + ":" + c.tentativa)

        // 3) transação curta: relê e registra o resultado
        com un = unidades.nova() {
            p = un.pedidos.buscar(idPedido)
            // aprovado -> CONFIRMADO; recusado -> RASCUNHO; sem efeito se a tentativa já foi resolvida
            se p.registrarResultado(c.tentativa, r, relogio.agora()) {
                un.pedidos.salvar(p)
                un.confirmar()
            }
        }
        retorna r
    }
}

// ---- Decoradores para preocupações transversais (reduzem parâmetros) ----
classe PagamentoComRepeticao implementa GatewayPagamento {
    // só é seguro porque cobrar() é idempotente pela chave, repassada igual em toda tentativa
    construtor(interno: GatewayPagamento, politica) { ... }
}
classe PagamentoComRegistro implementa GatewayPagamento {
    construtor(interno: GatewayPagamento, registro) { ... }
}

// ---- Raiz de composição: único lugar com `novo` de volatilidades ----

funcao principal() {
    config   = lerConfiguracao()                           // detalhe de ambiente fica aqui
    registro = novo RegistroDeEventos(config.registro)
    relogio  = novo RelogioDoSistema()                     // único: sem estado, seguro p/ concorrência
    gateway  = novo PagamentoComRegistro(
                   novo PagamentoComRepeticao(novo GatewayHttp(config.urlPagamento), config.politica),
                   registro)                               // único: seguro p/ concorrência
    unidades = novo UnidadesSql(config.conexao)            // único: a fábrica não guarda unidade alguma

    servidor.aoReceberRequisicao(requisicao => {
        caso = novo ConfirmarPedido(unidades, gateway, relogio)      // transitório: inline, sem guardar
        retorna caso.executar(requisicao.id, requisicao.meio)
    })
}
// Dependência cativa evitada: o caso de uso guarda a fábrica, e cada unidade vive só dentro do bloco `com`.
// Se `ConfirmarPedido` fosse único e guardasse uma `UnidadeDeTrabalho`, ela ficaria cativa e seria
// compartilhada entre requisições concorrentes.

// ---- Teste: mesmas costuras do construtor, sem estado estático ----
teste "pedido aprovado grava confirmação e não cobra duas vezes":
    unidades   = novo UnidadesEmMemoria(pedidoPronto)      // só guarda o que passou por confirmar()
    pagamentos = novo GatewayQueAprova()                   // registra as chaves recebidas
    relogio    = novo RelogioFixo(instante)
    caso       = novo ConfirmarPedido(unidades, pagamentos, relogio)
    r1 = caso.executar(pedidoPronto.id, meioQualquer)
    r2 = caso.executar(pedidoPronto.id, meioQualquer)
    afirmar r1 e r2 aprovados e unidades.gravado(pedidoPronto.id).confirmadoEm == instante
    afirmar pagamentos.chaves == [pedidoPronto.id + ":1"]

// ---- Estilo funcional: dependência rejeitada (sanduíche impuro-puro-impuro), na etapa 3 ----

// puro: recebe dados, devolve a decisão
decidirRegistro(pedido, tentativa, resultadoCobranca, agora): Decisao

// borda impura: lê, chama o puro, executa o efeito
registrarCobranca(id, tentativa, r) {
    com un = unidades.nova() {
        p = un.pedidos.buscar(id)                              // impuro
        d = decidirRegistro(p, tentativa, r, relogio.agora())  // puro
        se d.mudou { un.pedidos.salvar(d.pedido); un.confirmar() }   // impuro
    }
}
```

Percurso sob falha:

- Queda ou tempo esgotado entre as etapas 1 e 3: o pedido fica em `AGUARDANDO_PAGAMENTO`. Repetir o caso de uso retoma a mesma tentativa, com a mesma chave, e o gateway devolve o resultado da cobrança já feita. Uma rotina periódica repete o caso de uso nos pedidos parados nesse estado, dentro da janela em que o gateway guarda a chave; passada a janela, consulte a cobrança antes de repetir.
- Duas requisições simultâneas: a gravação da etapa 1 é condicionada à versão do pedido, então só uma cria a tentativa. A outra recebe conflito e, se repetir, retoma a mesma chave.
- Cobrança recusada: o pedido volta a `RASCUNHO`, e outro meio de pagamento abre nova tentativa, com chave nova. Um resultado atrasado da tentativa anterior não altera o pedido.

Um gateway sem idempotência por chave não pode receber o decorador de repetição: ver [idempotência](../resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito.md) e [unidade de trabalho](./19-unidade-de-trabalho-e-fronteira-transacional.md).

## Referências

**Livros**

- Mark Seemann e Steven van Deursen, *Dependency Injection Principles, Practices, and Patterns*, cap. 1 (o que injetar e o que não injetar: dependências estáveis e voláteis), cap. 5 (antipadrões: Control Freak, Service Locator, Ambient Context, Constrained Construction), cap. 6 (refatorações de DI, sobre-injeção), cap. 8 (ciclos de vida, dependências cativas) — https://www.manning.com/books/dependency-injection-principles-practices-patterns e https://livebook.manning.com/book/dependency-injection-principles-practices-patterns — embasa: estrutura do tratamento (regras 21 a 26); as páginas abertas mostram apenas descrição e sumário (não aberto: citado por conhecimento consolidado, texto dos capítulos 1, 5, 6 e 8), e as regras foram confirmadas pelos posts do mesmo autor listados em Blogs.

**Artigos/papers**

- Martin Fowler, *Inversion of Control Containers and the Dependency Injection pattern* — https://martinfowler.com/articles/injection.html — embasa: IoC como termo genérico, formas de injeção (construtor, setter, interface), localizador × injeção, construtor como padrão, código × arquivos de configuração, separar configuração de uso.
- Ralph E. Johnson e Brian Foote, *Designing Reusable Classes* — http://www.laputan.org/drc/drc.html — embasa: origem da noção de inversão de controle em frameworks (o framework chama o código da aplicação).

**Blogs**

- Mark Seemann, *Composition Root* — https://blog.ploeh.dk/2011/07/28/CompositionRoot/ — embasa: definição, localização, uma por aplicação, contêiner só na raiz, bibliotecas sem raiz, armadilhas.
- Mark Seemann, *Service Locator is an Anti-Pattern* — https://blog.ploeh.dk/2010/02/03/ServiceLocatorisanAnti-Pattern/ — embasa: dependências ocultas, erros em runtime, impacto em consumidores e mantenedores.
- Mark Seemann, *Pure DI* — https://blog.ploeh.dk/2014/06/10/pure-di/ — embasa: definição de DI pura e que contêiner é opcional; DI não é pureza funcional.
- Mark Seemann, *When to use a DI Container* — https://blog.ploeh.dk/2012/11/06/WhentouseaDIContainer/ — embasa: DI pura × registro explícito × convenção, gestão de ciclo de vida, recomendação.
- Mark Seemann, *Captive Dependency* — https://blog.ploeh.dk/2014/06/02/captive-dependency/ — embasa: definição e exemplo de dependência cativa, saídas (ajustar vida, fábrica).
- Mark Seemann, *Compile Time Lifetime Matching* — https://blog.ploeh.dk/2014/06/03/compile-time-lifetime-matching/ — embasa: regras por ciclo de vida na montagem manual e como a estrutura torna incompatibilidades visíveis.
- Mark Seemann, *On constructor over-injection* — https://blog.ploeh.dk/2018/08/27/on-constructor-over-injection/ — embasa: construtor inchado como sintoma de responsabilidade única violada; decoradores, fachadas, divisão; rejeição de objeto de parâmetros.
- Mark Seemann, *Rebuttal: Constructor over-injection anti-pattern* — https://blog.ploeh.dk/2010/01/20/RebuttalConstructorover-injectionanti-pattern/ — embasa: nota de divergência (custo de criação, instância compartilhada, carga preguiçosa).
- Mark Seemann, *Partial application is dependency injection* — https://blog.ploeh.dk/2017/01/30/partial-application-is-dependency-injection/ — embasa: aplicação parcial equivale à injeção por construtor; dependências impuras contaminam a função.
- Mark Seemann, *Dependency rejection* — https://blog.ploeh.dk/2017/02/02/dependency-rejection/ — embasa: entrada/saída direta e sanduíche impuro-puro-impuro.
- Mark Seemann, *From dependency injection to dependency rejection* — https://blog.ploeh.dk/2017/01/27/from-dependency-injection-to-dependency-rejection/ — embasa: panorama da série sobre DI em estilo funcional.
- Martin Fowler, *Inversion of Control* (bliki) — https://martinfowler.com/bliki/InversionOfControl.html — embasa: IoC como característica de frameworks, princípio de Hollywood, formas de plugar código (callbacks, eventos, interfaces, método-modelo).
- dev.to (artigo comunitário), *Stable vs Volatile Dependencies* — https://dev.to/abdullahth/stable-vs-volatile-dependencies-2382 — embasa: critérios de dependência volátil (fora do processo, não determinística, em desenvolvimento) e propagação da volatilidade.

**Sites/guias de referência**

- Testing Blog (Miško Hevery), *Guide to Writing Testable Code* — https://testing.googleblog.com/2008/11/guide-to-writing-testable-code.html — embasa: apenas contexto (a página aberta trouxe somente título e comentários; as recomendações de pedir colaboradores em vez de procurá-los e evitar estado global vêm de conhecimento consolidado, confirmadas em Fowler e Seemann acima).
