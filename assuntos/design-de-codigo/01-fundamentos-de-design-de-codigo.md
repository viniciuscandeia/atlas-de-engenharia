---
assunto: "design-de-codigo"
topico: "fundamentos-de-design-de-codigo"
resumo: "Base conceitual do design de código: complexidade (essencial × acidental e seus sintomas), decomposição em módulos por ocultação de informação, interface × implementação, módulos profundos, abstração e seu vazamento, separação de interesses e o equilíbrio entre design e entrega."
quando_ler: "Antes de decompor um sistema ou componente em módulos, ao avaliar se um design reduz ou aumenta o custo de mudança, e ao precisar do vocabulário comum (complexidade, módulo profundo, vazamento de informação) usado pelos demais tópicos de design de código."
relacionados: [design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/03-legibilidade-nomes-e-funcoes, design-de-codigo/04-abstracao-duplicacao-e-simplicidade, design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/07-contratos-invariantes-e-modelagem-com-tipos, design-de-codigo/08-paradigma-funcional-e-imutabilidade, design-de-codigo/20-modularizacao-em-pacotes, design-de-codigo/21-design-de-interfaces-de-modulos-e-bibliotecas, design-de-codigo/22-code-smells, design-de-codigo/26-calibragem-do-design-ao-contexto, arquitetura-e-estilos, planejamento-e-requisitos, decisoes-e-documentacao]
---
# Fundamentos de design de código: complexidade, modularidade e ocultação de informação

## Conceitos

**Para que serve o design de código.** Software de sucesso é alterado continuamente: usuários inventam usos novos, o ambiente (equipamentos, leis, sistemas vizinhos) muda e o código tem de acompanhar. Por isso o custo dominante de um sistema não é escrevê-lo uma vez, e sim entendê-lo e modificá-lo muitas vezes. Design de código é o conjunto de decisões sobre como dividir o código em módulos, o que cada módulo expõe, o que esconde e de quais outros módulos depende. O objetivo único que justifica essas decisões é **controlar o custo de mudança** (e o custo de entendimento que precede toda mudança). Design que não reduz esse custo é cerimônia.

**Complexidade.** Definição operacional: é tudo na estrutura de um sistema que o torna difícil de entender e de modificar. Ela é uma propriedade vista por quem lê e altera o código, não por quem o escreveu: o autor sempre acha o próprio código claro. Três sintomas permitem reconhecê-la cedo:

| Sintoma | Como aparece | Teste prático |
|---|---|---|
| Amplificação de mudança | Uma alteração conceitualmente simples exige edições em muitos lugares | Conte quantos arquivos/módulos mudam para alterar uma única decisão (formato, regra, limite) |
| Carga cognitiva | O desenvolvedor precisa manter muita informação na cabeça para fazer uma alteração segura | Quanto é preciso ler fora do módulo editado para saber que a mudança está correta? Mais linhas simples e explícitas podem custar menos que menos linhas densas |
| Desconhecidos desconhecidos | Não é evidente o que precisa ser alterado, nem se há algo que se deveria saber e não se sabe | Há dependências que só se descobrem quebrando algo? O pior sintoma, porque não há aviso |

Duas causas produzem os três sintomas: **dependências** (um trecho não pode ser entendido ou alterado isoladamente; são inevitáveis, então o objetivo é minimizá-las e torná-las óbvias) e **obscuridade** (informação importante não está aparente: dependência oculta, inconsistência, documentação ausente). A complexidade se acumula em incrementos pequenos, cada um "razoável"; por isso é difícil de prevenir e muito mais difícil de remover depois.

**Complexidade essencial × acidental.** A distinção vem da análise do que torna o desenvolvimento difícil:

- *Essencial*: dificuldade inerente ao problema (regras de negócio, volume de casos, estados possíveis, exigências de conformidade com sistemas e instituições externos). Nenhum design a elimina; o design só decide em quem ela pesa e onde fica contida.
- *Acidental*: dificuldade que decorre da forma como o sistema é produzido e não do problema (representação em uma linguagem, mapeamento para a máquina, restrições de desempenho, ferramentas ruins, estrutura mal escolhida). É o alvo do design.

