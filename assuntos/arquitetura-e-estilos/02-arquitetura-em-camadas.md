---
assunto: arquitetura-e-estilos
topico: arquitetura-em-camadas
resumo: Estilo em camadas lógicas com dependências em uma só direção; como distinguir camada de tier, abrir ou fechar camadas, evitar sumidouro, modelo anêmico e vazamento de lógica, e saber quando o particionamento técnico deixa de bastar.
quando_ler: ao escolher o estilo inicial de um sistema novo, ao definir quantas camadas e quais dependências são permitidas, ou ao diagnosticar um sistema em camadas em que toda mudança de negócio toca todas as camadas
relacionados: [arquitetura-e-estilos/01-fundamentos-de-estilos-arquiteturais, arquitetura-e-estilos/03-arquitetura-hexagonal, arquitetura-e-estilos/04-arquiteturas-clean-e-onion, arquitetura-e-estilos/05-fatias-verticais, arquitetura-e-estilos/06-padroes-de-apresentacao, arquitetura-e-estilos/07-monolito-modular, arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos, design-de-codigo, banco-de-dados, arquitetura-de-clientes, escalabilidade-e-performance]
---
# Arquitetura em camadas

## Conceitos

**Definição.** O estilo em camadas decompõe o sistema em conjuntos de responsabilidades empilhados por nível de abstração. Cada camada presta serviços à camada acima e consome serviços da camada abaixo. A propriedade que define o estilo é a **direção única das dependências**: camada alta conhece camada baixa, nunca o contrário. O grafo de dependências entre camadas é acíclico.

**Problema que resolve.** Sem separação, regra de negócio, código de interface e código de acesso a dados se misturam, porque é o caminho mais curto no curto prazo. O efeito é que a lógica de negócio fica difusa, mudanças superficiais na interface alteram regras, mudar uma regra exige rastrear código de tela e de banco, e testar fica difícil. Camadas concentram cada preocupação em um lugar e permitem trabalhar uma camada por vez, trocar implementações (outra interface sobre o mesmo domínio, outro armazenamento) e testar a lógica sem a interface.

**Camada lógica × camada física (tier).**

- **Camada** é uma unidade lógica de organização do código: uma visão estática, ligada por chamadas de procedimento, normalmente reunida em tempo de compilação ou de configuração. Responde "onde fica este código e quem pode depender dele".
- **Tier** é um nó físico de processamento: uma visão dinâmica de execução. Componentes em tiers diferentes se comunicam pela rede, podem ser implantados e escalados separadamente e falham separadamente.
- As duas coisas são ortogonais. Todas as camadas podem rodar em um único processo; apresentação e domínio podem rodar em uma máquina e o banco em outra; um sistema multi-tier pode ter cada componente internamente em camadas.
- Confundir os dois leva a dois erros: (1) transformar cada camada em um serviço de rede "por arquitetura", pagando latência, serialização e falha parcial em toda chamada sem ganho; (2) supor que ter camadas lógicas dá escalabilidade ou isolamento de falhas, o que só um tier separado dá.

**Camadas típicas.**

| Variante | Camadas | Quando aparece |
|---|---|---|
| Três | apresentação, domínio (negócio), acesso a dados | sistema pequeno ou médio; ponto de partida canônico |
| Quatro (técnica) | apresentação, negócio, persistência, banco | variante comum quando a persistência é um componente próprio acima do armazenamento |
| Quatro (por responsabilidade) | interface com o usuário, aplicação (casos de uso), domínio, infraestrutura | quando há muita orquestração de casos de uso e várias interfaces sobre o mesmo núcleo |
| Cinco a sete | as anteriores com camadas de mediação ou compartilhadas | sistemas complexos; acima de dez camadas o desenho precisa de escrutínio |

Camadas extras (serviço, modelo de apresentação, mapeador) não quebram o estilo desde que as separações centrais sejam mantidas. Um backend dedicado a uma interface específica conta como parte da camada de apresentação, pois serve a uma única opção de apresentação.

