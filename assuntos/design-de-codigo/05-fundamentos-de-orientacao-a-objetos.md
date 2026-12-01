---
assunto: "design-de-codigo"
topico: "fundamentos-de-orientacao-a-objetos"
resumo: "Mecanismos e heurísticas de design com objetos: encapsulamento, responsabilidades, mensagens, polimorfismo, composição × herança, delegação, objeto de caso especial e o equilíbrio entre dados e comportamento."
quando_ler: "ao decidir onde colocar uma regra ou comportamento, ao escolher entre herança, composição e interface, ao revisar classes que só têm getters/setters ou que concentram tudo, ou ao trocar condicionais por polimorfismo."
relacionados: [design-de-codigo/01-fundamentos-de-design-de-codigo, design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/03-legibilidade-nomes-e-funcoes, design-de-codigo/04-abstracao-duplicacao-e-simplicidade, design-de-codigo/06-principios-solid, design-de-codigo/07-contratos-invariantes-e-modelagem-com-tipos, design-de-codigo/08-paradigma-funcional-e-imutabilidade, design-de-codigo/09-injecao-de-dependencia, design-de-codigo/10-padroes-de-projeto-gof, design-de-codigo/11-organizacao-da-logica-de-negocio, design-de-codigo/12-entidades-e-objetos-de-valor, design-de-codigo/16-servicos-de-aplicacao-e-objetos-de-transferencia, design-de-codigo/22-code-smells, design-de-codigo/23-refatoracao, design-de-codigo/26-calibragem-do-design-ao-contexto]
---
# Fundamentos do design orientado a objetos

## Conceitos

**Objeto.** Unidade que une estado e comportamento e só pode ser observada por sua interface: o conjunto de mensagens que aceita. Dois objetos que respondem igual às mesmas mensagens são indistinguíveis para quem os usa. Chamar um método é enviar uma mensagem; quem recebe decide como responder. Esse é o mecanismo central do qual derivam encapsulamento, polimorfismo e delegação.

**Objeto × tipo abstrato de dados (TAD).** São duas formas de abstração de dados, não uma só. O TAD organiza o código em torno das **operações** e esconde uma única representação; o objeto organiza o código em torno dos **construtores/variantes** e expõe apenas a interface. Consequência (o "problema da expressão"): com TAD é fácil adicionar operações novas e difícil adicionar variantes (mexe-se em todas as operações); com objetos é fácil adicionar variantes (nova classe) e difícil adicionar operações (mexe-se em todas as classes). Nenhuma das formas resolve as duas extensões. Objetos ganham em flexibilidade e extensão; TADs ganham em análise, verificação e otimização. A pergunta de projeto é "qual eixo de mudança é mais provável aqui?".

**Encapsulamento.** Esconder **decisões de projeto que podem mudar** (layout interno dos dados, algoritmo, protocolo com um armazenamento externo), e com isso proteger as **invariantes** do objeto: as condições que precisam valer sempre. Não é "campo privado": um objeto com campo privado e um acessor público para cada campo expõe a mesma coisa que campos públicos. A pergunta útil não é "estou expondo dados?", e sim "qual variabilidade estou escondendo e por quê?".

**Como o encapsulamento é quebrado sem que se perceba.**

- Acessor que devolve referência mutável ao estado interno (coleção, estrutura aninhada): o cliente altera o objeto sem passar por ele.
- Modificador (setter) que permite estado inválido ou isolado: invariantes entre campos deixam de ser garantidas.
- Um acessor por campo: a representação interna vira contrato público; mudar um campo quebra clientes.
- Cadeias de navegação (`a.b().c().d()`): o chamador conhece a estrutura interna de vários objetos.
- Herança de implementação: a subclasse depende de detalhes da superclasse (ver "Classe base frágil").
- Sequência obrigatória de chamadas (`init`, depois `configurar`, depois `usar`): o protocolo de uso vira conhecimento do cliente.

**Responsabilidade.** Obrigação de **fazer** uma tarefa ou **conhecer** uma informação (e, derivado, decidir). Projetar com objetos é distribuir responsabilidades entre colaboradores. O projeto dirigido por responsabilidade parte do que cada objeto deve fazer e conhecer, e só depois define os dados internos; o oposto é o projeto dirigido por dados, que começa pelos campos. Papéis recorrentes: detentor de informação, prestador de serviço, estruturador (mantém relações entre objetos), coordenador, controlador, interfaceador (fronteira com o exterior). Cartões CRC (Classe, Responsabilidades, Colaboradores) são a técnica clássica para explorar a distribuição: cada cartão descreve um objeto, as responsabilidades em frases curtas com verbo ativo, e os colaboradores com quem ele troca mensagens.

**Estilos de controle.** *Centralizado* (poucos objetos decidem tudo: fácil de seguir, mas a lógica de controle incha); *delegado* (decisões repartidas entre vizinhos: mais reutilizável e mais fácil de mudar); *disperso* (sem centro reconhecível: evitar).