Duas leituras compatíveis, com ênfases diferentes. A leitura clássica vê a complexidade como propriedade essencial do software, decomposta em quatro propriedades inerentes: *complexidade* (nenhuma parte é igual a outra; repetições viram sub-rotinas; o número de estados cresce de forma não linear com o tamanho), *conformidade* (arbitrariedades de interfaces externas que nenhum redesenho interno elimina), *mutabilidade* (todo software útil é pressionado a mudar) e *invisibilidade* (a estrutura não tem representação geométrica natural; são vários grafos sobrepostos, de controle, dados, dependência e tempo). Conclusão prática dessa leitura: removendo todo o trabalho acidental, o ganho só passa de uma ordem de grandeza se o acidental for mais de 9/10 do esforço, o que é improvável; logo o foco precisa estar na estrutura conceitual. A leitura refinada define essencial como o estritamente necessário ao problema *do usuário* (tudo o que a equipe teria de considerar mesmo num mundo ideal de linguagem e infraestrutura perfeitas) e acidental como todo o resto, e afirma que boa parte da complexidade real é acidental. Identifica como fontes principais de complexidade acidental o **estado mutável** (um teste feito em um estado nada diz sobre o comportamento em outro, e o número de estados explode) e o **controle** (a ordem em que as coisas acontecem).

> Nota (posição minoritária): a leitura clássica trata a complexidade em si como inerente ao software; a refinada nega isso (é possível escrever software simples) e define "essencial" relativamente ao problema do usuário, não ao software. Este tópico adota o uso operacional comum às duas: antes de reduzir qualquer complexidade, pergunte "o usuário precisaria lidar com isto se a tecnologia fosse ideal?". Se sim, é essencial: contenha-a e documente-a. Se não, é acidental: elimine-a ou isole-a.

**Módulo e a decomposição.** Módulo, neste tópico, é qualquer unidade com interface e implementação: função, classe, pacote, subsistema, serviço. Na definição original é uma *atribuição de responsabilidade*, não um subprograma. Os benefícios esperados da modularização são três: gerencial (grupos trabalham em paralelo com pouca comunicação), flexibilidade (mudança drástica em um módulo sem mudar outros) e compreensibilidade (estudar o sistema um módulo por vez). Esses benefícios dependem do **critério** usado para cortar, não da mera existência de módulos.

**Critério de decomposição: ocultação de informação.** Há dois critérios que produzem módulos igualmente "bem definidos" e executáveis equivalentes:

1. *Sequência de processamento* (fluxograma): cada etapa maior do processamento vira módulo (ler, transformar, ordenar, imprimir, mais um controlador). As interfaces entre módulos são formatos de dados e tabelas compartilhados. Resultado: toda decisão sobre representação dos dados é conhecida por todos; mudar o formato de armazenamento muda todos os módulos; o sistema só é compreensível como um todo; o desenvolvimento independente exige definir formatos complexos antes de começar.
2. *Ocultação de informação*: começa-se por uma lista das decisões de projeto difíceis ou prováveis de mudar; cada módulo é caracterizado pelo conhecimento de uma decisão que esconde dos demais, e sua interface é escolhida para revelar o mínimo possível sobre o funcionamento interno. Os módulos deixam de corresponder a etapas: um módulo de armazenamento é usado em quase toda ação do sistema. Resultado: a mudança de uma decisão (como armazenar, se materializa ou calcula sob demanda, quando ordenar) fica confinada a um módulo; as interfaces são simples (nomes de funções e tipos de parâmetros) e o desenvolvimento independente começa mais cedo.

A ordem no tempo em que o processamento acontece **não deve** ser usada para decompor: ela é, ela própria, uma decisão provável de mudar. A abordagem por ocultação sobreviveu inclusive a trocar o tipo de implementação final (por exemplo, de um tradutor compilado para um interpretado), pois as decisões escondidas eram as mesmas. Exemplos de segredos legítimos de módulo: uma estrutura de dados com suas ligações internas e seus procedimentos de acesso e modificação; o formato de blocos de controle e mensagens; códigos de caracteres e ordenações; a sequência em que itens são processados; a sequência de instruções necessária para chamar uma rotina.

Corolário importante, admitido pela própria definição original: a interface também pode revelar demais. Especificar uma ordem de saída que ninguém precisava restringiu implementações legítimas (por exemplo, uma em que os itens já saem ordenados e a etapa de ordenação é vazia). Interface mínima é parte do critério.

**Interface × implementação.** A interface de um módulo é tudo o que quem o usa precisa saber para usá-lo corretamente. Tem uma parte **formal** (assinaturas, tipos, nomes: verificável pela linguagem ou ferramenta) e uma parte **informal** (comportamento, efeitos colaterais, pré e pós-condições, restrições de ordem de chamada, tratamento de erros: só aparece na documentação ou na leitura da implementação). A implementação é todo o resto. Quanto mais da parte informal um usuário precisa conhecer, maior a carga cognitiva e maior o risco de desconhecidos desconhecidos.