**Responsabilidades de cada camada (variante de quatro por responsabilidade).**

- **Apresentação:** receber entrada, validar sintaxe e formato, chamar um caso de uso, formatar a saída. Não decide regra de negócio.
- **Aplicação (camada de serviço):** define as operações disponíveis para os clientes do sistema, controla transações, autorização de nível de caso de uso e a ordem das chamadas. Deve ser **fina**: coordena e delega, não guarda regra de negócio.
- **Domínio:** estado do negócio e regras: validações semânticas, cálculos, invariantes. Independe de interface e trata o acesso a dados como funções abstratas de ler e gravar.
- **Persistência / infraestrutura:** mapeia o domínio para o armazenamento e fala com sistemas externos.

Direção do código entre domínio e persistência. Nas camadas clássicas o domínio importa a persistência, que fica abaixo. Se o domínio precisa ficar independente do armazenamento, adota-se uma **exceção deliberada** à ordem de cima para baixo: o domínio define a interface do repositório, a aplicação define a do registro de eventos, e a infraestrutura importa as duas para implementá-las ([hexagonal](./03-arquitetura-hexagonal.md)). Escolha uma das duas direções e configure o teste de arquitetura com ela. O exemplo deste tópico usa a segunda.

**Camadas fechadas e abertas.**

- **Fechada:** uma requisição precisa passar pela camada imediatamente inferior; não pode saltá-la. Esse é o mecanismo das **camadas de isolamento**: uma mudança dentro de uma camada não se propaga às outras enquanto o contrato entre elas for mantido, e uma camada pode ser substituída (um mecanismo de interface, um armazenamento) se seu contrato for estável.
- **Aberta:** a camada pode ser pulada. Ganha-se eficiência e evita-se repasse inútil; paga-se com acoplamento: a camada de cima passa a conhecer os detalhes de uma camada mais distante, e trocar a camada de baixo deixa de ser local.
- Equivalentes na literatura: *camada estrita* (só a imediatamente inferior) e *camada relaxada* (qualquer camada inferior). A relaxada é a prática corrente para atenuar desempenho e flexibilidade, mas gera violações de salto de chamada. Estudos empíricos mostram que a estrita raramente é imposta, com saltos frequentes e chamadas para cima raras.
- **Chamada para cima (back-call)** é outra violação, mais grave: cria ciclos e derruba os benefícios do estilo. Quando a camada baixa precisa avisar a alta, use evento, callback ou interface definida pela camada baixa e implementada pela alta, de modo que a dependência de código continue apontando para baixo.
- Camadas abertas legítimas costumam ser **transversais e sem regra de negócio**: registro de logs, utilitários de data e texto, mensageria técnica. Esses serviços são chamados de qualquer camada.

**Fragilidade do isolamento.** O isolamento é um benefício que depende de imposição. Nenhuma linguagem tem construto "camada"; módulos e visibilidade comunicam a intenção, mas não a impõem. Sem verificação automática, saltos e chamadas para cima aparecem com o tempo.

**Particionamento técnico e seu limite.** As camadas dividem o sistema pelo *tipo de código* (interface, regra, dados), não pelo *assunto de negócio*. Consequência: uma funcionalidade de negócio (por exemplo, "pedido") está espalhada por todas as camadas, e uma mudança de negócio quase sempre toca todas elas. O estilo é bom em isolar mudanças **tecnológicas** (trocar o armazenamento, a interface) e ruim em isolar mudanças **de domínio**. Em sistemas pequenos o custo é baixo; conforme o sistema cresce, a agilidade, a testabilidade e a implantabilidade caem, porque tudo é um único conjunto implantável e cada camada é grande e compartilhada por todos os assuntos.

