---
assunto: "arquitetura-e-estilos"
topico: "arquiteturas-clean-e-onion"
resumo: "Estilos concêntricos centrados no domínio: regra de dependência apontando só para dentro, anéis de entidades, casos de uso, adaptadores e infraestrutura, e o custo real de aplicá-los."
quando_ler: "ao decidir como o código de regras de negócio se relaciona com banco, web e frameworks; ao desenhar a estrutura inicial de um sistema com domínio relevante; ao avaliar se a cerimônia de camadas se paga."
relacionados: [arquitetura-e-estilos/01-fundamentos-de-estilos-arquiteturais, arquitetura-e-estilos/02-arquitetura-em-camadas, arquitetura-e-estilos/03-arquitetura-hexagonal, arquitetura-e-estilos/05-fatias-verticais, arquitetura-e-estilos/07-monolito-modular, arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos, design-de-codigo, testes-e-qualidade]
---
# Arquiteturas clean e onion

## Conceitos

**Ideia comum.** Clean, onion e hexagonal (ver [hexagonal](./03-arquitetura-hexagonal.md)) partem da mesma premissa: o que o negócio exige (regras, políticas, casos de uso) é a parte valiosa e estável do sistema; banco de dados, web, fila, interface gráfica e bibliotecas de terceiros são **detalhes** que mudam por razões diferentes e em ritmos diferentes. Em vez de empilhar o negócio sobre o acesso a dados (como no estilo em camadas clássico, ver [camadas](./02-arquitetura-em-camadas.md)), o estilo coloca o negócio no centro e faz todo o resto depender dele.

**Regra de dependência.** Dependências de **código-fonte** (imports, referências, nomes visíveis) só podem apontar para dentro, em direção às políticas de mais alto nível. Nada declarado em um anel externo (função, tipo, variável, formato de dado) pode ser nomeado em um anel interno. Isso inclui formatos de dados gerados por frameworks: o interior não pode conhecer a forma de uma linha de banco, de um objeto de requisição HTTP ou de uma mensagem de fila.

**Fluxo de controle não é direção de dependência.** Em tempo de execução o controle sai do exterior (requisição), entra no caso de uso, chama o domínio e volta ao exterior (resposta, persistência). A dependência de código, porém, continua apontando para dentro. A reconciliação é a inversão de dependência: o anel interno **declara** uma interface (uma porta de saída, um contrato de repositório, um contrato de apresentação) e o anel externo a **implementa**. O interior chama a interface; o exterior é injetado em tempo de execução.

**Anéis da arquitetura limpa** (o diagrama é esquemático; pode haver mais ou menos anéis, a regra é a mesma):

| Anel (de dentro para fora) | Contém | Muda quando | Não pode conhecer |
|---|---|---|---|
| 1. Entidades | Regras de negócio de toda a empresa/domínio: objetos com comportamento ou estruturas de dados mais funções que valem para vários sistemas | Raramente; só quando o próprio negócio muda | Qualquer outro anel |
| 2. Casos de uso | Regras específicas da aplicação: orquestram entidades para cumprir um objetivo de usuário; definem as portas de entrada e de saída | O comportamento da aplicação muda (novo fluxo, nova regra de aplicação) | Banco, interface, framework, formato de transporte |
| 3. Adaptadores de interface | Conversão entre o formato conveniente aos casos de uso e o formato exigido por agentes externos: controladores, apresentadores, gateways, tradução para persistência | Muda o formato externo ou a tecnologia de entrega/persistência | Detalhes do framework além do necessário para adaptar |
| 4. Frameworks e drivers | Banco, servidor web, biblioteca de fila, cola de configuração; pouco código próprio além de cola | Troca de ferramenta, atualização de versão | — (é o mais externo; depende de todos) |

**Fronteira.** Linha entre dois anéis onde a regra de dependência é imposta e onde o fluxo de controle cruza em sentido oposto à dependência. Cada fronteira tem um custo (interfaces, conversões) e um benefício (independência de mudança e de teste). Fronteiras são decisões, não obrigações.