**Módulos profundos × rasos.** Pense em cada módulo como um retângulo: a *área* é a funcionalidade entregue, a *largura da borda superior* é o custo da interface. Benefício = funcionalidade; custo = interface.

- *Módulo profundo*: muita funcionalidade atrás de interface simples. Absorve complexidade para dentro e a esconde. Os casos comuns são fáceis, e os raros, possíveis.
- *Módulo raso*: interface complexa em relação ao que faz (muitos parâmetros, muitas classes e envoltórios para operar o caso comum, métodos que apenas repassam a chamada). Quase não esconde nada; o usuário paga o custo de aprender a interface sem receber a simplificação.

A consequência é uma crítica direta à regra "classes e funções sempre pequenas": dividir em muitas unidades minúsculas multiplica interfaces, código de cola e relacionamentos, e aumenta a complexidade total (síndrome de excesso de classes). Tamanho não é o critério; a razão funcionalidade/interface é. Sinais de que uma camada não agrega: ela oferece a mesma abstração da camada vizinha, tem métodos que só delegam, ou propaga variáveis por longas cadeias de chamadas.

> Nota (posição minoritária): parte da literatura de código limpo recomenda unidades de poucas linhas e favorece muitas funções pequenas. A posição aqui adotada (módulos profundos) diverge: dividir só compensa quando cada parte resultante tem interface mais simples que o todo e abstração própria. Os dois campos concordam em nomes expressivos e na eliminação de duplicação; discordam sobre o limite de tamanho e o valor de comentários. Veja [legibilidade, nomes e funções](./03-legibilidade-nomes-e-funcoes.md) para o outro lado e [calibragem do design ao contexto](./26-calibragem-do-design-ao-contexto.md) para quando cada um se aplica.

**Vazamento de informação.** Ocorre quando uma mesma decisão de projeto aparece em mais de um módulo (dois módulos conhecem o mesmo formato de arquivo, o mesmo layout de tabela, a mesma regra de ordenação). É a antítese da ocultação e cria dependência oculta. O vazamento mais difícil de ver é o "pela porta dos fundos": nenhuma interface o menciona, mas os dois módulos o assumem. Correção: reorganizar para que cada conhecimento afete uma única unidade (fundir os módulos, ou extrair um novo módulo que concentre a decisão). Vale também para métodos privados dentro de uma classe.

**Abstração.** Abstração é uma visão simplificada de uma entidade que omite detalhes sem importância para o uso pretendido. Uma abstração é boa quando só omite o que é realmente irrelevante para quem a usa; é ruim quando omite algo importante (gera erros, pois o usuário não sabe do detalhe) ou inclui detalhes sem importância (gera carga cognitiva sem benefício). Módulo profundo é, em essência, uma abstração bem escolhida.

**Vazamento de abstração.** Toda abstração não trivial vaza, em algum grau: o detalhe escondido emerge e causa o problema que a abstração prometia evitar. O exemplo canônico: um protocolo de transporte confiável sobre uma rede não confiável promete entrega íntegra e em ordem, mas, se o cabo é cortado ou a rede satura, o comportamento "vaza" como lentidão ou falha total. Outros: dois percursos logicamente equivalentes sobre uma matriz com custos muito diferentes por causa da memória virtual; consultas declarativas logicamente equivalentes com tempos que variam por ordens de grandeza; arquivos remotos que se comportam como locais até o servidor cair. Consequências para quem projeta e para quem usa:

- Abstrações economizam trabalho, não conhecimento: quem as usa ainda precisará entender a camada de baixo quando ela vazar.
- Geradores de código e ferramentas que escondem detalhes falham nos casos de borda, e quem não entende o que foi gerado não consegue diagnosticar.
- Depurar um vazamento sem conhecer a camada inferior pode custar dias ou semanas.
- Projetista de módulo: documente na interface *informal* os limites conhecidos (custos, falhas possíveis, ordem de chamadas) em vez de fingir que não existem; não prometa na abstração o que a implementação não pode garantir (por exemplo, "acesso remoto" que se apresenta como "acesso local").