**Antipadrão do sumidouro (sinkhole).** Requisições que atravessam várias camadas sem que nenhuma faça trabalho real: cada camada apenas repassa. Sintomas: métodos que só delegam, criação de objetos intermediários sem função (cópias de dados entre modelos idênticos), processamento e memória gastos sem benefício, manutenção extra sem ganho estrutural. Algum repasse é normal; a heurística 80/20 diz que cerca de 20% das requisições nesse perfil é aceitável, e que se a maioria (da ordem de 80%) é assim, o estilo é inadequado ao problema ou as camadas deveriam ser abertas. A heurística vem de fontes secundárias e é indicação, não limite exato.

**Modelo de domínio anêmico induzido pelo estilo.** Objetos do domínio com nomes e relações ricos, mas sem comportamento (só dados e leitura/escrita de campos), com toda a lógica em objetos de serviço que calculam e alteram esses dados. É desenho procedural: paga-se o custo de um modelo de domínio (mapeamento para o armazenamento) sem o benefício (organizar lógica complexa com objetos). O estilo em camadas o induz quando a camada de serviço é "onde fica a lógica" e a camada de domínio é "onde ficam as entidades": a camada de serviço engorda e o domínio vira estrutura de dados.

**Vazamento de lógica.** Regra de negócio que migra para a apresentação (validação duplicada, decisão em evento de tela, cálculo em formatação) ou para o banco (regra em gatilho ou procedimento armazenado sem espelho no domínio). Resultado: a regra existe em vários lugares, muda em um e não no outro, e o teste da lógica exige a interface ou o banco.

**Quando o estilo continua certo.**

- Sistema pequeno ou simples, restrição de custo ou prazo, requisitos ainda incertos, equipe pequena que entrega ponta a ponta.
- Primeira versão de um produto cujo domínio ainda não tem fronteiras claras: começar em camadas, manter hierarquias rasas e migrar para organização por domínio quando as fronteiras ficarem claras.
- Como organização **interna** de cada módulo de um sistema maior organizado por assunto de negócio (ver [monolito modular](./07-monolito-modular.md) e [fatias verticais](./05-fatias-verticais.md)).

**Quando deixa de bastar.** Sistema grande, vários times mexendo ao mesmo tempo nas mesmas camadas, necessidade de implantar partes em ritmos diferentes, necessidade de escalar ou isolar falhas por assunto, domínio complexo em que o desenho por assunto é central. Os sinais estão em Antipadrões. A saída não é "mais camadas": é mudar o corte do nível superior para assuntos de negócio e manter camadas dentro de cada um; ver [seleção, combinação e evolução de estilos](./21-selecao-combinacao-e-evolucao-de-estilos.md).

**Fora do escopo deste tópico.**

- Inverter a dependência para que a infraestrutura dependa do domínio: ver [arquitetura hexagonal](./03-arquitetura-hexagonal.md) e [arquiteturas clean e onion](./04-arquiteturas-clean-e-onion.md).
- Padrões para organizar a lógica de domínio no código e desenho tático de domínio: ver [design de código](../design-de-codigo/).
- Padrões de acesso a dados (repositório, unidade de trabalho): ver [design de código](../design-de-codigo/) e [banco de dados](../banco-de-dados/INDICE.md).
- Camadas de cache: ver [escalabilidade e performance](../escalabilidade-e-performance/).
- Separação entre cliente e servidor na interface: ver [arquitetura de clientes](../arquitetura-de-clientes/). Padrões de apresentação internos: [padrões de apresentação](./06-padroes-de-apresentacao/INDICE.md).

## Regras