**Arquitetura que revela a intenção (screaming).** A estrutura de topo do repositório deve dizer **o que o sistema faz** (cobrança, prontuário, estoque) e não **com o que foi feito** (nome do framework web, do mapeador objeto-relacional). Os casos de uso são o tema central; o mecanismo de entrega (web, linha de comando, fila) é um detalhe plugável. Corolário de testabilidade: os casos de uso e o domínio devem rodar em teste sem servidor web, sem banco e sem infraestrutura. A relação com organização por funcionalidade está em [fatias verticais](./05-fatias-verticais.md).

**Arquitetura cebola (onion).** Mesma regra de dependência, formulada em anéis em torno de um **modelo de domínio** que só depende de si mesmo. O primeiro anel ao redor costuma conter os contratos de acesso a dados (interfaces de repositório); os anéis seguintes acrescentam comportamento; o anel mais externo contém interface de usuário, infraestrutura e testes, isto é, o código que muda com mais frequência. Ponto distintivo da formulação original: o **banco de dados não é a base do sistema** (como no estilo em camadas), é um agente externo acessado por adaptador. A formulação original não fixa quantos anéis existem. A divisão em **serviços de domínio** (lógica que envolve várias entidades e não pertence a nenhuma) dentro do anel de domínio e **serviços de aplicação** (casos de uso, orquestração, definição das portas de persistência e mensageria) em um anel logo acima é a leitura consolidada que combina onion com modelagem orientada ao domínio.

**Equivalências e diferenças reais.**

| Aspecto | Hexagonal | Onion | Clean |
|---|---|---|---|
| Regra central | Aplicação isolada do exterior por portas; adaptadores traduzem | Acoplamento só para o centro; infraestrutura nas bordas | Dependência de código só para dentro |
| Topologia | Dentro/fora (duas zonas), simetria entre lados que acionam e lados acionados | Anéis concêntricos em torno do modelo de domínio | Quatro anéis típicos, extensíveis |
| Granularidade prescrita | Não prescreve camadas internas | Não fixa número de anéis; centro = modelo de domínio | Prescreve entidades e casos de uso como anéis distintos |
| Casos de uso | Implícitos (a "aplicação") | Serviços de aplicação (na leitura consolidada) | Anel próprio, com portas de entrada e saída explícitas |
| Mecanismo | Portas e adaptadores | Interfaces + inversão de dependência | Fronteiras + inversão de dependência |
| Ênfase própria | Simetria e substituição de agentes externos | Domínio como centro; banco como externo | Casos de uso como tema; tipos de dados que cruzam fronteiras |

Conclusão operacional: são **a mesma ideia** (isolar o núcleo por inversão de dependência) com vocabulários e níveis de prescrição diferentes. As diferenças reais são três: (a) clean prescreve casos de uso como unidade arquitetural de primeira classe e regras para os dados nas fronteiras; (b) onion enfatiza o modelo de domínio como centro e o banco como externo, sem prescrever o interior; (c) hexagonal não prescreve estrutura interna e destaca a simetria entre quem aciona a aplicação (lado primário) e quem é acionado por ela (lado secundário). Em prática, projetos combinam os três: portas e adaptadores nas bordas, anéis de domínio e aplicação no interior, regra de dependência como invariante.

**Núcleo funcional com casca imperativa (variação).** O núcleo contém lógica pura: funções que recebem **valores** (dados imutáveis simples) e devolvem valores, sem efeitos colaterais, com muitos caminhos de execução e poucas dependências. A casca é imperativa: faz leitura, escrita, rede, relógio, e chama o núcleo com valores; tem pouca lógica e muitas dependências. Valores, e não objetos com comportamento ou recursos, formam a fronteira. Relação com os estilos acima: é a mesma separação aplicada em escala menor; o núcleo corresponde a entidades e regras puras (e a parte pura dos casos de uso), a casca corresponde à orquestração e aos adaptadores. Vantagem específica: o núcleo se testa sem banco e sem dublês de teste.