**Separação de interesses.** Princípio de pensamento atribuído à tradição da programação estruturada: isolar deliberadamente um aspecto de um problema para estudá-lo por si, deixando temporariamente os outros de lado, sabendo que é isso que se está fazendo. Exemplo clássico: estudar a correção de um programa separadamente da eficiência. Aplica-se no tempo (fases), por qualidade (correção × desempenho), por visão (fluxo de dados × fluxo de controle) e por fronteira de módulo. Relação com modularidade: modularizar é uma aplicação da separação de interesses a componentes, mas o princípio é mais amplo (separar requisitos de implementação não exige modularidade). Cuidado: separar não é ignorar. Interesses transversais (segurança, registro de eventos, transações) atravessam módulos e precisam ser projetados desde o início; separação perfeita nem sempre é possível. Separação de interesses diz *o que* isolar; ocultação de informação diz *com que critério* cortar e *o que* esconder atrás da fronteira. Use os dois juntos: o interesse isolado vira um módulo cuja interface esconde as decisões variáveis daquele interesse.

**Programação tática × estratégica.**

- *Tática*: o objetivo é fazer a funcionalidade de hoje funcionar o mais rápido possível; cada atalho parece barato e a complexidade se acumula em incrementos, tornando um bom design quase impossível.
- *Estratégica*: o objetivo principal é um bom design que também funciona; cada alteração deixa a estrutura igual ou melhor, e o design é trabalho contínuo e incremental (cada incremento é uma abstração, não só uma funcionalidade), não uma fase inicial.

O argumento econômico: a hipótese da *resistência do design* (design stamina hypothesis) afirma que um projeto sem design entrega mais rápido no começo, mas a produtividade decai conforme o código se degrada, enquanto um projeto com bom design começa mais lento e mantém produtividade quase constante; as curvas de funcionalidade acumulada se cruzam na *linha de retorno do design* (design payoff line). Abaixo dela, cortar design pode ser troca racional; acima, é falsa economia, pois se entrega mais tarde. Estimativa prática de investimento: algo como 10% a 20% do tempo de desenvolvimento em melhoria de design, com ganho de velocidade perceptível em meses.

> Nota (posição minoritária): a hipótese é uma conjectura sem prova objetiva (não há medida confiável de produtividade nem de qualidade de design), e a posição da linha de retorno é julgamento, não dado: defende-se que está em semanas, e não em meses, mas isso é discutível. A faixa de 10% a 20% é heurística de um autor. Há contexto em que a abordagem tática é defensável: protótipos descartáveis e a primeira versão de uma empresa nascente cujo código tem horizonte curto. Nesses casos, decida de forma consciente e registre o prazo de validade; o que não se defende é a tática como modo padrão de um sistema que viverá anos. Para calibrar por contexto, veja [calibragem do design ao contexto](./26-calibragem-do-design-ao-contexto.md); para gerir a dívida aceita de propósito, veja [decisões e documentação](../decisoes-e-documentacao/).

**Vocabulário comum usado nos demais tópicos.**

| Termo | Sentido neste conhecimento |
|---|---|
| Complexidade | O que torna o sistema difícil de entender e modificar; medida pelos três sintomas |
| Dependência | Relação em que um trecho não pode ser entendido ou alterado sem outro |
| Obscuridade | Informação importante não evidente |
| Módulo | Unidade com interface e implementação (função, classe, pacote, serviço) |
| Segredo do módulo | Decisão de projeto que só ele conhece |
| Interface formal / informal | O que a ferramenta verifica / o que só a documentação ou a leitura revela |
| Módulo profundo / raso | Muita funcionalidade por interface simples / interface cara para pouco benefício |
| Vazamento de informação | Mesma decisão conhecida por mais de um módulo |
| Vazamento de abstração | Detalhe escondido que reaparece e afeta o usuário da abstração |
| Decomposição temporal | Cortar módulos por ordem de execução |
| Atravessamento | Interesse (registro, segurança, transação) que corta vários módulos |

O detalhamento de tipos de coesão e de acoplamento e as métricas correspondentes ficam em [coesão e acoplamento](./02-coesao-e-acoplamento.md). Estilos arquiteturais e particionamento em nível de sistema ficam em [arquitetura e estilos](../arquitetura-e-estilos/); atributos de qualidade e análise de trade-offs, em [planejamento e requisitos](../planejamento-e-requisitos/); gestão de dívida técnica, em [decisões e documentação](../decisoes-e-documentacao/).

## Regras