1. **DEVE** definir as camadas por responsabilidade e nível de abstração, escrevendo para cada uma o que contém e o que não pode conter. Porque: camada sem definição vira pasta técnica e a lógica escorre para onde for mais fácil.
2. **DEVE** fazer as dependências apontarem em uma só direção (de cima para baixo) e manter o grafo entre camadas acíclico. Porque: dependência para cima ou circular elimina a substituibilidade e o isolamento, que são o motivo do estilo. Única exceção admitida, se declarada: a infraestrutura importar as interfaces que o domínio e a aplicação definem (ver "Direção do código entre domínio e persistência").
3. **DEVE** impedir chamada para cima por código. Quando a camada baixa precisa notificar a alta, usar evento, callback ou interface que a baixa define e a alta implementa. Porque: a notificação não pode criar dependência de código para cima.
4. **DEVE** documentar, para cada camada, se é fechada ou aberta e por quê, e registrar cada exceção ao fechamento. Porque: abertura não documentada produz acoplamento forte e arquitetura frágil e difícil de testar.
5. **DEVE** tratar camadas e tiers como decisões independentes e decidir cada tier por requisito de implantação, escala, segurança ou falha, não por simetria com as camadas. Porque: cada fronteira de rede custa latência, serialização e falha parcial.
6. **DEVE** concentrar regras de negócio (validação semântica, cálculo, invariantes) na camada de domínio. Porque: assim a lógica é testável sem interface e sem banco, e existe em um só lugar.
7. **DEVE** manter a camada de aplicação fina: ela coordena casos de uso, controla transações e delega ao domínio. Porque: regra na camada de serviço leva ao modelo anêmico.
8. **DEVE** manter na apresentação apenas validação sintática e de experiência de uso, e repetir toda regra de negócio no domínio. Porque: a regra na tela é conveniência, nunca a fonte da verdade; outro cliente do mesmo caso de uso a contornaria.
9. **DEVE** impor as direções de dependência por verificação automática no build (teste de arquitetura ou regra do analisador). Porque: sem imposição os saltos e as chamadas para cima se acumulam, e a linguagem não tem construto de camada.
10. **DEVERIA** começar com três camadas e adicionar uma camada só quando ela tiver responsabilidade própria e testável. Porque: é fácil acrescentar camada e arriscado removê-la; cada camada extra aumenta repasse e manutenção.
11. **DEVERIA** abrir uma camada (ou fazê-la ignorável) quando a análise de uso mostrar que ela só repassa para a maior parte dos casos de uso, limitando a abertura a essa leitura e mantendo o resto fechado. Porque: elimina o sumidouro com acoplamento localizado e consciente.
12. **DEVERIA** medir o sumidouro por caso de uso (ver Exemplo agnóstico) a cada revisão arquitetural. Porque: a proporção de requisições "vazias" é o sinal objetivo de que o estilo está pagando custo sem retorno.
13. **DEVERIA** organizar, em sistemas maiores, o nível superior por assunto de negócio e usar as camadas **dentro** de cada módulo. Porque: assim uma mudança de negócio fica em um módulo e o domínio não se espalha por camadas globais.
14. **DEVERIA** expor cada camada por uma interface estreita (contrato, fachada de camada) e limitar o que atravessa a fronteira a modelos próprios da camada. Porque: contratos estreitos reduzem o acoplamento, mas a fachada é difícil de mudar depois, então deve ser desenhada com cuidado.
15. **DEVERIA** converter exceções e erros da camada baixa em erros com significado para a camada que os trata, sem expor abstrações da camada baixa. Porque: do contrário o detalhe de armazenamento vaza para cima.
16. **EVITAR** organizar times por camada (um time de interface, um de regras, um de dados). Porque: cada funcionalidade passa a exigir coordenação entre times e os desenvolvedores se afastam do usuário; times devem ser de ponta a ponta mesmo quando o código é em camadas.
17. **EVITAR** copiar dados entre modelos idênticos em cada camada apenas por formalismo. Porque: é desperdício de processamento e manutenção típico do sumidouro; use um modelo comum onde a fronteira não precisa traduzir nada.
18. **EVITAR** regra de negócio em gatilhos, procedimentos armazenados ou eventos de tela sem equivalente no domínio. Porque: a regra fica invisível, duplicada e fora do alcance de testes rápidos.
19. **EVITAR** que o domínio conheça persistência ou interface (anotações de tela, tipos de armazenamento). Porque: acopla a regra ao detalhe tecnológico; se a necessidade de isolamento for forte, adotar a inversão tratada em [arquitetura hexagonal](./03-arquitetura-hexagonal.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Sistema novo, pequeno, domínio incerto, equipe pequena | Três camadas, um único conjunto implantável, camadas fechadas | Avaliar organização por assunto de negócio desde o início |
| Há vários clientes (interfaces, integrações, cargas em lote) sobre as mesmas operações | Camada de aplicação com casos de uso, fina, usada por todos os clientes | Manter três camadas, com serviço só se houver lógica de coordenação |
| A camada só repassa em quase todos os casos de uso (sumidouro > ~80%) | Abrir a camada para esses casos ou removê-la; reavaliar o estilo | Manter fechada |
| Uma camada oferece serviço transversal sem regra (log, utilitários) | Camada aberta e declarada como tal | Fechada |
| Leitura simples de dados exibida sem regra (relatório, listagem) | Permitir salto da apresentação à persistência para esse caso, documentado, ou usar um caminho de consulta próprio | Passar pelo domínio quando há regra de visibilidade ou cálculo |
| Camada baixa precisa avisar camada alta | Evento, callback ou interface definida embaixo e implementada em cima | Nunca chamar para cima |
| Preciso de isolamento de falha ou escala independente de uma parte | Separar essa parte em tier próprio, por decisão de implantação | Manter no mesmo processo |
| Camadas em um único processo cresceram: várias equipes, mudanças de negócio tocando tudo | Recortar o nível superior por assunto, camadas por dentro ([monolito modular](./07-monolito-modular.md), [fatias verticais](./05-fatias-verticais.md)) | Continuar em camadas globais |
| Domínio complexo e regras que precisam resistir à troca de tecnologia | Inverter a dependência em torno do domínio ([arquitetura hexagonal](./03-arquitetura-hexagonal.md), [clean e onion](./04-arquiteturas-clean-e-onion.md)) | Manter camadas clássicas |
| Lógica de negócio simples e quase só CRUD | Camada de aplicação com roteiros de transação, sem modelo rico | Modelo de domínio com comportamento, a ser tratado em [design de código](../design-de-codigo/) |
| Precisa de escala, implantação ou autonomia por subsistema | Estilo distribuído por serviços (ver [seleção, combinação e evolução de estilos](./21-selecao-combinacao-e-evolucao-de-estilos.md)) | Permanecer em camadas |

> Nota (posição minoritária): parte da literatura defende camadas estritamente fechadas como regra geral; a prática dominante e a maior parte das fontes tratam o fechamento como padrão e a abertura documentada como exceção legítima, e registram que a imposição estrita é rara. Também há divergência quanto à heurística 80/20 do sumidouro: ela circula em fontes secundárias atribuída a livros de referência sobre estilos, e o texto primário não foi aberto para confirmar a formulação exata; trate como regra prática.

> Nota (posição minoritária): uma corrente aceita o modelo "enxuto" (lógica em serviços de aplicação, sem objetos ricos) quando o domínio é simples. A posição dominante não condena isso em domínios simples; condena pagar o custo do mapeamento de um modelo de domínio sem usar comportamento nele.

## Checklist

**Ao planejar**

- [ ] Listei as camadas, a responsabilidade de cada uma e o que ela proíbe.
- [ ] Defini a direção das dependências e quais camadas são abertas, com justificativa escrita.
- [ ] Decidi a implantação (tiers) separadamente das camadas e justifiquei cada fronteira de rede.
- [ ] Escolhi o número de camadas pelo menor que cumpre as responsabilidades (comecei com três).
- [ ] Defini onde ficam regra de negócio, orquestração de casos de uso, transação e autorização.
- [ ] Defini onde ficam validação sintática, validação semântica e tratamento de erro entre camadas.
- [ ] Previ verificação automática das dependências no build.
- [ ] Estimei a parcela de casos de uso que seriam sumidouro e decidi o que fazer com eles.
- [ ] Avaliei se o tamanho do sistema e da equipe justifica organizar por assunto em vez de só por camada.

**Ao revisar**

- [ ] Nenhuma camada importa de uma camada acima, salvo a inversão declarada da persistência; não há ciclos entre camadas.
- [ ] Todo salto de camada está documentado e é limitado a casos sem regra de negócio.
- [ ] A camada de aplicação só coordena: sem cálculos, sem condições de negócio.
- [ ] Entidades do domínio têm comportamento; a lógica não está concentrada só em serviços.
- [ ] Não há regra de negócio na interface, em gatilhos ou procedimentos armazenados sem equivalente no domínio.
- [ ] Não há métodos que apenas delegam em mais de uma camada seguida para a maioria dos casos de uso.
- [ ] Erros da camada baixa são traduzidos antes de chegar à camada alta.
- [ ] Uma mudança de negócio recente não exigiu alterar todas as camadas de forma generalizada (ou, se exigiu, isso foi registrado como sinal).
- [ ] Os times não estão divididos por camada.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Maior parte dos casos de uso consiste em chamadas que só repassam (sumidouro) | Abrir ou remover a camada ociosa para esses casos; se a maioria é assim, reconsiderar o estilo |
| Cada camada tem modelo próprio idêntico e há cópia campo a campo entre elas | Usar um modelo comum onde a tradução não agrega; manter modelos separados só onde a fronteira tem contrato próprio |
| Entidades só têm campos e leitura/escrita; toda a lógica está em serviços | Mover invariantes e cálculos para as entidades; reduzir o serviço a coordenação |
| Camada de serviço com cálculos e condições de negócio | Mover a regra para o domínio; o serviço fica com transação, ordem e delegação |
| Mesma regra implementada na tela, no serviço e no banco, com resultados divergentes | Definir o domínio como dono da regra; remover duplicatas ou deixar só validação de conveniência na tela |
| A apresentação consulta o armazenamento diretamente e decide regra | Passar por caso de uso; se for leitura sem regra, declarar o caminho aberto e isolá-lo |
| Camada baixa importa tipos de camada alta (chamada para cima) | Inverter com interface da camada baixa ou evento; tornar a regra uma falha de build |
| Pacotes organizados só por tipo técnico; uma funcionalidade espalhada em muitos pacotes | Agrupar por assunto no nível superior e manter camadas dentro |
| Mudança de negócio simples exige alterar todas as camadas e pedir revisão de vários times | Recortar por assunto ([fatias verticais](./05-fatias-verticais.md), [monolito modular](./07-monolito-modular.md)) |
| Cada camada foi implantada como serviço de rede "por arquitetura" | Voltar a camadas lógicas no mesmo processo e separar tier só onde há requisito |
| "Fachada geral" única de camada acessada por todos, com centenas de operações | Dividir a fachada por assunto; manter contrato estreito |
| Time de interface, time de regras e time de dados esperando uns pelos outros | Reorganizar em times por fluxo de negócio, ponta a ponta |
| Camadas demais (mais de sete, sem responsabilidade própria) | Fundir camadas sem lógica própria; manter só as que têm teste e responsabilidade distintos |
| Ninguém sabe quais camadas são abertas; dependências crescem sem controle | Registrar a política de abertura e impor por teste de arquitetura |
| Estilo adotado por inércia, sem decisão registrada ("arquitetura por implicação") | Registrar a decisão e os critérios para revisitá-la |

## Exemplo agnóstico

Quatro camadas por responsabilidade, com casos de uso, e uma verificação de dependências no build.

```text
ordem das chamadas em execução (de cima para baixo):
  apresentacao  ->  aplicacao  ->  dominio  ->  infraestrutura(persistencia)
dependência de código: igual, menos no último elo, que é invertido de propósito
  infraestrutura  ->  dominio (interface do repositório) e aplicacao (interface do registro de eventos)
  política: fechadas; exceção declarada: leitura de listagem sem regra (apresentacao -> consulta)
  transversal aberta: registro_de_eventos, utilitarios_de_texto_e_data

// dominio: regra de negócio e invariantes
class Pedido:
    estado, itens[], limite_de_credito_do_cliente
    metodo adicionar_item(produto, quantidade):
        exigir quantidade > 0
        exigir estado == ABERTO
        itens.adicionar(Item(produto, quantidade))
    metodo total(): soma(item.preco * item.quantidade)
    metodo confirmar():
        exigir estado == ABERTO
        exigir itens nao vazio
        exigir total() <= limite_de_credito_do_cliente
        estado = CONFIRMADO

// aplicacao: fina; transação, ordem, autorização; nenhuma regra
class ConfirmarPedido:
    executar(comando):
        autorizar(comando.usuario, "confirmar_pedido")
        em_transacao:
            pedido = repositorio_de_pedidos.obter(comando.id_pedido)
            pedido.confirmar()                       // regra no dominio
            repositorio_de_pedidos.gravar(pedido)    // só se a versão ainda é a lida; senão, conflito
            registro_de_eventos.registrar(PedidoConfirmado(pedido.id))   // mesma transação; enviado depois

// apresentacao: sintaxe, formato, chamada do caso de uso
funcao tratar_requisicao_confirmar(entrada):
    validar_formato(entrada.id_pedido)               // só sintaxe
    resultado = ConfirmarPedido.executar(comando_de(entrada))
    devolver formatar(resultado)
```

Verificação automática (teste de arquitetura executado no build):

```text
regras_de_dependencia = {
  apresentacao:   pode_depender_de [aplicacao, transversais],
  aplicacao:      pode_depender_de [dominio, transversais],
  dominio:        pode_depender_de [transversais],
  infraestrutura: pode_depender_de [dominio, aplicacao, transversais]   // implementa as interfaces de ambos
}
para cada importacao (origem -> destino):
    se destino nao esta em regras_de_dependencia[camada(origem)]:
        falhar_build("dependência proibida: " + origem + " -> " + destino)
detectar_ciclos_entre_camadas() => falhar_build se houver
```

Medição do sumidouro por caso de uso:

```text
para cada caso_de_uso:
    trilha = camadas atravessadas pela chamada
    vazia(camada) = metodo da camada só repassa argumentos e devolve o retorno,
                    sem condição, cálculo, transformação, acesso a recurso ou controle de transação
    pontuacao = quantidade de camadas vazias na trilha
sumidouro_total = casos_de_uso com 2 ou mais camadas vazias / total de casos de uso
se sumidouro_total >= 0.8: reavaliar o estilo ou abrir as camadas ociosas
se sumidouro_total ~ 0.2:  aceitável
// 20% e 80% são heurística; o critério operacional é o custo de manter camadas que não agregam
```

Sinal de que o corte técnico está no limite: contar, nas últimas N mudanças de negócio, em quantas camadas cada uma tocou. Se quase todas tocam todas as camadas e envolvem vários times, passar o nível superior para organização por assunto.

## Referências

**Livros**

- Eric Evans, *Domain-Driven Design: Tackling Complexity in the Heart of Software*, seção Layered Architecture (síntese publicada pelo próprio autor em DDD Reference) — https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf — embasa: concentrar a lógica de domínio em uma camada isolada de interface, aplicação e infraestrutura, dependência só para baixo, objetivo de isolamento e possibilidade de padrões como a arquitetura hexagonal.
- Martin Fowler, *Patterns of Enterprise Application Architecture*, página do livro e catálogo (padrão Service Layer) — https://martinfowler.com/books/eaa.html e https://martinfowler.com/eaaCatalog/serviceLayer.html — embasa: tema da divisão em camadas de aplicações corporativas e o papel da camada de serviço (fronteira da aplicação, operações disponíveis, coordenação e controle de transações). O texto do capítulo 1 (Layering) não foi aberto; a regra sobre camadas é confirmada pelas fontes abertas abaixo.
- Mark Richards e Neal Ford, *Fundamentals of Software Architecture*, cap. 10 (Layered Architecture Style) (não aberto: citado por conhecimento consolidado) — embasa: topologia técnica em camadas, camadas abertas e fechadas, camadas de isolamento, sumidouro, regra 80/20, classificação de características; confirmado pelos guias abertos https://the-evise.github.io/fundamentals-of-software-architecture/chapter-10-layered-architecture-style.html e https://romerogabriel.github.io/mastering-software-architecture/arch_styles/layered_arch
- Frank Buschmann et al., *Pattern-Oriented Software Architecture, Volume 1*, padrão Layers (não aberto: citado por conhecimento consolidado) — embasa: construir do nível mais baixo de abstração para o mais alto, camadas estritas e relaxadas; confirmado pela síntese em https://learn.microsoft.com/en-us/previous-versions/msp-n-p/ff650258(v=pandp.10)

**Artigos/papers**

- Alvine B. Belle et al., *Systematically reviewing the layered architectural pattern principles and their use to reconstruct software architectures* — https://arxiv.org/pdf/2112.01644 — embasa: definição do padrão, distinção entre camada (visão estática) e tier (visão dinâmica, física), estrita × relaxada, violações de salto de chamada e de chamada para cima, grafo acíclico, ausência de construto de camada nas linguagens, estudo empírico de que a estrita raramente é imposta.

**Blogs**

- Martin Fowler, *PresentationDomainDataLayering* — https://martinfowler.com/bliki/PresentationDomainDataLayering.html — embasa: três camadas, direção das dependências, lógica no domínio, camadas lógicas e não tiers, não usar apresentação-domínio-dados como módulo de topo em sistemas grandes, times por camada como antipadrão.
- Martin Fowler, *AnemicDomainModel* — https://martinfowler.com/bliki/AnemicDomainModel.html — embasa: definição de modelo de domínio anêmico, custo sem benefício, camada de serviço fina e domínio com comportamento.

**Sites/guias de referência**

- *Layered Application*, guia de padrões da Microsoft (patterns & practices, arquivado) — https://learn.microsoft.com/en-us/previous-versions/msp-n-p/ff650258(v=pandp.10) — embasa: camadas estritas e relaxadas, dependência só para baixo, comunicação de baixo para cima por eventos e callbacks, fachada de camada, tratamento de erros entre camadas, benefícios e passivos (desempenho, mudanças que percolam).
- *Layering*, guia de práticas do OpenUP (material do curso TDDC88, Linköping) — https://www.ida.liu.se/~TDDC88/openup/core.tech.common.extend_supp/guidances/guidelines/layering_F169CF07.html — embasa: número de camadas (começar com poucas; acima de dez, escrutínio), critério de agrupar por frequência e causa de mudança, relaxada sem cadeia de repasse.
- *Chapter 10: Layered Architecture Style* (guia de estudo de *Fundamentals of Software Architecture*) — https://the-evise.github.io/fundamentals-of-software-architecture/chapter-10-layered-architecture-style.html — embasa: partição técnica × domínio, camadas abertas e fechadas, sumidouro, 80/20, fragilidade do isolamento, quando serve e quando aperta, teste de arquitetura como governança.
- *Layered Architecture* (notas de estudo de arquitetura) — https://romerogabriel.github.io/mastering-software-architecture/arch_styles/layered_arch — embasa: camadas abertas para utilitários transversais, diretriz 80/20, prós e contras, quando usar e evitar.