**Dados que cruzam a fronteira.** Estruturas simples e isoladas: argumentos de função, objetos de transferência de dados, mapas ou registros simples. Não cruzam: entidades de domínio para o exterior (a camada de apresentação ficaria acoplada ao domínio), linhas de banco ou objetos do mapeador de persistência para o interior (o interior passaria a depender de formato externo). O dado é **moldado para o anel que o recebe**: a forma é a conveniente ao consumidor interno, nunca a conveniente ao produtor externo.

**Relação com modelo de domínio rico e casos de uso explícitos.** O valor máximo do estilo aparece quando há (a) um modelo de domínio com comportamento real no anel 1 e (b) casos de uso explícitos como unidades nomeadas no anel 2. Sem (a), as entidades viram sacos de dados e a lógica migra para os serviços de aplicação (modelo anêmico). Sem (b), a lógica de orquestração escorre para controladores. Padrões táticos do domínio (entidades, objetos de valor, agregados, serviços de domínio) são tratados em [design-de-codigo](../design-de-codigo/); princípios de classe e inversão de dependência em nível de classe também estão lá.

## Regras

1. **DEVE** impor a regra de dependência: nenhum arquivo, módulo ou pacote de um anel interno importa algo de um anel externo. Porque: é o único invariante que dá ao estilo seus benefícios (substituir detalhes, testar sem infraestrutura); sem ele os anéis são só pastas.
2. **DEVE** definir as interfaces consumidas pelo interior **no anel interno** (ou no anel que as consome) e implementá-las no anel externo. Porque: uma interface declarada no lado do implementador mantém a dependência apontando para fora.
3. **DEVE** montar o grafo de objetos em um único lugar na borda (ponto de composição), onde os adaptadores concretos são escolhidos e injetados nos casos de uso. Porque: concentra as decisões sobre detalhes em um local trocável e mantém o interior livre de construção de dependências.
4. **DEVE** fazer cruzar fronteiras apenas dados simples e isolados, moldados para o anel de destino. Porque: se uma linha de banco ou um objeto de requisição atravessa para dentro, o interior passa a depender do formato externo.
5. **DEVE** manter detalhes de persistência (consultas, esquema, tipos do mapeador) somente no anel de adaptadores. Porque: é o ponto onde a troca de tecnologia de dados deve ficar contida.
6. **DEVE** nomear os casos de uso como unidades explícitas (um por intenção do usuário/sistema) e expô-los como entrada única da aplicação para qualquer mecanismo de entrega. Porque: web, linha de comando, fila e testes passam a chamar a mesma lógica sem duplicá-la.
7. **DEVE** colocar nos casos de uso apenas orquestração (carregar, invocar domínio, persistir, notificar) e deixar regras de negócio no domínio. Porque: regra de negócio em serviço de aplicação produz modelo anêmico e duplicação entre casos de uso.
8. **DEVERIA** organizar o topo da estrutura de código por intenção do negócio (módulos de domínio, casos de uso) e só em segundo nível por anel técnico. Porque: a estrutura deve revelar o que o sistema faz, não a tecnologia usada.
9. **DEVERIA** manter o apresentador/adaptador de saída "humilde": o código mais próximo do dispositivo de entrega (tela, resposta) só move dados já preparados, sem processá-los. Porque: o que é difícil de testar fica mínimo; a lógica de formatação vai para o lado testável.
10. **DEVERIA** usar um objeto de entrada e um de saída próprios por caso de uso, quando o caso de uso tem regras de entrada específicas ou evolução independente. Porque: modelos compartilhados entre casos de uso acoplam fluxos que mudam por razões diferentes.
11. **DEVERIA** escolher a estratégia de mapeamento entre anéis por fronteira (ver Decisões), não uma única para o sistema. Porque: o custo do mapeamento deve ser proporcional ao risco de acoplamento em cada fronteira.
12. **DEVERIA** impor a regra de dependência com verificação mecânica (visibilidade de módulo, módulos de build separados, teste automatizado de dependências; ver [testes-e-qualidade](../testes-e-qualidade/)). Porque: convenção sem verificação se degrada a cada atalho.
13. **DEVERIA** tomar atalhos de forma consciente e registrada (por exemplo, reutilizar a entidade como modelo de saída em uma fronteira de baixo risco), com critério para desfazê-los. Porque: atalhos acumulados sem registro erodem a arquitetura sem que ninguém decida isso.
14. **EVITAR** criar um anel, uma interface ou um mapeamento que apenas repassa dados sem esconder detalhe, impor regra, reduzir carga cognitiva ou agrupar comportamento relacionado. Porque: camada vazia só soma arquivos e tradução.
15. **EVITAR** uma interface por classe "por padrão", com uma única implementação e sem fronteira real a proteger. Porque: acrescenta indireção sem benefício de substituição ou de teste.
16. **EVITAR** deixar o domínio importar tipos de transporte, anotações de persistência ou de serialização. Porque: viola a regra de dependência pela porta dos fundos e acopla o domínio ao framework.
17. **EVITAR** que um caso de uso chame outro caso de uso como se fosse serviço; extrair a lógica compartilhada para o domínio. Porque: encadear casos de uso mistura intenções e dificulta o isolamento de teste.
18. **EVITAR** aplicar a estrutura completa de forma dogmática a todo módulo. Porque: o custo é fixo por fronteira, o benefício depende da complexidade do domínio e do horizonte de vida do sistema.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O domínio tem regras não triviais, invariantes e vida longa (anos) | Estrutura completa: entidades, casos de uso explícitos, portas e adaptadores | Versão reduzida (abaixo) |
| O sistema é essencialmente cadastro (CRUD) com pouca regra | Camada fina: controlador, serviço simples e acesso a dados; sem anel de domínio separado; aplicar só a regra de dependência onde houver lógica | Promover o módulo ao estilo completo quando surgirem regras e orquestrações reais |
| Há lógica de negócio em apenas parte do sistema | Estrutura completa só nos módulos com lógica; módulos de cadastro ficam simples | Um estilo único para o todo é a exceção |
| Fronteira de baixo risco, mesma equipe, formato estável | Sem mapeamento ou mapeamento de via única (o interior é o que o exterior reutiliza) | Mapeamento em duas vias |
| Fronteira entre domínio e persistência, com risco de vazamento de formato | Mapeamento em duas vias: o adaptador converte do e para o modelo do domínio | Reutilizar a entidade como modelo de persistência apenas se for atalho registrado |
| Fronteira entre entrada (transporte) e casos de uso, com validação específica por caso de uso | Modelos de entrada e saída por caso de uso (mapeamento completo) | Modelo compartilhado se casos de uso evoluem juntos |
| A única razão para a fronteira é "poder trocar o banco um dia" | Não criar a fronteira por isso; criar se o teste sem infraestrutura ou o isolamento de regras já justificam | Fronteira para isolamento de teste e de regra, não de tecnologia hipotética |
| Há muitos domínios/contextos | Um módulo (um conjunto de anéis) por contexto, com baixa comunicação entre eles; ver [monolito modular](./07-monolito-modular.md) | Anel único só em sistema de um domínio |
| Lógica é transformação de dados com poucas dependências | Núcleo funcional com casca imperativa: núcleo puro com valores, casca com efeitos | Anéis com interfaces quando houver muitos agentes externos substituíveis |
| Time pequeno, produto em validação, domínio ainda desconhecido | Começar simples, deixar a estrutura evoluir com a complexidade; adicionar um anel é mais fácil do que remover um desnecessário | Estrutura completa desde o início se o domínio já é bem conhecido e complexo |
| Operação é só leitura (consulta) | Caso de uso de leitura que pode ir direto ao acesso a dados, sem atravessar o domínio | Passar pelo domínio se a leitura exige regras |