1. **DEVE** tratar a redução do custo de mudança e de entendimento como o critério de todo julgamento de design. Porque: design é justificado pelo que torna futuras alterações baratas; estética sem esse efeito é custo.
2. **DEVE** decompor por decisões de projeto prováveis de mudar ou difíceis, cada módulo escondendo uma delas, e não por etapas do processamento. Porque: a mudança de uma decisão fica confinada a um módulo e a ordem de execução é, ela mesma, volátil.
3. **DEVE** listar, antes de cortar módulos, as decisões candidatas a segredo (formato de dados, onde e como armazenar, algoritmo, política de ordenação, formato externo, ordem de processamento) e atribuir cada uma a exatamente um módulo. Porque: decisão sem dono vaza para vários módulos.
4. **DEVE** manter a interface mínima: expor só o que o usuário precisa e nenhuma restrição desnecessária (como uma ordem de saída que ninguém exigiu). Porque: interface que revela demais fecha implementações legítimas e cria dependência.
5. **DEVE** buscar módulos profundos: interface simples escondendo funcionalidade substancial, com o caso comum simples e o caso raro possível. Porque: a complexidade é absorvida uma vez dentro do módulo em vez de ser repetida em cada usuário.
6. **DEVE** concentrar numa única unidade cada pedaço de conhecimento (formato, protocolo, regra de decisão), e tratar como defeito de design a mesma decisão conhecida por dois módulos. Porque: vazamento de informação gera amplificação de mudança e dependências ocultas.
7. **DEVE** documentar na interface informal tudo o que o usuário precisa saber e não está na assinatura (efeitos, ordem de chamada, custos relevantes, erros possíveis, limites conhecidos da abstração). Porque: informação importante não evidente é obscuridade e produz desconhecidos desconhecidos.
8. **DEVE** classificar a complexidade antes de atacá-la (essencial ao problema ou acidental) e tentar eliminar a acidental e conter e documentar a essencial. Porque: eliminar o essencial é impossível e gasta esforço; manter o acidental é desperdício permanente.
9. **DEVERIA** reduzir estado mutável e dependência de ordem de execução ao mínimo necessário, e tornar explícito o que sobra. Porque: são as duas maiores fontes de complexidade acidental; um teste em um estado nada garante sobre outro.
10. **DEVERIA** puxar complexidade para baixo (o implementador absorve o trabalho difícil) em vez de empurrá-la ao usuário por parâmetros de configuração, desde que isso reduza a complexidade total. Porque: há muito mais usuários do módulo do que implementadores, e parâmetro de configuração costuma ser desculpa para não resolver o problema.
11. **DEVERIA** definir erros fora de existência quando possível (redefinir a operação para que a condição deixe de ser erro, mascarar o erro em camada inferior, agregar o tratamento em um ponto, ou falhar de forma explícita quando irrecuperável). Porque: exceções quebram o fluxo normal, os caminhos de erro raramente executam e é onde os defeitos graves se escondem.
12. **DEVERIA** projetar duas alternativas radicalmente diferentes para cada módulo importante e compará-las (qual tem interface mais simples, qual é mais geral, qual permite implementação mais eficiente). Porque: o primeiro desenho raramente é o melhor e a comparação expõe o que se estava assumindo.
13. **DEVERIA** preferir interface de uso suficientemente geral para o necessário hoje e para usos vizinhos, sem inventar requisitos futuros. Porque: operações gerais são mais simples e profundas; operações especializadas viram módulos rasos e vazam conhecimento da aplicação.
14. **DEVERIA** exigir que cada camada ofereça uma abstração diferente da camada vizinha. Porque: camada que repete a abstração da vizinha só acrescenta interface e delegação.
15. **DEVERIA** praticar design estratégico: a cada alteração, deixar a estrutura igual ou melhor, e reservar uma fração contínua do esforço (ordem de 10% a 20%) a melhorias de design. Porque: a complexidade se acumula em incrementos e só se controla por incrementos contrários.
16. **EVITAR** decomposição temporal (um módulo por etapa do fluxo de execução). Porque: espalha as decisões de representação por todos os módulos e só permite compreensão do conjunto.
17. **EVITAR** subdividir por tamanho, dividir uma abstração coerente em unidades rasas apenas para ficar curta. Porque: multiplica interfaces e relacionamentos sem esconder nada.
18. **EVITAR** vender abstração como se fosse perfeita: prometer comportamento que a implementação não garante (local × remoto, instantâneo × custoso, atômico × parcial). Porque: o vazamento aparece em produção, longe de quem sabe a causa.
19. **EVITAR** tolerar complexidade "só desta vez". Porque: cada concessão é pequena e inofensiva; a soma é o sistema que ninguém consegue alterar.
20. **EVITAR** tratar separação de interesses como ignorar interesses transversais. Porque: segurança, registro e transações atravessam módulos e precisam de projeto explícito desde o início.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Vai dividir um sistema ou componente em módulos | Liste decisões prováveis de mudar e atribua uma por módulo; escreva a interface como o mínimo a revelar | Se a divisão sai por etapas do fluxo, refaça a partir das decisões |
| Uma mesma decisão (formato, regra, limite) aparece em dois ou mais módulos | Mova a decisão para um único módulo (fundindo ou extraindo) | Se não puder mover, registre a dependência explicitamente na interface informal dos dois lados |
| Um módulo tem interface quase tão complexa quanto sua implementação | Aprofunde: absorva decisões, ofereça padrões sensatos, reduza parâmetros | Se não esconde nada, considere fundi-lo ao módulo que o usa |
| Uma camada repete a abstração da vizinha ou só delega | Elimine a camada ou dê-lhe uma abstração própria | Se existe por compatibilidade ou fronteira organizacional, documente e mantenha fina |
| Um parâmetro de configuração é proposto "para o usuário decidir" | Decida por padrão sensato dentro do módulo; exponha só se o usuário tem informação que o módulo não tem | Se a variação é real, ofereça poucos pontos de configuração com padrões bons |
| Uma condição de erro é frequente ou o chamador sempre a trata do mesmo jeito | Redefina a operação para que não seja erro, mascare ou agregue o tratamento | Se a informação importa a quem chama, exponha o erro explicitamente |
| A complexidade é essencial (regra do problema) | Contenha em um módulo dedicado, nomeie bem, documente o porquê | Se é acidental, elimine ou isole |
| Há dúvida entre duas estruturas | Esboce as duas e compare por interface mais simples, generalidade e eficiência | Se uma é claramente reversível e barata, escolha e siga |
| Prazo curto força atalho | Faça o atalho conscientemente, isole-o atrás de interface estável e registre quando será revisto | Se o horizonte do código é de meses ou anos, não corte design: está acima da linha de retorno |
| A abstração tem custo ou falha que o usuário precisa prever | Documente o limite na interface informal; ofereça meio de observar | Se a abstração é frágil demais para esconder, exponha o detalhe relevante como parte da interface |
| Um interesse (registro, segurança, transação) atravessa muitos módulos | Projete um mecanismo único e explícito para o interesse | Se for tratado módulo a módulo, o vazamento é certo |