**Heurísticas de atribuição (GRASP, Larman).** Nove, divididas entre alocar responsabilidade e avaliar o resultado:

- *Especialista na informação*: dê a responsabilidade à classe que tem a informação necessária.
- *Criador*: B cria A se B contém/agrega A, registra A, usa A de perto ou tem os dados para inicializá-lo; quanto mais condições, melhor.
- *Controlador*: o primeiro objeto fora da interface do usuário que recebe um evento de sistema; representa o sistema ou o caso de uso e **delega** em vez de fazer o trabalho.
- *Polimorfismo*: comportamento que varia por tipo vai para os tipos, chamado por operação polimórfica; o chamador não ramifica por tipo.
- *Variações protegidas*: identifique pontos de variação prevista e ponha uma interface estável ao redor.
- *Indireção*: um intermediário desacopla dois elementos.
- *Fabricação pura*: se o especialista quebra baixo acoplamento/alta coesão, crie uma classe sem correspondente no domínio para sustentá-los (o que o DDD chama de serviço).
- *Baixo acoplamento* e *alta coesão*: critérios de avaliação, não soluções. Ver [coesão e acoplamento](./02-coesao-e-acoplamento.md).

**Diga, não pergunte (*Tell, Don't Ask*).** Em vez de pedir dados ao objeto, decidir fora dele e depois alterá-lo, diga ao objeto o que fazer e deixe-o aplicar a própria lógica. Dado extraído perde o significado e o vínculo com o dono; a decisão sobre o estado de um objeto, em geral, pertence a ele. Corolários: expor o mínimo de estado; separar comandos (alteram, não retornam dados) de consultas (retornam, sem efeito colateral); respeitar a Lei de Demeter (falar com o próprio objeto, parâmetros, objetos que criou e seus componentes diretos, não com o que veio de outra chamada). Chamar vários métodos do mesmo objeto em sequência é o sinal para perguntar se duas consultas viram uma ou se duas ordens viram uma.

**Polimorfismo.** Mesmo nome de mensagem, comportamento próprio de cada receptor. Substitui condicionais sobre o tipo/estado: cada variante carrega seu ramo; o ponto de uso apenas envia a mensagem. A condicional sobrevive uma única vez, onde o objeto é escolhido/criado.

**Interface × classe abstrata × classe concreta.**

- *Interface* (papel): contrato puro, sem estado nem implementação. Cliente depende de **comportamento**, não de identidade. Permite que classes sem parentesco desempenhem o mesmo papel.
- *Classe abstrata*: contrato mais implementação parcial (esqueleto/*template method*: o algoritmo na base, ganchos nas subclasses). Só faz sentido se há uma abstração real compartilhada e a base for projetada para extensão.
- *Classe concreta*: implementação completa. É a coisa mais instável de que um cliente pode depender: depender de abstrações que mudam menos que você reduz o custo de mudança.

**Herança × composição.**

- *Herança de implementação* = delegação automática de mensagens para a superclasse + dependência embutida no código dela. É "é-um" e fixa a relação em tempo de compilação.
- *Composição* = o objeto guarda outro e delega explicitamente (sem acesso a detalhes internos). É "tem-um"/"se comporta como", troca-se em execução, e custa código de repasse.
- *Composição × agregação*: na composição o interno não tem sentido fora do contêiner; na agregação, tem.
- Inglês corrente: *composition over inheritance* (composição sobre herança). Não é absoluto: as duas costumam trabalhar juntas.

**Problema da classe base frágil.** Uma mudança aparentemente segura na classe base quebra subclasses, porque estas dependem de **detalhes de implementação** (quais métodos a base chama internamente, em que ordem). A causa típica é a **recursão aberta**: chamadas sobre `this` despacham dinamicamente e podem cair em sobrescritas. Exemplo canônico: subclasse conta elementos sobrescrevendo "adicionar" e "adicionar todos"; a base implementa "adicionar todos" chamando "adicionar"; resultado, contagem em dobro, e isso pode mudar entre versões da base. A pesquisa formal identificou cinco tipos de fragilidade e restrições de herança que a evitam. O ponto prático: a herança de implementação **viola o encapsulamento**, porque expõe à subclasse a implementação da base.

**Delegação.** Repassar a mensagem a outro objeto que implementa a responsabilidade. Com uma classe de repasse (*forwarding*) que implementa a mesma interface e embrulha outra instância, obtém-se o *decorator*: a subclasse deixa de depender da implementação interna da base e fica imune a métodos acrescentados depois. Limite: invólucros funcionam mal em arcabouços de *callback*, em que o objeto passa a si mesmo (`this`) a terceiros — a referência escapa do invólucro.

**Objeto de caso especial / objeto nulo.** Referência nula quebra o polimorfismo: todo ponto de uso precisa checar. Em vez de retornar nulo ou valor sentinela, retorna-se um objeto com a **mesma interface** que o chamador espera e comportamento neutro ou específico para o caso (cliente desconhecido, desconto zero, lista vazia). O **objeto nulo** é o caso particular em que o comportamento é "não fazer nada"; o **caso especial** é a forma geral. Reduz condicionais repetidas e centraliza o comportamento especial. Risco: esconder erros, fazendo falha parecer execução normal.

**Getters, setters e classes de dados.** Uma classe só com campos e acessores é um **saco de dados** (*data class*): quem usa os dados contém a lógica que deveria estar na classe. Quando as regras de negócio migram para serviços que só leem e escrevem nesses sacos, tem-se o **modelo de domínio anêmico**: paga-se o custo de um modelo de objetos sem o benefício de organizá-lo por comportamento; é, na prática, roteiro de transação. O extremo oposto, o **objeto-deus**, concentra tudo e viola coesão. O alvo: objetos com **comportamento coeso sobre o próprio estado**, mais objetos de dados puros apenas nas **fronteiras** (transferência, serialização), onde são legítimos.

## Regras

1. **DEVE** esconder decisões de projeto sujeitas a mudança (representação, algoritmo, protocolo externo) atrás da interface, e proteger as invariantes do objeto: nenhuma sequência de chamadas públicas pode produzir estado inválido. Porque: encapsulamento serve para absorver mudanças e manter a consistência em um só lugar.
2. **DEVE** construir objetos já válidos (construtor ou fábrica que recebe tudo o que é obrigatório). **EVITAR** "construir vazio e depois preencher com setters". Porque: estado parcial é estado inválido observável. Ver [contratos e invariantes](./07-contratos-invariantes-e-modelagem-com-tipos.md).
3. **DEVE** retornar cópia, visão somente leitura ou objeto de valor ao expor coleções ou estruturas internas, nunca a referência mutável. Porque: referência mutável permite alterar o estado por fora, contornando as invariantes.
4. **DEVERIA** expor operações do domínio, não campos: "reservar assento" em vez de `getAssentos().get(i).setOcupado(true)`. Porque: o contrato público passa a descrever intenção e a representação pode mudar.
5. **EVITAR** um getter por campo e um setter por getter. Porque: é campo público com etapa extra; cada acessor é contrato que clientes passam a usar e que você precisa manter.
6. **EVITAR** setter que viola regra de negócio ou deixa campos relacionados inconsistentes; substitua por operação nomeada que altera tudo junto. Porque: invariantes entre campos só valem se a mudança for atômica.
7. **DEVERIA** perguntar, a cada getter, quem usa o dado e que decisão tomam com ele; se a decisão pode migrar para o objeto, mova-a e remova o getter. Porque: é a forma prática de eliminar o código procedural disfarçado.
8. **DEVERIA** colocar o comportamento junto aos dados de que ele depende (especialista na informação). **EVITAR** tratar isso como lei: coisas que mudam juntas devem ficar juntas, e camadas ou separações deliberadas (apresentação, persistência) podem justificar separar dados de comportamento. Porque: a coesão por razão de mudança prevalece sobre a coesão por "quem tem o dado".
9. **DEVE** atribuir cada responsabilidade usando, em ordem: (a) quem tem a informação; (b) quem já colabora de perto com o resultado; (c) quem mantém o menor acoplamento e a maior coesão; (d) se nada servir, criar uma fabricação pura. Porque: critérios explícitos evitam atribuição por conveniência.
10. **DEVERIA** descrever cada classe em uma frase sem "e" nem "ou", e cada método como pergunta ou ordem natural ao objeto ("conta, qual é o seu saldo?"). **EVITAR** classe cuja descrição exija conjunções. Porque: indica mais de uma responsabilidade.
11. **DEVE** usar baixo acoplamento e alta coesão como **critério de avaliação** ao escolher entre duas atribuições possíveis. Porque: as duas escolhas costumam ser corretas funcionalmente; o critério desempata.
12. **DEVERIA** separar comando e consulta: método que muda estado não retorna dado de domínio; método que retorna dado não muda estado. Porque: consultas sem efeito colateral são seguras para depurar, testar e verificar invariantes.
13. **DEVE** tratar o controlador (primeiro objeto após a interface do usuário) como coordenador fino que delega; **EVITAR** regra de negócio nele. Porque: controlador gordo é objeto-deus de borda. Ver [serviços de aplicação](./16-servicos-de-aplicacao-e-objetos-de-transferencia.md).
14. **DEVERIA** respeitar a Lei de Demeter como guia, não como dogma: cadeias de navegação são sinal de interface pública faltando. **EVITAR** corrigir cada cadeia com um repasse mecânico se isso apenas multiplica métodos de passagem; pese a probabilidade e o custo da mudança contra o custo de remover a violação. Porque: o excesso de repasses gera interfaces largas.
15. **DEVERIA** trocar condicionais que testam o tipo/estado do mesmo objeto, repetidas em vários métodos, por polimorfismo. Porque: cada variante nova vira uma classe nova em vez de edição em N condicionais.
16. **EVITAR** polimorfismo quando há uma única condicional estável e curta, poucas variantes que quase não mudam, ou variantes que diferem só em dados (use tabela/configuração). Porque: a hierarquia custa mais que o `se`. Regra: duplicação da mesma condicional é o gatilho; a primeira condicional não.
17. **DEVE** manter apenas **uma** condicional sobre o tipo, no ponto onde o objeto é escolhido ou criado (fábrica, composição da aplicação). Porque: o resto do código passa a depender só do papel.
18. **DEVE** depender de interface (papel) em vez de classe concreta nos pontos de colaboração que variam, e **DEVERIA** nomear o papel pelo que ele faz, não por quem o implementa. Porque: o cliente fica livre para trocar a implementação; ver [injeção de dependência](./09-injecao-de-dependencia.md).
19. **DEVERIA** definir interfaces **pequenas e por papel**, desenhadas a partir do que o cliente precisa pedir. **EVITAR** interfaces espelho que replicam toda a classe concreta. Porque: interface larga acopla o cliente a mais do que ele usa.
20. **DEVERIA** preferir composição à herança de implementação para reutilizar código. Porque: a composição não expõe a implementação ao reutilizador, troca-se em execução e não sofre da classe base frágil.
21. **DEVERIA** usar herança de implementação somente quando: (a) há uma relação "é-um" real que honra o contrato do tipo base em todos os casos (substituibilidade de comportamento); (b) a base foi **projetada e documentada para extensão**, incluindo quais métodos sobrescritíveis ela chama internamente; (c) o ganho de reutilização de muitos comportamentos padrão supera o custo de repasse. Fora disso, **DEVE** impedir a extensão (classe/método não extensível) ou usar composição. Porque: "projete e documente para herança, ou a proíba".
22. **EVITAR** hierarquias profundas e largas; manter rasas e estreitas, com abstração real no topo. Porque: cada nível adiciona dependências que o leitor precisa carregar ao entender uma subclasse.
23. **EVITAR** subclasse que desabilita, lança erro ou ignora operações herdadas da base. Porque: quebra a substituibilidade e obriga o cliente a testar o tipo. Ver [SOLID](./06-principios-solid/INDICE.md).
24. **EVITAR** que a subclasse dependa de qual método da base chama qual. Quando for inevitável, **DEVE** documentar na base o uso interno de métodos sobrescritíveis. Porque: é o mecanismo da fragilidade.
25. **DEVE** usar delegação explícita (objeto interno recebe a mensagem) quando só parte do comportamento de outro objeto é reaproveitada; **DEVERIA** usar classe de repasse + *decorator* para acrescentar comportamento a uma interface existente. Porque: o repasse depende apenas do contrato público.
26. **DEVERIA** usar o objeto de caso especial/nulo quando a ausência tem comportamento previsível que quem chama não precisa distinguir (valor padrão, "não faz nada", cliente anônimo). **EVITAR** quando a ausência é erro que deve ser tratado ou reportado. Porque: o objeto neutro esconderia a falha.
27. **EVITAR** usar o objeto nulo apenas para eliminar verificações: se os chamadores precisam se comportar diferente para o caso nulo, a lógica volta a se espalhar. Porque: só move a condicional de lugar.
28. **EVITAR** retornar nulo de método que retorna objeto de domínio; **DEVERIA** retornar objeto de caso especial, coleção vazia ou um tipo explícito de "ausente". Ver [erros e validação](../erros-e-validacao/). Porque: o nulo contamina todos os chamadores.
29. **DEVERIA** representar com classe de dados pura apenas valores de fronteira (objetos de transferência, mensagens, resultados de leitura) e manter fora delas a regra de negócio. Porque: sacos de dados são legítimos como formato de troca, anêmicos como modelo de domínio.
30. **DEVE** partir de cenários de uso ("o que acontece quando…") ao distribuir responsabilidades, criando objetos só quando o cenário atual exige, e **EVITAR** criar classes para necessidades futuras. Porque: o projeto limitado ao vivido evita objetos sem uso. Ver [abstração, duplicação e simplicidade](./04-abstracao-duplicacao-e-simplicidade.md).
31. **DEVERIA** concentrar nos objetos a **lógica**, e deixar os objetos de domínio livres de preocupações de infraestrutura. Porque: coesão e testabilidade; ver [lógica de negócio](./11-organizacao-da-logica-de-negocio.md).
32. **EVITAR** a seleção de comportamento por teste de classe (`é-instância-de`, `tem-método`) fora da fábrica. Porque: indica um papel (interface) faltando.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Duas ou mais condicionais repetidas testam o mesmo tipo/estado | Extrair papel (interface) + uma classe por variante; escolher a variante em um só ponto | Mantenha a condicional; extraia método com nome claro |
| As variantes mudam por operação nova com frequência, e quase nunca por variante nova | Estilo de dado + operações externas (visitante, função sobre variantes) | Variantes como classes, cada uma com suas operações |
| As variantes mudam por variante nova com frequência | Polimorfismo: classe por variante | Operações centralizadas sobre dados |
| Preciso reutilizar comportamento de outra classe | Composição + delegação | Herança só se "é-um" real, base projetada para extensão |
| Preciso acrescentar comportamento a uma interface existente | Decorator (classe de repasse) | Subclasse apenas se a base é documentada para isso |
| Preciso variar um passo de um algoritmo fixo | Interface do passo injetada (estratégia) | Esqueleto na classe abstrata se a variação for pequena e interna ao módulo |
| Muitos clientes dependem do tipo concreto e ele muda | Introduzir interface de papel e depender dela | Mantenha concreto se só há um cliente e uma implementação |
| Dado ausente tem comportamento padrão previsível | Objeto de caso especial/nulo | Tipo explícito "ausente" ou erro, se o chamador precisa agir |
| Ausência é erro (dado obrigatório) | Falhar cedo com erro explícito | — |
| Classe tem só campos e acessores | Procure quem usa os dados; mova a lógica para a classe | Mantenha como dado de fronteira, sem regra de negócio |
| Classe concentra muitas responsabilidades | Separar por razão de mudança; reatribuir por especialista na informação | Mantenha se a coesão é real e a classe é pequena |
| Responsabilidade não tem dono natural | Fabricação pura (serviço) com nome de papel | Reveja o modelo: talvez falte um objeto de domínio |
| Preciso decidir quem cria A | Quem contém, agrega, registra ou usa A de perto, ou tem os dados de inicialização | Fábrica dedicada, se a criação é complexa |
| Cliente encadeia três ou mais chamadas | Perguntar se falta uma operação no primeiro objeto | Aceite a cadeia se a estrutura é estável e pública |
| Subclasse precisa chamar `super` e conhecer ordem interna | Passar a composição | Documentar o contrato de extensão na base |

> Nota (posição minoritária 1): Fowler não adota "diga, não pergunte" como princípio guia. Prefere o objetivo mais amplo de manter dados e comportamento próximos e avisa que a regra levou a "erradicadores de getter" e a designs contorcidos, onde uma consulta simples seria melhor. A posição dominante (Hunt/Thomas, Freeman/Pryce, Metz) é diga, não pergunte; este tópico a adota como padrão, com o limite de que consultas são legítimas quando fazem o cliente mais simples ou quando o dado é o resultado do objeto (transformação de entrada, relatório).

> Nota (posição minoritária 2): a comunidade dos "valores/estilo funcional" defende dados imutáveis com funções externas em vez de objetos encapsulando estado mutável; é um paradigma diferente, em que a coesão está nas operações, não nas classes. Ver [paradigma funcional e imutabilidade](./08-paradigma-funcional-e-imutabilidade/INDICE.md).

> Nota (posição minoritária 3): a base de estudo de repositórios abertos (relatada no verbete de composição sobre herança) não encontrou abuso generalizado de herança, apenas oportunidade de substituir parte dos usos. Herança não é erro em si; o risco concentra-se na herança de implementação entre classes não projetadas para extensão.

> Nota (posição minoritária 4): a classe abstrata com esqueleto (*template method*) é recomendada por parte da literatura de design com objetos (hierarquias rasas com abstração real). A crítica da posição dominante: o método-esqueleto cria exatamente a dependência de ordem de chamadas interna que torna a base frágil; prefira passar a variação como colaborador.

## Checklist

**Ao planejar**

- [ ] Listei os cenários de uso e distribuí responsabilidades por cenário (cartão CRC ou equivalente), em vez de começar pelos campos.
- [ ] Cada objeto tem uma descrição de uma frase sem "e/ou".
- [ ] Para cada responsabilidade, justifiquei o dono (especialista, criador, controlador, fabricação pura).
- [ ] Identifiquei o eixo de variação mais provável (novas variantes × novas operações) e escolhi objetos ou dado + operações conforme.
- [ ] Identifiquei os pontos de variação previstos e protegi cada um com uma interface de papel nomeada pelo que faz.
- [ ] Decidi, para cada reuso de código, composição ou herança, e a herança tem justificativa ("é-um" real, base projetada para extensão).
- [ ] Defini onde os objetos são escolhidos (única condicional sobre o tipo).
- [ ] Defini o tratamento de ausência: caso especial, tipo "ausente" ou erro.
- [ ] Separei objetos de domínio (com comportamento) de objetos de fronteira (apenas dados).

**Ao revisar**

- [ ] Nenhuma classe expõe referência mutável a estado interno.
- [ ] Nenhum objeto pode ser colocado em estado inválido por chamadas públicas (setters, ordem de chamadas, construtor).
- [ ] Todo getter tem usuário legítimo; nenhum cliente decide pelo objeto com base em estado que ele expõe.
- [ ] Nenhuma sequência de várias chamadas ao mesmo objeto que poderia ser uma operação.
- [ ] Sem cadeias de navegação em estrutura instável; quando há, falta operação no primeiro objeto.
- [ ] Sem condicionais repetidas sobre tipo/estado do mesmo objeto; as que restam estão na criação.
- [ ] Sem teste de classe (`é-instância-de`) fora da fábrica.
- [ ] Toda subclasse é substituível pela base sem que o cliente precise saber qual é; nenhuma desativa operações herdadas.
- [ ] Hierarquias com no máximo dois ou três níveis; nenhuma subclasse depende de qual método da base chama qual.
- [ ] Classes base extensíveis documentam o uso interno de métodos sobrescritíveis; as demais impedem extensão.
- [ ] Repasses de composição não são mais numerosos que o comportamento reutilizado (senão, reveja a fronteira do objeto interno).
- [ ] Objeto nulo/caso especial não esconde erro; nenhum chamador testa "é o nulo?" para comportar-se diferente.
- [ ] Classes sem comportamento estão apenas nas fronteiras; serviços não são só a lógica de sacos de dados.
- [ ] Nenhum objeto concentra responsabilidades não relacionadas (objeto-deus), nem o controlador contém regra de negócio.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Classe só com campos, getters e setters; serviços fazem as contas com seus dados (modelo anêmico) | Mover a lógica para a classe; remover os acessores que ficarem sem uso; manter como dado só se for objeto de fronteira |
| Getter que devolve a coleção interna e o cliente a altera | Devolver cópia/visão somente leitura; expor operações "adicionar/remover" que validam |
| Cliente lê estado, decide e escreve o resultado de volta (`se x.estado == A então x.estado = B`) | Transformar em uma operação do objeto (`x.avancar()`); ele decide e se protege |
| Setter público para todo campo | Operações nomeadas do domínio; construir válido; estado imutável quando possível |
| Cadeia `a.b().c().d()` em vários pontos | Operação no primeiro objeto (`a.fazerD()`); aceitar só quando a estrutura é pública e estável |
| `switch`/`se-senão` sobre tipo/código repetido em vários métodos | Interface de papel + uma classe por variante; uma condicional na fábrica |
| `se (x é instância de T)` espalhado | Descobrir o papel que falta; mover o comportamento ao tipo |
| Código de tipo (inteiro/enum) que decide comportamento em vários lugares | Substituir por subclasses/estratégia/estado |
| Subclasse conta chamadas ou intercepta métodos da base e quebra quando a base muda | Passar para composição com classe de repasse |
| Subclasse que lança "não suportado" para operações herdadas | A relação não é "é-um": extrair interface menor ou usar composição |
| Hierarquia de quatro ou mais níveis; mudança na raiz afeta tudo | Achatar; substituir níveis intermediários por composição de comportamentos |
| Classe abstrata cuja única subclasse nunca foi trocada | Reduzir a classe concreta; reintroduzir abstração quando surgir a segunda variante |
| Interface com um método por método público da classe concreta | Redesenhar por papel, a partir do que o cliente pede |
| Herança só para reaproveitar código ("a classe X estende Y porque Y já tem `utilitário()`") | Compor Y como colaborador e delegar |
| Objeto-deus: dezenas de métodos de assuntos distintos | Separar por razão de mudança; reatribuir por especialista |
| Controlador com regra de negócio | Mover a regra ao objeto de domínio; controlador só coordena |
| Verificação de nulo repetida em vários chamadores | Objeto de caso especial na origem; ou tipo explícito "ausente" |
| Objeto nulo que silencia falha de dependência obrigatória | Falhar com erro explícito; usar objeto nulo só para ausência legítima |
| Método `inicializar()` obrigatório antes do uso | Construtor/fábrica que devolve objeto pronto |
| Classe criada "para o caso de precisarmos" sem cenário atual | Remover; criar quando um cenário exigir |
| Toda regra transformada em hierarquia polimórfica, inclusive condicional única e estável | Voltar à condicional simples; polimorfismo quando a repetição aparecer |

## Exemplo agnóstico

Pseudocódigo. Cenário: calcular o preço de um pedido com regras de desconto por tipo de cliente.

**Antes: saco de dados + serviço que decide por fora (anêmico, condicional repetida).**
```
classe Cliente
    tipo        // "REGULAR" | "VIP" | "DESCONHECIDO"
    pontos
    getTipo(), getPontos()      // sem comportamento

classe CalculadoraDePreco
    calcular(pedido)
        base = soma(pedido.getItens().mapear(i -> i.getPreco()))
        se pedido.getCliente() == nulo
            retornar base
        se pedido.getCliente().getTipo() == "VIP"
            retornar base * 0.90
        senão se pedido.getCliente().getTipo() == "REGULAR" e pedido.getCliente().getPontos() > 100
            retornar base * 0.95
        retornar base

classe ServicoDeFrete
    calcular(pedido)
        se pedido.getCliente() == nulo   ... retornar tabela.padrao
        se pedido.getCliente().getTipo() == "VIP"  ... retornar 0
        ...
```
Problemas: a mesma condicional sobre `tipo` em dois serviços (variante nova = editar os dois); chamadas encadeadas ao cliente; nulo tratado em cada chamador.

**Depois: papel, uma classe por variante, caso especial, diga-não-pergunte.**
```
interface PoliticaDeCliente           // papel: "o que o cliente significa para o preço"
    preco(valorBase) -> Dinheiro
    frete(valorBase) -> Dinheiro

classe ClienteVip implementa PoliticaDeCliente
    preco(v)  -> v * 0.90
    frete(v)  -> Dinheiro.zero

classe ClienteFiel implementa PoliticaDeCliente    // 'regular' com pontos acima do limite
    preco(v)  -> v * 0.95
    frete(v)  -> tabelaPadrao.para(v)

classe ClienteRegular implementa PoliticaDeCliente
    preco(v)  -> v
    frete(v)  -> tabelaPadrao.para(v)

classe ClienteDesconhecido implementa PoliticaDeCliente   // caso especial; mesma interface
    preco(v)  -> v
    frete(v)  -> tabelaPadrao.para(v)

classe Pedido
    privado itens: Lista<Item>              // não exposta
    privado politica: PoliticaDeCliente     // nunca nulo
    construtor(itens, politica)             // nasce válido
        exigir itens.naoVazia()
    total() -> Dinheiro
        base = somaDe(itens.mapear(i -> i.subtotal()))   // objeto Item sabe o próprio subtotal
        retornar politica.preco(base) + politica.frete(base)

// Único ponto onde o tipo é decidido (composição na borda)
funcao politicaPara(cliente) -> PoliticaDeCliente
    se cliente == nulo                       retornar ClienteDesconhecido
    se cliente.eVip()                        retornar ClienteVip
    se cliente.pontos > LIMITE_FIEL          retornar ClienteFiel
    retornar ClienteRegular
```
Efeitos: nova variante = nova classe + uma linha em `politicaPara`; nenhum chamador conhece `tipo`; `Pedido` conta o total sem perguntar nada a ninguém; a ausência de cliente é um objeto com comportamento definido. O custo: mais tipos que a versão original. Se houvesse apenas uma condicional, a versão original bastava.

**Composição em vez de herança (delegação).**
```
// Subclasse frágil: depende de a base implementar adicionarTodos() usando adicionar()
classe ConjuntoContador estende Conjunto
    contador = 0
    adicionar(x)        { contador += 1; super.adicionar(x) }
    adicionarTodos(xs)  { contador += xs.tamanho(); super.adicionarTodos(xs) }   // conta em dobro se a base chamar adicionar()

// Composição: depende só do contrato público
classe ConjuntoContador implementa Conjunto
    privado interno: Conjunto
    contador = 0
    adicionar(x)        { contador += 1; interno.adicionar(x) }
    adicionarTodos(xs)  { contador += xs.tamanho(); interno.adicionarTodos(xs) }
```

## Referências

**Livros**

- Steve Freeman, Nat Pryce, *Growing Object-Oriented Software, Guided by Tests*, trecho publicado pela editora sobre "diga, não pergunte" e papéis — https://www.informit.com/articles/article.aspx?p=1400614&seqNum=4 — embasa: objetos colaboram por papéis, cadeias de chamadas expõem estrutura interna, nomear as interações.
- Sandi Metz, *Practical Object-Oriented Design* (2ª ed.), caps. 2 a 8 — https://gist.github.com/serodriguez68/1de298b98ff9d2b98bbd996ab19cb3cc (resumo por capítulo de terceiros; o livro em si não foi aberto) — embasa: responsabilidade única como pergunta ao objeto, depender de comportamento e não de dados, mensagens antes de classes, Demeter como guia, tipos pato/papéis, hierarquias rasas e estreitas, composição como padrão, template method.
- Joshua Bloch, *Effective Java*, itens 18 e 19 (favorecer composição sobre herança; projetar e documentar para herança ou proibi-la) (não aberto: citado por conhecimento consolidado) — embasa: autouso de métodos sobrescritíveis, classe de repasse + decorator, limite em arcabouços de *callback*; confirmado por https://en.wikipedia.org/wiki/Fragile_base_class (citação "design and document for inheritance or else prohibit it").
- Craig Larman, *Applying UML and Patterns*, cap. sobre GRASP — via síntese em https://en.wikipedia.org/wiki/GRASP_(object-oriented_design) — embasa: os nove padrões de atribuição de responsabilidade.
- Rebecca Wirfs-Brock, Alan McKean, *Object Design: Roles, Responsibilities, and Collaborations*, via síntese em https://en.wikipedia.org/wiki/Responsibility-driven_design — embasa: responsabilidades (fazer/conhecer), papéis e estereótipos, estilos de controle, contraste com projeto dirigido por dados.
- Martin Fowler, *Patterns of Enterprise Application Architecture* (Special Case) — via https://martinfowler.com/eaaCatalog/specialCase.html — embasa: objeto de caso especial como generalização do objeto nulo.
- Martin Fowler, *Refactoring*, catálogo de refatorações, via https://refactoring.guru/replace-conditional-with-polymorphism e https://refactoring.guru/smells/data-class — embasa: substituir condicional por polimorfismo (gatilho, passos, benefício) e o smell *data class* (tratamento).

**Artigos/papers**

- Kent Beck, Ward Cunningham, *A Laboratory for Teaching Object-Oriented Thinking* (OOPSLA 1989) — https://c2.com/doc/oopsla89/paper.html — embasa: cartões CRC, responsabilidades como verbos, colaboradores, partir de cenários e não antecipar necessidades.
- William R. Cook, *On Understanding Data Abstraction, Revisited* (2009) — texto original indisponível no momento da pesquisa; abertos: página do seminário https://www.cs.cornell.edu/projects/tpls/papers/20140905.shtml e capítulo de curso de Éric Tanter baseado no artigo, https://users.dcc.uchile.cl/~etanter/ooplai/adt-oo.html — embasa: objetos × TAD, problema da expressão, extensibilidade × análise.
- Leonid Mikhajlov, Emil Sekerinski, *A Study of the Fragile Base Class Problem* (ECOOP 1998) — somente a ficha bibliográfica foi aberta: https://bibtex.github.io/ECOOP-1998-MikhajlovS.html; o resumo veio de busca e do verbete https://en.wikipedia.org/wiki/Fragile_base_class — embasa: definição do problema e existência de restrições de herança que o evitam.
- Barbara Liskov, *Data Abstraction and Hierarchy* (OOPSLA 1987) (não aberto: o PDF disponível era digitalização sem texto; citado por conhecimento consolidado, capítulo/seção: argumento de subtipo × herança de implementação) — embasa: herança de implementação quebra o encapsulamento; substituibilidade de comportamento; confirmado por Wikipedia (Fragile base class) e Metz (cap. 7, contrato de Liskov).

**Blogs**

- Martin Fowler, *TellDontAsk* — https://martinfowler.com/bliki/TellDontAsk.html — embasa: princípio, atribuição a Hunt e Thomas, ressalvas de Fowler.
- Martin Fowler, *GetterEradicator* — https://martinfowler.com/bliki/GetterEradicator.html — embasa: encapsulamento é esconder decisões, não dados; regra de Kent Beck sobre chamadas múltiplas; classe de dados como alerta; coisas que mudam juntas ficam juntas.
- Martin Fowler, *AnemicDomainModel* — https://martinfowler.com/bliki/AnemicDomainModel.html — embasa: modelo anêmico, serviço fino, custo sem benefício.
- Andy Hunt, David Thomas, *Tell, Don't Ask* (1998, Toolshed) — https://toolshed.com/articles/1998-07-01-TellDontAsk.html — embasa: enunciado do princípio, dados sem significado, Demeter, separação comando/consulta.
- thoughtbot, *Ruby Science: Tell, Don't Ask* — https://thoughtbot.com/ruby-science/tell-dont-ask.html — embasa: exemplo "antes/depois", interface pública como passivo, relação com os cheiros *feature envy* e *shotgun surgery*.

**Sites/guias de referência**

- Wikipedia, *Composition over inheritance* — https://en.wikipedia.org/wiki/Composition_over_inheritance — embasa: definição, benefícios, custo de repasse, quando herança é preferível, estudo empírico.
- Wikipedia, *Null object pattern* — https://en.wikipedia.org/wiki/Null_object_pattern — embasa: intenção, estrutura, risco de esconder erros, não usar só para tirar verificações.
- Wikipedia, *Law of Demeter* — https://en.wikipedia.org/wiki/Law_of_Demeter — embasa: enunciado formal, custo de métodos de repasse.
- Wikipedia, *Object-oriented programming* — https://en.wikipedia.org/wiki/Object-oriented_programming — embasa: mensagens, polimorfismo, delegação, críticas.
- Refactoring Guru, *Replace Conditional with Polymorphism* — https://refactoring.guru/replace-conditional-with-polymorphism — embasa: passos da refatoração e benefícios.