**Versão reduzida que ainda preserva o benefício central.** Três elementos: (1) **uma fronteira só**: domínio/casos de uso dentro, detalhes (web, persistência) fora, com a dependência apontando para dentro; (2) casos de uso como funções ou classes nomeadas que não importam nada de infraestrutura; (3) um ponto de composição que injeta os adaptadores. Dispensa-se: anel separado de entidades vs. casos de uso, objetos de entrada/saída por caso de uso, mapeamentos em todas as fronteiras, portas de entrada formais. Um conceito técnico para essa redução: **fronteira parcial** (preparar a fronteira, com a mesma modelagem, e pular o último passo de separação em componentes independentes; ou fronteira de uma só direção, com a interface de um lado e uso direto do outro; ou fachada, que expõe os casos de uso em um ponto único sem inverter nada).

> Nota (posição minoritária): parte da literatura trata a fronteira de persistência como obrigatória em qualquer sistema para permitir trocar o banco; a posição dominante na prática crítica é que o motivo "trocar banco" quase nunca se materializa e a fronteira se justifica pelo isolamento de regras e pela testabilidade. Outra divergência: a formulação original de onion não prescreve os anéis de serviço de domínio e serviço de aplicação; essa divisão vem da leitura combinada com modelagem orientada ao domínio, que é a adotada aqui.