## Checklist

**Ao planejar**

- [ ] A lista de decisões prováveis de mudar foi feita e cada uma tem um único módulo dono.
- [ ] A decomposição não segue a ordem de execução; se seguir, há justificativa registrada.
- [ ] Cada módulo tem uma frase que descreve seu segredo (o que ele sabe e os outros não).
- [ ] A interface de cada módulo foi esboçada primeiro, com comportamento informal escrito (pré e pós-condições, erros, custos).
- [ ] Foram comparadas pelo menos duas alternativas para os módulos principais.
- [ ] A complexidade foi classificada: o que é essencial (contida e documentada) e o que é acidental (a eliminar).
- [ ] Estado mutável e dependência de ordem foram limitados e tornados explícitos.
- [ ] Os interesses transversais têm mecanismo único previsto.
- [ ] O horizonte de vida do código foi estimado e o nível de investimento em design é coerente com ele.

**Ao revisar**

- [ ] Mudar uma decisão (formato, armazenamento, regra) tocaria um só módulo? Teste mentalmente três mudanças prováveis.
- [ ] Há alguma decisão conhecida por mais de um módulo (inclusive "pela porta dos fundos", como dois módulos que assumem o mesmo formato)?
- [ ] Algum módulo é raso: interface quase do tamanho da implementação, métodos que só delegam, vários envoltórios para o caso comum?
- [ ] Alguma interface revela mais do que o necessário (ordem, formato, estrutura interna)?
- [ ] Alguma camada repete a abstração da vizinha ou propaga variáveis por cadeias de chamadas?
- [ ] Dá para descrever cada módulo de forma simples, e os nomes são fáceis de escolher? Se não, a abstração provavelmente está mal cortada.
- [ ] O que o usuário precisa saber e não está na assinatura está escrito (efeitos, custos, erros, limites)?
- [ ] Há erros que poderiam ser redefinidos para não existir, ou exceções tratadas do mesmo jeito em todo chamador?
- [ ] A alteração deixou a estrutura igual ou melhor, ou acrescentou um atalho sem prazo?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Uma mudança pequena (novo campo, outro formato) toca muitos arquivos | Localize a decisão que vazou e concentre-a em um módulo; veja [coesão e acoplamento](./02-coesao-e-acoplamento.md) |
| Módulos nomeados por etapas (leitor, transformador, gravador) que compartilham estruturas de dados | Recortar por decisão escondida; passar a estrutura para um módulo dono com acessores |
| Dois módulos que "combinam" o formato de um arquivo, tabela ou mensagem sem que nenhuma interface o diga | Extrair um módulo que concentre o formato e exponha operações |
| Muitas classes ou funções minúsculas, cada uma com poucas linhas, e para usar o caso comum é preciso combinar três delas | Fundir em módulo profundo com padrão sensato para o caso comum |
| Métodos ou camadas que apenas repassam a chamada com a mesma assinatura | Remover a camada ou acrescentar abstração própria |
| Variável (contexto, opção) carregada por toda uma cadeia de chamadas só para chegar ao fundo | Objeto de contexto por instância ou módulo que a detenha, com disciplina para não virar depósito |
| Muitos parâmetros de configuração "para flexibilidade", com todo usuário copiando o mesmo conjunto | Fixar padrão no módulo; manter só a configuração que o módulo não pode saber |
| Toda chamada embrulhada em tratamento do mesmo erro | Redefinir a operação para o erro não existir, ou tratá-lo uma vez em camada inferior |
| Interface que fixa ordem, formato ou estrutura interna que ninguém pediu | Reduzir a especificação ao mínimo observável |
| Documentação apenas repete o nome do método, e o que importa (custo, ordem de chamada, falhas) só está na implementação | Escrever a interface informal; o que é conhecimento do projetista e não está no código deve estar no comentário |
| "Funciona como se fosse local/atômico/instantâneo" e falha sob carga ou falha parcial | Declarar o limite na interface; expor ao usuário a parte do detalhe que ele precisa controlar |
| Equipe corta design "para entregar" e a velocidade cai a cada sprint | Reservar investimento contínuo de design; reavaliar onde está a linha de retorno |
| Ferramenta ou gerador esconde o mecanismo e ninguém sabe diagnosticar quando falha | Exigir que ao menos alguém domine a camada inferior; manter formas de inspecionar o gerado |
| Estado mutável compartilhado e dependências de ordem não documentadas | Encapsular o estado em um módulo, expor operações, tornar a ordem parte da interface ou eliminá-la |