> Nota (posição minoritária): alguns autores consideram que os casos de uso podem conter lógica de domínio em sistemas pequenos (modelo anêmico aceito de forma deliberada) por simplicidade. Adote isso só como atalho registrado em sistemas de lógica simples; em domínio complexo, a lógica pertence às entidades.

## Checklist

**Ao planejar**

- [ ] O domínio justifica a estrutura completa? (regras não triviais, vida longa, mais de uma forma de entrega ou de persistência previstas)
- [ ] Quais módulos são cadastro puro e ficam na versão reduzida?
- [ ] Cada fronteira tem motivo escrito (o que ela protege e de quê)?
- [ ] Os casos de uso estão listados como intenções nomeadas (um por objetivo do usuário/sistema)?
- [ ] Foi escolhida a estratégia de mapeamento por fronteira, com justificativa?
- [ ] Está definido onde fica o ponto de composição e quem escolhe os adaptadores?
- [ ] Como a regra de dependência será verificada mecanicamente (não só em revisão)?
- [ ] A estrutura de topo do repositório revela o domínio (o que o sistema faz), não o framework?
- [ ] Os atalhos previstos estão registrados com critério de revisão?

**Ao revisar**

- [ ] Nenhum import de anel externo aparece em anel interno (domínio e casos de uso sem referência a transporte, persistência ou biblioteca de infraestrutura)?
- [ ] Interfaces consumidas pelo interior estão declaradas no interior?
- [ ] Nenhuma linha de banco, objeto de requisição ou tipo de framework atravessa para dentro?
- [ ] Nenhuma entidade de domínio é devolvida diretamente ao exterior sem decisão registrada?
- [ ] Casos de uso só orquestram; regras de negócio estão no domínio?
- [ ] O domínio e os casos de uso rodam em teste sem servidor, sem banco e sem rede?
- [ ] Existe camada ou mapeamento que só repassa dados? Justificar ou remover.
- [ ] Existe interface com uma única implementação sem fronteira real? Justificar ou remover.
- [ ] Controladores/handlers de transporte contêm só tradução de entrada/saída e chamada a um caso de uso?
- [ ] Mudar a tecnologia de persistência ou de entrega tocaria somente o anel externo?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Pastas por anel existem, mas o domínio importa tipos de persistência ou de serialização | Mover a dependência para fora: interface no domínio, implementação no adaptador; mapear nas bordas |
| Um formulário simples de gravação gera de 15 a 20 tipos (objetos de transferência, domínio, persistência, serviço, mapeadores) | Reduzir à versão reduzida; eliminar modelos intermediários que não escondem nada |
| Três modelos para o mesmo dado e dois mapeamentos em um cadastro sem regra | Mapeamento de via única ou sem mapeamento nessa fronteira; atalho registrado |
| Camadas que só chamam a camada de baixo sem acrescentar comportamento | Remover a camada; manter somente a que esconde detalhe, impõe regra ou reduz carga cognitiva |
| Interfaces com uma só implementação, sem substituição nem teste que a use | Remover a interface ou justificar a fronteira |
| Entidades de domínio só com campos e acessores; toda a lógica em serviços de aplicação | Mover regras e invariantes para as entidades; serviço fica com a orquestração |
| Controlador contém regra de negócio ou orquestração de várias etapas | Extrair um caso de uso nomeado e chamar a partir do controlador |
| Alterar um campo exige editar muitos arquivos em todos os anéis | Reavaliar mapeamentos; alinhar a granularidade da fronteira ao risco; considerar fatias por funcionalidade |
| Estrutura de topo mostra "controllers / services / repositories" em vez do domínio | Reorganizar por intenção de negócio, com anéis dentro de cada módulo |
| Regra de dependência só "combinada" e violada por atalhos recorrentes | Impor por visibilidade, módulos de build separados ou teste automatizado de dependências |
| Caso de uso depende de outro caso de uso como serviço compartilhado | Extrair o comportamento comum para o domínio ou para um serviço de domínio |
| Estrutura completa copiada em cada serviço pequeno | Aplicar só ao que tem lógica; serviço pequeno com camada fina |
| Justificativa para uma camada é "para o caso de um dia trocarmos" | Exigir benefício atual (teste, isolamento de regra); caso contrário, não criar |
| Equipe discute onde "pertence" cada classe por dias, sem consequência em teste ou mudança | A pergunta correta é a direção das dependências; qualquer posição que a preserve é aceitável |