## Exemplo agnóstico

Problema: dado um conjunto de linhas de texto, produzir todas as rotações circulares de cada linha em ordem alfabética.

**Decomposição por etapas (frágil).** Cada módulo conhece o formato interno das estruturas de dados dos outros.

```
modulo Entrada:       lê linhas, empacota caracteres em um buffer, grava índice_de_linhas
modulo Rotacao:       lê buffer e índice_de_linhas, produz tabela_de_rotacoes (endereço inicial de cada rotação)
modulo Ordenacao:     lê buffer e tabela_de_rotacoes, produz tabela_ordenada
modulo Saida:         lê buffer e tabela_ordenada, imprime
modulo Controle:      chama os quatro em sequência

// mudar o empacotamento do buffer: altera os 4 módulos
// ordenar sob demanda em vez de uma vez: Saida assumia tabela pronta, altera Saida
// não guardar rotações, calcular por demanda: Ordenacao e Saida conhecem a tabela, alteram-se
```

**Decomposição por ocultação (resistente).** Cada módulo esconde uma decisão.

```
modulo ArmazenamentoDeLinhas      // segredo: como e onde as linhas ficam
    caractere(l, p, c) -> char
    totalPalavras(l) -> int
    totalLinhas() -> int
    inserirLinha(texto)

modulo Rotacoes                   // segredo: materializa ou calcula; como indexa
    prepararRotacoes()
    caractereRotacao(i, p, c) -> char
    linhaOriginal(i) -> int
    // interface mínima: garante que todas as rotações existem, sem repetição,
    // e que se sabe a linha original; NÃO promete ordem (evita fechar alternativas)

modulo Ordenador                  // segredo: quando e como ordenar (uma vez, sob demanda, parcial)
    ordenar()
    ithRotacao(k) -> indice       // a k-ésima rotação em ordem alfabética

modulo Entrada     // segredo: formato de entrada
modulo Saida       // segredo: formato de saída
modulo Controle    // coordena

// mudar empacotamento/local de armazenamento: só ArmazenamentoDeLinhas
// materializar ou calcular rotações:        só Rotacoes
// ordenar uma vez ou sob demanda:           só Ordenador (ninguém detecta quando ocorre)
```

**Módulo raso × profundo (interface).**