## Exemplo agnóstico

Caso de uso "transferir valor entre contas", em pseudocódigo. Estrutura por intenção, anéis dentro do módulo.

```
modulo contas/
  dominio/                                  # anel 1 (sem imports de fora)
    Conta
      saldo, limite
      sacar(valor)   -> falha se violar limite     # regra no domínio
      depositar(valor)
  aplicacao/                                # anel 2 (importa só dominio/)
    # portas de saída: declaradas aqui, implementadas fora
    interface RepositorioDeContas
      obter(idConta) -> Conta
      salvar(conta)                       # só grava se a versão ainda é a lida; senão, ErroDeConcorrencia
    interface RegistroDeComandos
      abrir(entrada) -> Novo | JaTratado(saida)         # chave única: idComando
      concluir(idComando, saida)
    interface RegistroDeEventos
      registrar(evento)                   # grava na saída transacional; o envio vem depois do commit
    interface FronteiraTransacional
      executar(trabalho) -> resultado     # em ErroDeConcorrencia, reverte e refaz com limite

    # porta de entrada: contrato do caso de uso
    interface TransferirValor
      executar(entrada: EntradaTransferencia) -> SaidaTransferencia

    registro EntradaTransferencia { idComando, idOrigem, idDestino, valor }   # valores simples
    registro SaidaTransferencia   { idTransferencia, saldoOrigem }

    classe TransferirValorServico implementa TransferirValor
      construtor(repositorio, comandos, eventos, transacao)        # só as interfaces acima
      executar(entrada):
        validar(entrada)                                # valor > 0, contas distintas
        devolver transacao.executar(() ->
          anterior = comandos.abrir(entrada)            # primeira escrita
          se anterior é JaTratado: devolver anterior.saida
          origem  = repositorio.obter(entrada.idOrigem)
          destino = repositorio.obter(entrada.idDestino)
          origem.sacar(entrada.valor)                   # regra de negócio: no domínio
          destino.depositar(entrada.valor)
          para cada conta em ordenar_por_id(origem, destino): repositorio.salvar(conta)
          eventos.registrar(TransferenciaRealizada(...))
          saida = SaidaTransferencia(...)
          comandos.concluir(entrada.idComando, saida)
          devolver saida)
        # limite violado em sacar(): falha, reverte tudo; repetir reavalia com o saldo atual

  adaptadores/                              # anel 3 (importa aplicacao/ e dominio/)
    entrada/
      ControladorDeTransferencia
        tratar(requisicaoDeTransporte):
          entrada = traduzir(requisicaoDeTransporte)    # transporte -> EntradaTransferencia
          saida   = casoDeUso.executar(entrada)         # chama a porta de entrada
          devolver apresentar(saida)                    # saída -> resposta de transporte
    saida/
      RepositorioDeContasPersistente implementa RepositorioDeContas
        obter(id):  linha = consulta(...); devolver paraDominio(linha)    # mapeia na borda
        salvar(c):  gravar(paraLinha(c)) se a versão gravada é a lida
      RegistroDeComandosPersistente  implementa RegistroDeComandos     # mesma conexão
      RegistroDeEventosNaSaida       implementa RegistroDeEventos      # mesma conexão
      DespachanteDaSaida             lê a saída e envia à fila, repetindo até a confirmação

raiz de composição/                         # anel 4 (borda; conhece todos)
  repositorio = RepositorioDeContasPersistente(conexao)
  casoDeUso   = TransferirValorServico(repositorio, RegistroDeComandosPersistente(conexao),
                                       RegistroDeEventosNaSaida(conexao), TransacaoPersistente(conexao))
  iniciar DespachanteDaSaida(conexao, fila)
  registrar rota "transferir" -> ControladorDeTransferencia(casoDeUso)
```