```
// raso: o caso comum exige compor três objetos que o usuário nunca usa isoladamente
arquivo  = abrirArquivo(caminho)
buffer   = envolverEmBuffer(arquivo)
leitor   = envolverEmLeitorDeObjetos(buffer)

// profundo: o caso comum é uma chamada; buffer é padrão; a variação é rara e possível
leitor = abrirLeitor(caminho)                       // caso comum
leitor = abrirLeitor(caminho, semBuffer = verdadeiro) // caso raro, explícito
```

**Definir erro fora de existência (interface).**

```
// com erro: o chamador precisa tratar "inexistente" em toda chamada
remover(chave)    -> erro se a chave não existe

// redefinido: a pós-condição é "a chave não existe depois da chamada"
garantirAusente(chave)    // sucesso tanto se existia quanto se não existia
```

## Referências

**Livros**

- John Ousterhout, *A Philosophy of Software Design*, caps. 1 a 11 (complexidade e sintomas, programação tática × estratégica, módulos profundos, ocultação de informação, camadas, puxar complexidade para baixo, erros, projetar duas vezes) — https://web.stanford.edu/~ouster/cgi-bin/book.php (página do autor, aberta) — resumo por capítulo: https://dev.to/carstenbehrens/summary-of-a-philosophy-of-software-design-by-john-ousterhout-c52 e notas: https://lethain.com/notes-philosophy-software-design/ (resumos abertos; o texto integral do livro não foi aberto) — embasa: definição de complexidade, os três sintomas e as duas causas, tática × estratégica e a faixa de 10% a 20%, módulos profundos × rasos, excesso de classes, vazamento de informação, definir erros fora de existência, projetar duas vezes, lista de sinais de alerta.
- Steve McConnell, *Code Complete*, 2ª ed., cap. 5 (Design in Construction: complexidade como imperativo técnico primário, ocultação de informação como heurística de projeto) — (não aberto: citado por conhecimento consolidado; as regras de ocultação de informação e de gestão de complexidade estão confirmadas por Parnas e Ousterhout acima) — embasa: o enquadramento de gestão de complexidade e ocultação como heurística de design.

**Artigos/papers**

- D. L. Parnas, *On the Criteria To Be Used in Decomposing Systems into Modules*, Communications of the ACM, 1972 — https://cse.sc.edu/~mgv/csce330f24/ParnasCriteria.pdf — embasa: comparação entre decomposição por fluxograma e por ocultação de informação, critério "módulo = decisão escondida", decisões prováveis de mudar, interface mínima, não decompor por ordem temporal, benefícios esperados da modularização.
- Frederick P. Brooks Jr., *No Silver Bullet: Essence and Accident in Software Engineering*, 1986 (reimpresso em *The Mythical Man-Month*, ed. de aniversário) — https://worrydream.com/refs/Brooks-NoSilverBullet.pdf — embasa: essência × acidente, as quatro propriedades inerentes (complexidade, conformidade, mutabilidade, invisibilidade), o argumento dos 9/10, hierarquia como corte de ligações.
- Ben Moseley, Peter Marks, *Out of the Tar Pit*, 2006 — https://curtclifton.net/papers/MoseleyMarks06a.pdf — embasa: complexidade como causa raiz, definição de essencial e acidental relativa ao problema do usuário, estado mutável e controle como fontes de complexidade acidental, efeito do estado sobre testes.
- Edsger W. Dijkstra, *On the Role of Scientific Thought* (EWD447), 1974 — https://bengravell.github.io/knowledge-base/papers/1974_dijkstra_on_the_role_of/ (página de resumo, aberta; o texto original não foi aberto) — embasa: origem e definição da separação de interesses; confirmado em https://en.wikipedia.org/wiki/Separation_of_concerns (aberta) — embasa: aplicações (por tempo, qualidade, visão, módulo), relação com modularidade e interesses transversais.

**Blogs**

- Joel Spolsky, *The Law of Leaky Abstractions*, 2002 — https://www.joelonsoftware.com/2002/11/11/the-law-of-leaky-abstractions/ — embasa: toda abstração não trivial vaza, exemplos de vazamento (transporte confiável, memória virtual, consultas equivalentes, arquivos remotos) e consequências para quem as usa.
- Martin Fowler, *Design Stamina Hypothesis*, 2007 — https://martinfowler.com/bliki/DesignStaminaHypothesis.html — embasa: curvas sem design × bom design, linha de retorno do design, caráter conjectural e implicação para trocar design por velocidade.

**Sites/guias de referência**

- Wikipedia, *Separation of concerns* — https://en.wikipedia.org/wiki/Separation_of_concerns — embasa: formas de aplicar a separação de interesses, relação com modularidade e limite da separação perfeita (fonte secundária).