Regra de dependência verificável neste esquema (a verificação em si é tema de [testes-e-qualidade](../testes-e-qualidade/)):

```
dominio/     importa: nada de fora do próprio dominio
aplicacao/   importa: dominio/
adaptadores/ importa: aplicacao/, dominio/, bibliotecas de transporte e persistência
composicao/  importa: tudo
proibido:    qualquer seta de dominio/ ou aplicacao/ para adaptadores/ ou composicao/
```

Teste do caso de uso sem infraestrutura: instanciar `TransferirValorServico` com repositório e registros em memória e uma transação que só executa o trabalho; nenhuma rede, nenhum banco, nenhum servidor.

Versão reduzida do mesmo exemplo (cadastro com pouca regra): um módulo com `RepositorioDeClientes` (interface no módulo), uma função `cadastrarCliente(entrada)` que valida e salva, e o controlador chamando essa função; sem anel separado de entidades, sem objetos de saída por caso de uso, mapeamento de via única; a regra de dependência (função não importa nada de transporte ou persistência concreta) permanece.

Núcleo funcional com casca imperativa para uma regra de cálculo:

```
# núcleo (puro): valores in, valores out
funcao calcularFatura(itens: lista de Item, regras: Regras) -> Fatura

# casca (impura): efeitos, pouca lógica
procedimento emitirFatura(idPedido):
  itens  = leitor.lerItens(idPedido)        # efeito
  regras = leitor.lerRegras()               # efeito
  fatura = calcularFatura(itens, regras)    # núcleo
  gravador.gravar(fatura)                   # efeito
```

## Referências

**Livros**

- Robert C. Martin, *Clean Architecture: A Craftsman's Guide to Software Structure and Design*, caps. 17 (fronteiras), 20 (regras de negócio), 21 (arquitetura que grita), 22 (a arquitetura limpa), 23 (apresentadores e objetos humildes), 24 (fronteiras parciais), 28 (a fronteira de teste) — não aberto: citado por conhecimento consolidado; as regras de dependência, anéis, dados nas fronteiras e arquitetura que revela intenção estão confirmadas nos artigos do mesmo autor abaixo; fronteiras parciais e objeto humilde foram confirmados apenas em trecho de índice e resumo secundário — embasa: regra de dependência, anéis, fronteiras, fronteiras parciais, objeto humilde.
- Tom Hombergs, *Get Your Hands Dirty on Clean Architecture* (2ª ed.), sumário e descrição oficial: caps. 2 (problemas das camadas), 3 (inversão de dependências), 5 (implementando um caso de uso), 9 (mapeamento entre fronteiras), 11 (atalhos conscientes), 12 (impor fronteiras), 15 (escolher o estilo) — https://leanpub.com/get-your-hands-dirty-on-clean-architecture — embasa: casos de uso explícitos, modelos de entrada e saída por caso de uso, quatro estratégias de mapeamento (sem mapeamento, duas vias, completo, via única), atalhos conscientes, imposição de fronteiras, "depende" na escolha do estilo.
- Harry Percival e Bob Gregory, *Architecture Patterns with Python*, cap. 4 (camada de serviço), cap. 13 (injeção de dependências, raiz de composição) e prefácio — https://www.cosmicpython.com/book/chapter_04_service_layer.html — https://www.cosmicpython.com/book/chapter_13_dependency_injection.html — https://www.cosmicpython.com/book/preface.html — embasa: camada de serviço como orquestração e definição de casos de uso, risco de modelo anêmico, introdução da camada quando a orquestração vaza para controladores, raiz de composição, testes com dublês em memória.

**Artigos/papers**

- Gary Bernhardt, *Boundaries* (palestra, SCNA 2012), página oficial — https://www.destroyallsoftware.com/talks/boundaries — embasa: valores simples como fronteira entre componentes, testes isolados, ponte para a ideia de núcleo funcional com casca imperativa. A página descreve a palestra; os detalhes do padrão de núcleo funcional vieram de resumos secundários (não confirmados no primário).

**Blogs**

- Robert C. Martin, *The Clean Architecture* (2012) — https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html — embasa: regra de dependência, os quatro anéis, dados nas fronteiras, inversão de dependência no cruzamento de fronteira, lista de estilos relacionados (hexagonal, onion, screaming, DCI, BCE).
- Robert C. Martin, *Screaming Architecture* (2011) — https://blog.cleancoder.com/uncle-bob/2011/09/30/Screaming-Architecture.html — embasa: estrutura que revela o propósito do sistema, frameworks como ferramentas, adiar decisões de framework e banco, teste de casos de uso sem infraestrutura.
- Jeffrey Palermo, *The Onion Architecture: part 1* (2008) — https://jeffreypalermo.com/2008/07/the-onion-architecture-part-1/ — embasa: acoplamento só para o centro, modelo de domínio no centro, infraestrutura nas bordas, diferença para o estilo em camadas tradicional.
- Jeffrey Palermo, *The Onion Architecture: part 2* (2008) — https://jeffreypalermo.com/2008/07/the-onion-architecture-part-2/ — embasa: interfaces no núcleo, implementações na borda, montagem em tempo de execução por contêiner de inversão de controle.
- Herberto Graça, *Explicit Architecture #01* (2017) — https://herbertograca.com/2017/11/16/explicit-architecture-01-ddd-hexagonal-onion-clean-cqrs-how-i-put-it-all-together/ — embasa: equivalência entre hexagonal, onion e clean, camada de aplicação (casos de uso, portas) e camada de domínio (entidades, serviços de domínio), componentes por subdomínio, ressalva de que a profundidade depende de requisitos e vida útil.
- Autor marcolenzo (perfil na plataforma), *The Clean Architecture Trap* (dev.to) — https://dev.to/marcolenzo/the-clean-architecture-trap-241k — embasa: crítica de produção (camadas vazias, excesso de classes e mapeamentos em CRUD, estrutura completa em serviços pequenos), recomendação de começar simples e justificar cada camada. É opinião de praticante, não medição.

**Sites/guias de referência**

- Destroy All Software, *Functional Core, Imperative Shell* (página do episódio) — https://www.destroyallsoftware.com/screencasts/catalog/functional-core-imperative-shell — embasa apenas o nome e a existência do padrão; o corpo do texto não foi acessível, então a descrição do padrão neste tópico se apoia na página da palestra *Boundaries* e em resumos secundários.
