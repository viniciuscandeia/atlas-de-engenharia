---
assunto: design-de-codigo
topico: code-smells
resumo: Catálogo de sinais de design ruim (smells) por família, com sintoma, causa, refatoração indicada e exceções, mais critérios de priorização e a evidência empírica sobre smells e defeitos.
quando_ler: ao revisar ou evoluir código existente, ao decidir o que refatorar primeiro numa base grande, ou ao avaliar se um achado de análise estática é problema real
relacionados: [design-de-codigo/01-fundamentos-de-design-de-codigo, design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/03-legibilidade-nomes-e-funcoes, design-de-codigo/04-abstracao-duplicacao-e-simplicidade, design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/06-principios-solid, design-de-codigo/08-paradigma-funcional-e-imutabilidade, design-de-codigo/10-padroes-de-projeto-gof, design-de-codigo/20-modularizacao-em-pacotes, design-de-codigo/23-refatoracao, design-de-codigo/24-codigo-legado-e-costuras, design-de-codigo/25-metricas-e-analise-estatica-de-codigo, design-de-codigo/26-calibragem-do-design-ao-contexto]
---
# Code smells

## Conceitos

**Smell** (cheiro de código) é uma estrutura observável no código que sugere, com frequência, um problema de design mais profundo. É um **indício, não um defeito**: não prova bug, não é violação de regra e pode ser a escolha correta no contexto. O termo foi cunhado por Kent Beck e popularizado no catálogo de Fowler e Beck. A utilidade do conceito está em dar nome e critério a algo que antes era "estética vaga": um bom smell é fácil de farejar rápido e aponta para uma refatoração conhecida.

Três propriedades definem o uso correto:

- **Indício.** Detectar o smell abre uma investigação; a decisão de agir depende de custo, frequência de mudança e contexto.
- **Heurística humana.** O catálogo original recusa critérios numéricos precisos: não há métrica que supere a intuição informada de quem lê o código. Limiares numéricos (tamanho, número de campos) ajudam a *triar*, não a decidir ([25](./25-metricas-e-analise-estatica-de-codigo.md)).
- **Remédio nomeado.** Cada smell se associa a refatorações-padrão. A mecânica dessas refatorações está em [23](./23-refatoracao/INDICE.md); aqui só se indica *qual* aplicar.

### Famílias

A taxonomia dominante (Mäntylä e Lassenius, adotada por vários guias) agrupa o catálogo de Fowler em cinco famílias:

| Família | Ideia central | Smells |
|---|---|---|
| Inchaços (*bloaters*) | Algo cresceu a ponto de não ser manipulável; cresce aos poucos, ninguém projeta uma função longa | Função longa, Classe grande, Obsessão por primitivos, Lista longa de parâmetros, Grupos de dados |
| Abusadores de orientação a objetos | A solução não explora (ou usa mal) polimorfismo e herança | Switches repetidos, Campo temporário, Herança recusada, Classes alternativas com interfaces diferentes |
| Inibidores de mudança | Uma mudança conceitual não corresponde a um lugar único no código | Mudança divergente, Cirurgia com espingarda, Hierarquias paralelas de herança |
| Dispensáveis | Algo desnecessário cuja remoção deixa o código mais limpo | Comentários como desodorante, Código duplicado, Classe de dados, Código morto, Elemento preguiçoso, Generalidade especulativa |
| Acopladores | Acoplamento excessivo entre unidades, ou delegação excessiva que o disfarça | Inveja de recursos, Intimidade inadequada (*insider trading*), Cadeias de mensagens, Intermediário (*middle man*) |

A 2ª edição do catálogo acrescentou **Dados globais**, **Dados mutáveis**, **Laços (loops)** e **Nome misterioso**, e renomeou *Switch Statements* como **Switches repetidos** (o problema é a repetição da mesma ramificação, não o `switch` em si).

### Smells por violação: coesão versus acoplamento

A classificação por família mistura causas. Para decidir a refatoração, separe pelo princípio violado ([02](./02-coesao-e-acoplamento.md)). Regra de ouro do catálogo: **coloque junto o que muda junto**.

| Violação | Smells | Pergunta diagnóstica |
|---|---|---|
| **Baixa coesão** (a unidade faz coisas demais ou desconexas) | Classe grande / classe deus, Função longa, Mudança divergente, Campo temporário, Grupos de dados, Obsessão por primitivos, Classes alternativas com interfaces diferentes, Modularização insuficiente | A unidade muda por razões diferentes? Parte dos campos/funções é usada só por uma parte dos clientes? |
| **Acoplamento excessivo** (a unidade sabe demais sobre outra) | Inveja de recursos, Intimidade inadequada, Cadeias de mensagens, Dados globais, Herança recusada (acoplamento por herança), Modularização cíclica, Switches repetidos (conhecimento do tipo espalhado) | Uma mudança interna na unidade vizinha obriga a alterar esta? |
| **Dispersão de responsabilidade** (um conceito espalhado em muitas unidades; coesão baixa no nível do conceito e acoplamento lógico no nível das unidades) | Cirurgia com espingarda, Hierarquias paralelas, Código duplicado, Switches repetidos | Uma mudança conceitual exige editar muitos arquivos? |
| **Indireção sem valor** (excesso de camadas, o oposto do acoplamento) | Intermediário, Elemento preguiçoso, Generalidade especulativa, Classe de dados sem uso | Remover a unidade mudaria o comportamento? Se não, ela é ruído. |

Mudança divergente e cirurgia com espingarda são **opostas**: uma unidade com muitos motivos de mudança versus um motivo de mudança espalhado em muitas unidades. Corrigir uma em excesso produz a outra; o catálogo prevê esse ciclo (consolidar cria uma dose pequena de mudança divergente, que se resolve depois).

### Smells de design (níveis de classe e módulo)

Além do catálogo de implementação, há um catálogo de **smells de design estrutural**, organizado pelos quatro princípios de abstração, encapsulamento, modularização e hierarquia. Útil para nomear problemas de módulo que o catálogo clássico descreve mal.

| Princípio | Smell | Sintoma |
|---|---|---|
| Abstração | Abstração incompleta | Interface sem métodos que o conceito exige (há gravar sem ler; abrir sem fechar) |
| Abstração | Abstração duplicada | Duas abstrações com mesmo nome, mesma implementação, ou ambos |
| Abstração | Abstração desnecessária | Abstração que o design não precisa (generalidade especulativa em nível de tipo) |
| Encapsulamento | Encapsulamento vazado | A interface pública expõe detalhes de implementação |
| Encapsulamento | Encapsulamento ausente | Variações de implementação não encapsuladas num tipo ou hierarquia |
| Modularização | Modularização insuficiente | Abstração com membros demais ou métodos complexos demais; precisa ser decomposta |
| Modularização | Modularização com dependência cíclica | Duas ou mais abstrações dependem uma da outra, direta ou indiretamente |
| Hierarquia | Hierarquia não fatorada | Duplicação entre irmãs ou entre supertipo e subtipos |
| Hierarquia | Hierarquia quebrada | Base e derivadas sem relação "é-um" real; quebra substituibilidade; usa herança onde cabia composição |
| Hierarquia | Hierarquia desnecessária | Subtipos inúteis, supertipo com um único subtipo, intermediários dispensáveis |

Nesse catálogo o nome do smell já sugere a causa (princípio violado) e a refatoração (completar, fatorar, decompor, quebrar o ciclo, trocar herança por composição). Antipadrões de arquitetura em escala de sistema (grande bola de lama, monolito distribuído) pertencem a [arquitetura-e-estilos](../arquitetura-e-estilos/).

### Catálogo operacional

Cada linha traz o sintoma observável, a causa provável, a refatoração indicada (nome do catálogo; mecânica em [23](./23-refatoracao/INDICE.md)) e quando o smell é aceitável. "Função" vale também para método.

#### Inchaços

| Smell | Sintoma | Causa provável | Refatoração | Aceitável quando |
|---|---|---|---|---|
| Função longa | Corpo longo; blocos precedidos de comentário explicando o que fazem; laços e condicionais que pedem nome | Código só é acrescentado, nunca retirado; relutância em criar função para poucas linhas | *Extract Function* (resolve a grande maioria); *Replace Temp with Query*; *Introduce Parameter Object*; *Preserve Whole Object*; *Replace Function with Command* quando temporários atrapalham; *Decompose Conditional*; *Split Loop* | A função é linear, de um único nível de abstração e bem nomeada; o que importa é a **distância semântica** entre o que faz e como faz, não o número de linhas |
| Classe grande | Muitos campos; subconjuntos de campos com prefixo ou sufixo comum; cada cliente usa só uma parte | Classe acumula responsabilidades | *Extract Class*; *Extract Superclass* ou *Replace Type Code with Subclasses*; estudar os clientes para descobrir os subconjuntos | Raramente. Tamanho isolado explica a dificuldade de manutenção mais do que o smell (ver evidência) |
| Lista longa de parâmetros | Chamada ilegível; parâmetros que sempre viajam juntos; flag que escolhe comportamento | "Passe tudo que a função precisa" | *Replace Parameter with Query*; *Preserve Whole Object*; *Introduce Parameter Object*; *Remove Flag Argument*; *Combine Functions into Class* | Evitar dependência do chamado em um objeto maior justifica desempacotar dados; observe a dor, e se a lista cresce ou muda sempre, repense a dependência |
| Obsessão por primitivos | Dinheiro, faixa, telefone, coordenada como número/texto; constantes numéricas com significado; checagens repetidas de faixa | Criar um campo primitivo é mais rápido que criar um tipo | *Replace Primitive with Object*; *Replace Type Code with Subclasses* e depois *Replace Conditional with Polymorphism*; *Extract Class* e *Introduce Parameter Object* para grupos | Valor realmente sem regra nem comportamento próprio. Ver [07](./07-contratos-invariantes-e-modelagem-com-tipos.md), [12](./12-entidades-e-objetos-de-valor.md) |
| Grupos de dados | Os mesmos 3 ou 4 dados aparecem juntos em campos de várias classes e em muitas assinaturas | Conceito do domínio sem tipo próprio | *Extract Class* (campos); *Introduce Parameter Object* ou *Preserve Whole Object* (parâmetros) | Raro. Teste: apague um dos valores; se os demais perdem sentido, há um objeto esperando para nascer |

#### Abusadores de orientação a objetos

| Smell | Sintoma | Causa provável | Refatoração | Aceitável quando |
|---|---|---|---|---|
| Switches repetidos | A mesma ramificação (`switch` ou cadeia de `if`) sobre o mesmo critério em vários pontos; novo caso exige achar todas as cópias | Conhecimento sobre variantes espalhado em vez de centralizado | *Replace Conditional with Polymorphism* (antes, *Replace Type Code with Subclasses* ou *State/Strategy*); *Introduce Null Object* se uma opção é nula | Ramificação única, com ações simples; `switch` dentro de fábrica que escolhe a classe a criar. O smell é a **repetição**, não a ramificação |
| Campo temporário | Campo preenchido só em certas circunstâncias; leitor se pergunta por que existe | Estado de um algoritmo guardado no objeto | *Extract Class* e mover a lógica; *Introduce Special Case* / *Null Object* para o caso de ausência | Quase nunca |
| Herança recusada | Subclasse usa só parte do herdado; sobrescreve para lançar erro | Herança escolhida para reaproveitar código | Criar classe irmã e *Push Down Method/Field*; *Replace Subclass with Delegate* ou *Replace Superclass with Delegate* | **Quase sempre aceitável** quando recusa só implementação (reutilizar comportamento por subclasse é prática razoável). Recusar a **interface** é o sinal forte. A maioria dos casos é fraca demais para valer correção |
| Classes alternativas com interfaces diferentes | Duas classes fazem a mesma coisa com assinaturas diferentes | Duplicação de conceito sem interface comum | *Change Function Declaration* (renomear); *Move Function* até alinhar; *Extract Superclass* | Quando as interfaces divergem por contrato externo que não se controla |

#### Inibidores de mudança

| Smell | Sintoma | Causa provável | Refatoração | Aceitável quando |
|---|---|---|---|---|
| Mudança divergente | "Toda vez que entra um banco novo mudo estes 3 métodos; toda vez que entra um instrumento novo mudo estes 4" | Duas responsabilidades na mesma unidade; fronteiras de contexto pouco claras no início | *Split Phase* (concerns em sequência); *Move Function*; *Extract Function* para separar funções mistas; *Extract Class* | Antes de a segunda variação aparecer. A divisão só se revela depois de algumas mudanças |
| Cirurgia com espingarda | Uma mudança conceitual exige muitas pequenas edições em muitas unidades; fácil esquecer uma | Uma responsabilidade partida em muitas unidades; às vezes excesso de zelo contra mudança divergente | *Move Function*, *Move Field*; *Combine Functions into Class* ou *into Transform*; *Split Phase*; *Inline Function*/*Inline Class* para reunir e depois re-extrair | Quando a dispersão é imposta por fronteira deliberada (ex.: contrato entre módulos independentes) |
| Hierarquias paralelas de herança | Cada subclasse nova numa hierarquia exige uma subclasse na outra; prefixos de nome iguais | Caso especial de "mesma taxa de mudança em dois objetos" | Uma hierarquia referencia a outra; *Move Method/Field* até a hierarquia referenciante desaparecer | Raro |

#### Dispensáveis

| Smell | Sintoma | Causa provável | Refatoração | Aceitável quando |
|---|---|---|---|---|
| Código duplicado | Mesma estrutura em mais de um lugar; é preciso comparar cada cópia e alterar todas | Copiar e colar; ausência de abstração | *Extract Function*; *Slide Statements* e depois extrair (similar mas não idêntico); *Pull Up Method*; *Form Template Method*; *Substitute Algorithm* | Duplicação **acidental** de conceitos que evoluem separado; ver [04](./04-abstracao-duplicacao-e-simplicidade.md) |
| Classe de dados | Só campos, acessores; outras classes manipulam seus dados em detalhe | Comportamento no lugar errado | *Encapsulate Record*; *Remove Setting Method*; *Move Function* e *Extract Function* para trazer a lógica dos clientes | Registro de resultado devolvido por uma chamada (fronteira de fase, objeto de transferência); é efetivamente imutável e dispensa encapsulamento. Ver [16](./16-servicos-de-aplicacao-e-objetos-de-transferencia.md) |
| Código morto | Função, classe, parâmetro ou campo sem uso; só testes o usam | Mudança de requisito sem limpeza | Apagar (e apagar os testes que só o exercitam); *Change Function Declaration* para parâmetro | Biblioteca ou framework cujos consumidores externos usam o que o código interno não usa |
| Elemento preguiçoso | Função cujo nome diz o mesmo que o corpo; classe que é pouco mais que uma função | Previsão de crescimento que não veio; ou refatoração que reduziu a responsabilidade | *Inline Function*; *Inline Class*; *Collapse Hierarchy* | Elemento que documenta um conceito do domínio de forma útil |
| Generalidade especulativa | Ganchos, casos especiais, parâmetros e classes abstratas "para o dia em que precisarmos" | Antecipação de variações que nunca chegam | *Collapse Hierarchy*; *Inline Function*/*Inline Class*; remover parâmetro; *Remove Dead Code* | Ponto de extensão público de biblioteca ou framework com usuários reais; se o mecanismo é usado, o esforço se paga |
| Comentário como desodorante | Comentário que explica código confuso | Código ruim compensado por texto | *Extract Function*, *Change Function Declaration*, *Introduce Assertion*; reescrever até o comentário ficar supérfluo | Comentário que registra **por quê** (decisão, restrição) é bom; só o "o quê" denuncia smell. Ver [03](./03-legibilidade-nomes-e-funcoes.md) |
| Laços | Laço manual de filtro e transformação | Falta de funções de primeira classe na época | *Replace Loop with Pipeline* | Laço com efeito colateral intrínseco ou onde o pipeline piora a clareza |
| Nome misterioso | Não se consegue dizer o que a coisa faz pelo nome | Nome escolhido às pressas | *Change Function Declaration*, *Rename Variable*, *Rename Field* | Nunca é aceitável como estado final. Nome impossível de achar costuma indicar problema de design mais profundo |

#### Acopladores e dados

| Smell | Sintoma | Causa provável | Refatoração | Aceitável quando |
|---|---|---|---|---|
| Inveja de recursos | A função usa mais dados de outro módulo que do próprio (várias chamadas de leitura para calcular um valor) | Dados movidos sem as operações; comportamento longe dos dados | *Move Function*; *Extract Function* na parte invejosa e depois *Move Function*; se usa vários módulos, vai para o que tem mais dados | **Strategy** e **Visitor** separam comportamento dos dados de propósito, para combater mudança divergente, ao custo de indireção ([10](./10-padroes-de-projeto-gof/INDICE.md)) |
| Intimidade inadequada | Uma unidade acessa campos/internos de outra; troca excessiva de dados; herança que gera conluio | Unidades com interesses sobrepostos | *Move Function/Field*; módulo terceiro para o interesse comum; *Hide Delegate*; *Replace Subclass/Superclass with Delegate*; associação bidirecional para unidirecional | Alguma troca é inevitável; o objetivo é minimizá-la e deixá-la visível |
| Cadeias de mensagens | Série de leituras `a.b().c().d()` ou de variáveis temporárias para navegar a estrutura | Cliente acoplado à estrutura de navegação | *Hide Delegate* em um ou mais pontos; *Extract Function* no uso do objeto final e *Move Function* para baixo na cadeia | Cadeia estável e de interface fluente; esconder tudo transforma cada intermediário em intermediário vazio. Examine antes para que serve o objeto final |
| Intermediário | Metade dos métodos da classe só delega | Encapsulamento e delegação levados longe demais | *Remove Middle Man*; *Inline Function*; *Replace Superclass/Subclass with Delegate* se há comportamento a absorver | Delegação que esconde detalhe interno e dominaria a interface só por pouco |
| Dados globais | Dado alcançável e alterável de qualquer ponto; ação à distância sem rastro | Conveniência | *Encapsulate Variable* primeiro (enxergar quem altera), depois restringir o escopo a uma classe ou módulo | Constante imutável após a inicialização, se a linguagem garante a imutabilidade; pequena dose encapsulada |
| Dados mutáveis | Variável alterada em lugares distantes; bug que só surge em condição rara | Escopo largo; valor que podia ser derivado | *Encapsulate Variable*; *Split Variable*; *Separate Query from Modifier*; *Remove Setting Method*; *Replace Derived Variable with Query*; *Change Reference to Value* | Escopo de poucas linhas. O risco cresce com o escopo. Ver [08](./08-paradigma-funcional-e-imutabilidade/INDICE.md) |

### Smells específicos de paradigma funcional (visão geral)

Dos 22 smells do catálogo clássico, 20 se aplicam a código funcional; **Herança recusada** e **Hierarquias paralelas** não, pois não há herança. Há ainda smells próprios, catalogados em um ecossistema funcional por estudo de método misto e validados por questionário com 181 desenvolvedores (35 smells: 23 específicos e 12 clássicos). Os de maior generalidade:

| Sintoma (genérico) | Por que cheira |
|---|---|
| Função de várias cláusulas/padrões que agrupa lógica de negócio sem relação | Baixa coesão disfarçada de despacho por padrão |
| Exceção usada como controle de fluxo normal para o cliente | Obriga o chamador a tratar exceção onde cabia resultado explícito; ver [erros-e-validacao](../erros-e-validacao/) |
| Entrada não validada na borda; erro aparece fundo em outro código | Falha longe da causa |
| Acesso dinâmico a campo inexistente que devolve "ausente" | Esconde se o campo existe |
| Código que devolve valor plausível em vez de falhar com entrada inesperada | Suposições silenciosas; erro vira dado errado |
| Opção que muda o tipo de retorno | Comportamento imprevisível a partir da assinatura |
| Tratamento de erro único e ramificado para muitas variantes | Complexidade e baixa legibilidade |
| Metaprogramação onde função e estrutura bastariam; expansão enorme de código gerado | Custo de compilação e opacidade |
| Unidade de concorrência usada para organizar código | Gargalo sem necessidade de runtime |
| Configuração global para biblioteca; leitura de configuração em tempo de compilação | Impede reuso e ajuste por chamada |
| Mecanismo de injeção de código que oculta dependências do módulo | Dependências invisíveis |

Fowler também lista, para qualquer paradigma, **Laços** (preferir pipeline), **Dados mutáveis** e **Dados globais**. Detectores existentes cobrem pouco dos smells próprios de um ecossistema funcional; esperar ferramenta pronta é arriscado.

### Smells de código de teste (visão geral)

O código de teste tem o seu catálogo (código, comportamento e projeto), e o custo de deixá-lo apodrecer cai sobre toda mudança futura. Detalhe em [testes-e-qualidade](../testes-e-qualidade/).

| Categoria | Smell | Sintoma |
|---|---|---|
| Código | Teste obscuro | Longo, cheio de lógica, difícil de entender e depurar |
| Código | Lógica condicional no teste | Condicionais e laços no teste; torna-o obscuro, frágil ou com bug |
| Código | Duplicação de código de teste | Preparação copiada; custo de manutenção e fragilidade |
| Código | Dados fixos sem explicação | Números e textos mágicos escondem o comportamento testado |
| Código | Código difícil de testar | Alto acoplamento ou assincronia empurram para teste manual |
| Código | Lógica de teste em produção | Ganchos só para teste vazam para produção |
| Comportamento | Roleta de asserções | Muitas asserções; falha não diz qual |
| Comportamento | Teste errático | Passa e falha sem mudança de código |
| Comportamento | Teste frágil | Quebra por mudanças que não alteram o comportamento testado; subtipos: sensibilidade a interface, comportamento, contexto (data, estado de outros componentes) e dados |
| Comportamento | Teste lento / depuração frequente / intervenção manual | Reduz produtividade; impede execução repetível |
| Projeto | Testes com bug, ausência de testes, alto custo de manutenção de testes, bugs em produção | Sintomas agregados de saúde do conjunto de testes |

## Regras

1. **DEVE** tratar smell como indício e confirmar o problema antes de agir (quem muda este código, com que frequência, que dor causa). Porque: o próprio catálogo diz que um smell pode não indicar problema real e que o código "longo" pode estar perfeito.
2. **DEVE** classificar o smell pelo princípio violado (coesão, acoplamento, dispersão, indireção inútil) antes de escolher a refatoração. Porque: a mesma família mistura causas opostas e a refatoração errada (ex.: consolidar demais) cria o smell vizinho.
3. **DEVERIA** priorizar por **frequência de mudança x complexidade** (hotspot), não por contagem de smells. Porque: a mudança frequente é a taxa de juros do débito; o mesmo smell em código que nunca muda custa quase nada, e a mudança se concentra em poucas áreas com cauda longa de código estável.
4. **DEVERIA** barrar a introdução de smells na **criação e na mudança** (revisão, verificação antes do commit), em vez de só varrer a base de tempos em tempos. Porque: a maioria dos smells nasce com o arquivo; checar na entrada evita a maior parte.
5. **DEVE** exigir testes de caracterização antes de refatorar um smell em código sem cobertura ([24](./24-codigo-legado-e-costuras.md), [23](./23-refatoracao/INDICE.md)). Porque: refatoração arbitrária pode introduzir defeitos e novos smells.
6. **DEVERIA** refatorar o smell no momento em que se toca a área por uma mudança de negócio (escoteiro), e não em campanhas isoladas de limpeza. Porque: concentra o esforço onde há mudança, que é onde há retorno.
7. **DEVERIA** nomear o que se está farejando no registro da mudança (revisão, commit), citando o smell e a refatoração aplicada. Porque: vocabulário comum acelera a revisão e ensina por repetição.
8. **DEVE** dar a Switches repetidos, Herança recusada, Generalidade especulativa e Mutabilidade o tratamento condicionado por contexto da tabela de exceções, e não aplicar a refatoração mecanicamente. Porque: cada um tem uso legítimo (fábrica, reuso de implementação, API pública, escopo mínimo).
9. **EVITAR** tratar contagem de smells ou "nota de qualidade" de uma ferramenta como meta. Porque: a relação entre smell e defeito é estatisticamente real, mas de efeito pequeno e variável por sistema; perseguir o número desperdiça esforço.
10. **EVITAR** refatorar smell em escala ("refatoração arbitrária") esperando reduzir defeitos. Porque: o efeito sobre falhas é pequeno e, em alguns casos, a refatoração aumenta a propensão a defeitos.
11. **EVITAR** generalidade especulativa ao corrigir um smell (criar camada, interface ou ponto de extensão "por via das dúvidas"). Porque: troca um smell por outro (Dispensável) e repete o erro de antecipar variações que não chegam.
12. **DEVE** tratar smells de código de teste com o mesmo rigor do código de produção quando eles degradam diagnóstico (teste errático, roleta de asserções, fragilidade). Porque: testes frágeis desencorajam refatorar e tornam toda mudança cara.
13. **DEVERIA** usar o julgamento humano combinado com métricas ao avaliar evolutividade. Porque: avaliadores humanos discordam entre si e métricas sozinhas não reproduzem o julgamento; a combinação é mais confiável.
14. **DEVE** registrar como dívida técnica o smell conhecido e não corrigido, em vez de ignorá-lo em silêncio. Porque: a negociação e o registro seguem o processo de [decisoes-e-documentacao](../decisoes-e-documentacao/); este tópico apenas fornece o vocabulário do diagnóstico.

## Decisões

### Qual refatoração para qual smell (resumo)

| Se o sintoma é | Faça | Senão |
|---|---|---|
| Bloco com comentário explicativo, laço ou condicional dentro de função longa | *Extract Function* nomeada pela intenção | Se parâmetros e temporários impedem, *Replace Temp with Query*, *Introduce Parameter Object* ou *Replace Function with Command* |
| Mesmo grupo de dados em vários lugares | *Extract Class* / *Introduce Parameter Object* | Se só parte dos campos é usada, ainda vale (ganho líquido) |
| Função usa mais dados alheios que os próprios | *Move Function* | Se vários módulos, ao que tem mais dados; se é variação deliberada, Strategy/Visitor |
| Mesma ramificação em vários pontos | *Replace Conditional with Polymorphism* | Se um único ponto ou fábrica, deixar |
| Unidade muda por razões distintas | Separar responsabilidades (*Extract Class*, *Split Phase*) | Se a variação ainda não ocorreu, esperar a segunda |
| Uma mudança toca muitas unidades | Reunir (*Move Function/Field*, *Inline*) e depois re-extrair | Se a fronteira é contratual, manter e documentar |
| Subclasse recusa herdado | Criar irmã e empurrar para baixo; ou trocar herança por delegação | Se só recusa implementação, deixar |
| Cadeia de navegação | *Hide Delegate* num ponto; mover a lógica do uso | Se virar vários intermediários, mover a lógica, não só esconder |
| Classe quase só delega | *Remove Middle Man* | Se esconde detalhe interno e a delegação é parcial, manter |
| Dado compartilhado e mutável | *Encapsulate Variable*, depois reduzir escopo | Constante imutável: manter |

### Quando um smell é aceitável

| Se | Faça | Senão |
|---|---|---|
| Switch com ações simples, ou escolha de classe em fábrica | Manter | Se a mesma ramificação se repete, polimorfismo |
| Herança que reaproveita implementação, sem recusar interface | Manter | Se recusa interface ou lança erro, delegação |
| Ponto de extensão em API pública com consumidores reais | Manter e documentar | Se não há usuário, remover (generalidade especulativa) |
| Registro de resultado entre fases ou objeto de transferência | Manter como dados puros, imutáveis | Se acumula lógica de clientes, mover comportamento para ele |
| Função longa mas linear e de um nível de abstração | Manter | Se mistura níveis ou exige comentários por bloco, extrair |
| Parâmetros em vez de objeto, para não criar dependência | Manter | Se a lista cresce ou muda sempre, rever dependências |
| Strategy/Visitor separando comportamento de dados | Manter (custo de indireção consciente) | Se a variação nunca ocorre, mover comportamento para os dados |
| Código sem mudança há muito tempo | Não priorizar | Se vai ser tocado, aplicar a regra do escoteiro |

### Como priorizar numa base grande

| Passo | Ação |
|---|---|
| 1. Medir mudança | Contar mudanças por arquivo ou função no histórico de versão (churn); considerar também quem altera (diluição de autoria) |
| 2. Medir complexidade | Aproximar por tamanho ou profundidade de indentação; métricas de complexidade sofisticadas agregam pouco ([25](./25-metricas-e-analise-estatica-de-codigo.md)) |
| 3. Cruzar | Hotspot = alta mudança **e** alta complexidade. Priorize o topo |
| 4. Diagnosticar | Dentro do hotspot, identifique quais smells explicam a dificuldade (classe grande, mudança divergente, inveja de recursos) |
| 5. Refatorar com rede | Testes de caracterização, passos pequenos, medir a tendência de complexidade depois; se a complexidade volta a subir, a correção não se sustentou |
| 6. Revalidar | Repetir periodicamente; hotspot é probabilístico, não preciso. Complexidade aparente pode ser só falta de familiaridade |

> Nota (posição minoritária): o catálogo clássico e a prática comum assumem que smells **degradam** manutenção e que remover smells reduz custo. A evidência controlada com desenvolvedores profissionais não confirma isso de forma geral: depois de controlar o tamanho do arquivo e o número de mudanças, nenhum dos 12 smells estudados aumentou significativamente o esforço de manutenção, e uma recomendação dos autores é reduzir tamanho de código e o número de mudanças em vez de caçar smells. Estudos de mineração de repositórios, em contrapartida, acham mais mudança e mais defeito em classes com smell, mas parte dessa associação é co-ocorrência (classes grandes e centrais). Posição adotada aqui: use smells para **explicar e localizar** a dificuldade em código que muda muito, e não como lista de pendências global.

## Checklist

**Ao planejar**

- [ ] Já identifiquei os hotspots (mudança frequente x complexidade) antes de escolher alvos de refatoração.
- [ ] Para cada alvo, escrevi qual smell explica a dificuldade e qual refatoração o trata (vocabulário do catálogo).
- [ ] Classifiquei o smell por coesão, acoplamento, dispersão ou indireção inútil.
- [ ] Verifiquei se o smell é aceitável no contexto (fábrica, API pública, herança de implementação, registro de resultado).
- [ ] Há testes de caracterização cobrindo a área; se não, planejei criá-los primeiro ([24](./24-codigo-legado-e-costuras.md)).
- [ ] Defini o fim do trabalho como "mudança de negócio mais fácil", não como "contagem de smells menor".
- [ ] Incluí na verificação de entrada (revisão, passo antes do commit) o checklist de smells, para barrar na criação.

**Ao revisar**

- [ ] A mudança introduziu função longa, classe grande, lista longa de parâmetros ou ramificação repetida?
- [ ] O novo código acessa dados alheios demais (inveja), navega cadeias ou conhece internos de outra unidade?
- [ ] Uma mudança conceitual exigiu tocar muitos arquivos (cirurgia com espingarda)? A mesma unidade mudou por razões diferentes (divergência)?
- [ ] Há abstração, parâmetro ou classe sem uso (generalidade especulativa, código morto)?
- [ ] Há comentário que só explica o "o quê"? A extração e o nome resolvem?
- [ ] Dados globais ou mutáveis ganharam escopo?
- [ ] A refatoração aplicada criou o smell vizinho (classe esvaziada, intermediário, hierarquia com um único filho)?
- [ ] Os testes novos têm lógica condicional, dados mágicos, asserções sem mensagem, dependência de data ou ordem?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Meta de "zero smells" ou pontuação como indicador de qualidade | Trocar por indicador de custo de mudança (tempo para entregar mudança típica, mudanças por hotspot) |
| Refatoração em massa de smells na base inteira | Priorizar hotspots; refatorar junto da mudança de negócio |
| Aplicar a refatoração do catálogo sem olhar a exceção (polimorfismo para `switch` único, remoção de herança que só reaproveita código) | Consultar a tabela de aceitáveis; decidir pelo contexto |
| Corrigir mudança divergente com tantas classes pequenas que surge cirurgia com espingarda | Dividir só até que cada unidade tenha um motivo de mudança observado |
| Esconder cada passo da cadeia com delegação até virar classe só de repasse | Mover a lógica para perto do dado, em vez de só ocultar |
| Extrair tudo em tipos, interfaces e camadas "para o futuro" | Esperar a segunda variação; remover o que não é usado |
| Confiar apenas no detector automático (falsos positivos; avaliadores discordam) | Combinar métrica e julgamento humano; validar os achados em amostra |
| Remover smell sem teste e sem rede | Testes de caracterização primeiro; mecânica em [23](./23-refatoracao/INDICE.md) |
| Culpar iniciantes pela origem dos smells | Olhar carga de trabalho, prazo e posse do arquivo: quem mais os introduz são os donos do arquivo sob pressão de entrega |
| Ignorar o código de teste no catálogo | Aplicar o catálogo de smells de teste na revisão |
| Usar o catálogo como lista para debate de estilo | Exigir o par "sintoma observável + custo de mudança concreto" |

## Exemplo agnóstico

Smells combinados (inveja de recursos, grupo de dados, obsessão por primitivos, switch repetido) num cálculo de frete, e a evolução guiada pelo catálogo.

```
// ANTES: pedido calcula frete só com dados do endereço e da transportadora
funcao frete(pedido):
    se pedido.endereco.pais == "BR": base = 20
    senao se pedido.endereco.pais == "AR": base = 45     // switch repetido (1)
    senao: base = 90
    peso = soma(item.peso para item em pedido.itens)
    retorna base + peso * pedido.transportadora.tarifaPorKg

funcao prazo(pedido):
    se pedido.endereco.pais == "BR": retorna 3             // switch repetido (2)
    senao se pedido.endereco.pais == "AR": retorna 7
    senao: retorna 15

funcao rotulo(rua, numero, cidade, pais, cep):             // grupo de dados: 5 valores juntos
    ...
valor = frete(pedido)                                      // 'dinheiro' como número solto
```

Sintomas: `frete` e `prazo` usam dados de `endereco` e `transportadora` mais que do `pedido` (inveja de recursos); a mesma ramificação por país se repete (switches repetidos); cinco valores viajam juntos (grupos de dados); valor monetário é número cru (obsessão por primitivos). Adicionar um país exige achar todas as cópias.

```
// DEPOIS (passos pequenos, com teste a cada passo)
tipo Endereco(rua, numero, cidade, pais, cep)              // Extract Class + Introduce Parameter Object
tipo Dinheiro(valor, moeda)                                // Replace Primitive with Object

interface ZonaDeEntrega:                                   // Replace Conditional with Polymorphism
    tarifaBase(): Dinheiro
    prazoEmDias(): inteiro

fabrica zonaDe(endereco): ZonaDeEntrega:                   // o switch restante vive numa fábrica (aceitável)
    escolhe endereco.pais: BR -> ZonaNacional ; AR -> ZonaVizinha ; outro -> ZonaInternacional

classe Pedido:
    funcao frete(): Dinheiro:                              // Move Function: comportamento junto dos dados
        zona = zonaDe(this.endereco)
        retorna zona.tarifaBase() + this.pesoTotal() * transportadora.tarifaPorKg
```

Critério de parada: um país novo vira uma classe e uma linha na fábrica (mudança num ponto). Se a segunda variação nunca vier, a etapa de polimorfismo não deveria ter sido feita (switch único e simples é aceitável). Ver [23](./23-refatoracao/INDICE.md) para a mecânica e [06](./06-principios-solid/INDICE.md) para a motivação do aberto/fechado.

## Referências

**Livros**

- Martin Fowler (com Kent Beck), *Refactoring: Improving the Design of Existing Code*, 2ª ed., cap. 3 "Bad Smells in Code" — https://www.informit.com/articles/article.aspx?p=2952392 (e páginas seguintes `&seqNum=2` a `&seqNum=23`, trechos oficiais da editora) — embasa: definição de smell, ausência de métricas precisas, e para cada smell a descrição, as refatorações e as ressalvas de Duplicated Code, Long Function, Long Parameter List, Global Data, Mutable Data, Divergent Change, Shotgun Surgery, Feature Envy, Primitive Obsession, Repeated Switches, Loops, Lazy Element, Speculative Generality, Message Chains, Middle Man, Insider Trading, Large Class, Data Class, Refused Bequest.
- Fowler e Beck, *Refactoring*, 1ª ed., cap. 3 — https://courses.cs.duke.edu/compsci307d/current/readings/CodeSmells.pdf (rascunho de pré-publicação em material de curso; os nomes diferem do livro publicado) — embasa: motivação do conceito ("when" da refatoração), regra "coloque junto o que muda junto", exceção de Strategy e Visitor para Feature Envy, a ressalva sobre Long Parameter List (evitar dependência) e o papel de Comments como desodorante.
- Girish Suryanarayana, Ganesh Samarthyam e Tushar Sharma, *Refactoring for Software Design Smells* — https://shop.elsevier.com/books/refactoring-for-software-design-smells/suryanarayana/978-0-12-801397-7 (página oficial) e https://www.slideshare.net/slideshow/refactoring-for-software-design-smells-icse-2014-tutorial/35564821 (slides do tutorial dos autores) — embasa: 25 smells de design em quatro princípios (abstração, encapsulamento, modularização, hierarquia) e as definições resumidas na tabela.
- Gerard Meszaros, *xUnit Test Patterns*, caps. sobre test smells — (não aberto: citado por conhecimento consolidado) — embasa: categorias código, comportamento e projeto de smells de teste; confirmado pela fonte aberta de test smells abaixo.
- William C. Wake, *Refactoring Workbook*; William J. Brown et al., *AntiPatterns*; Arthur J. Riel, *Object-Oriented Design Heuristics*; Lanza e Marinescu, *Object-Oriented Metrics in Practice* — (não abertos: sugeridos pelo curador; nenhuma afirmação deste tópico depende exclusivamente deles).

**Artigos/papers**

- Michele Tufano et al., "When and Why Your Code Starts to Smell Bad", ICSE 2015 — https://people.lu.usi.ch/bavotg/papers/icse2015_badSmells.pdf — embasa: 200 projetos de código aberto, 579.671 commits, 9.164 commits de introdução de smell analisados manualmente; a maioria dos smells nasce com o arquivo; 60% a 66% dos commits introdutores são de aprimoramento (mais de 80% somando novas funcionalidades), 6% a 16% de correção de defeito, 4% a 11% de refatoração (394 casos de refatoração que introduziram smell); introdução concentrada no último mês antes de release; introdutores são os donos do arquivo, sob carga de trabalho alta; só cinco smells estudados.
- Fabio Palomba et al., "On the Diffuseness and the Impact on Maintainability of Code Smells: A Large Scale Empirical Investigation", *Empirical Software Engineering*, 2018 — https://fpalomba.github.io/pdf/Journals/J9.pdf — embasa: 395 releases de 30 projetos, 17.350 instâncias validadas manualmente de 13 smells; os mais difusos têm código longo ou complexo; Feature Envy, Lazy Class, Message Chain e Middle Man são pouco difusos; classes com smell têm mudança (efeito grande) e defeito (efeito médio) maiores, e mais smells implicam mais mudança e defeito; remover o smell ajuda a propensão a mudar, mas a ligação com defeitos é em muitos casos co-ocorrência, não causa direta.
- Tracy Hall, Min Zhang, David Bowes e Yi Sun, "Some Code Smells Have a Significant but Small Effect on Faults", *ACM TOSEM*, 2014 — https://uhra.herts.ac.uk/id/eprint/4627/ — embasa: cinco smells (Data Clumps, Switch Statements, Speculative Generality, Message Chains, Middle Man) em três sistemas; efeito sobre defeitos sempre abaixo de 10%, às vezes redutor, variando por sistema; refatoração arbitrária provavelmente não reduz defeitos.
- Dag Sjøberg, Aiko Yamashita, Bente Anda, Audris Mockus e Tore Dybå, "Quantifying the Effect of Code Smells on Maintenance Effort", *IEEE TSE*, 2013 — https://cms.simula.no/sites/default/files/publications/Simula.simula.1460.pdf — embasa: seis desenvolvedores profissionais, quatro sistemas equivalentes, 298 arquivos, 12 smells; nenhum aumentou esforço de forma significativa após controlar tamanho e número de mudanças; Refused Bequest associado a esforço menor; tamanho e número de mudanças explicam quase toda a variação.
- Mika Mäntylä e Casper Lassenius, "Subjective Evaluation of Software Evolvability Using Code Smells", *Empirical Software Engineering*, 2006 — https://mmantyla.github.io/wiki/Subjective+Evaluation+of+Software+Evolvability+Using+Code+Smells+-++An+Empirical+Study.html — embasa: discordância entre avaliadores, correlação parcial entre julgamento humano e métricas, recomendação de combinar ambos.
- Lucas Vegi, *Code Smells and Refactorings for Elixir*, tese de doutorado, UFMG, 2024 — https://homepages.dcc.ufmg.br/~mtov/diss/2024-lucas.pdf — embasa: catálogo de 35 smells (23 novos, 12 clássicos) e validação por questionário com 181 desenvolvedores de 37 países.
- Lucas Vegi e Marco Túlio Valente, "Code Smells in Elixir: Early Results from a Grey Literature Review" — https://ar5iv.labs.arxiv.org/html/2203.08877 — embasa: 20 dos 22 smells clássicos se aplicam a código funcional (herança recusada e hierarquias paralelas não); smells próprios de ecossistema funcional.

**Blogs**

- Martin Fowler, bliki "CodeSmell" — https://martinfowler.com/bliki/CodeSmell.html — embasa: smell como sinal de superfície que aponta problema mais profundo, não é defeito em si; critério de ser "farejável" rápido.
- InfoQ, cobertura da palestra de Adam Tornhill sobre priorização de dívida técnica — https://www.infoq.com/news/2017/04/tornhill-prioritise-tech-debt — embasa: hotspots (churn x tamanho/complexidade) como taxa de juros do débito; mudança concentrada em poucas áreas; acompanhar tendência de complexidade.

**Sites/guias de referência**

- Refactoring.Guru, "Code Smells" — https://refactoring.guru/refactoring/smells e páginas por smell (https://refactoring.guru/smells/long-method, .../shotgun-surgery, .../divergent-change, .../feature-envy, .../primitive-obsession, .../switch-statements, .../refused-bequest, .../inappropriate-intimacy, .../speculative-generality, .../data-class) — embasa: as cinco famílias e seus membros; sintomas, causas, tratamento e exceções (switch em fábrica, Strategy/Visitor, framework com generalidade).
- Mäntylä, "A Taxonomy for Bad Code Smells" (cópia em material de curso) — https://courses.cs.duke.edu/compsci308/spring23/resources/Code_Smells_Taxonomy.pdf — embasa: agrupamento em cinco famílias e a discussão de cada uma (inchaços, abusadores de OO, inibidores de mudança, dispensáveis, acopladores).
- Stefan Reichhart, "TestSmells in a Nutshell" — https://scg.unibe.ch/wiki/alumni/stefanreichhart/testsmells/testsmellsinanutshell — embasa: catálogo de smells de teste (código, comportamento, sensibilidade, projeto).
- Lucas Vegi, catálogo de smells para Elixir — https://github.com/lucasvegi/Elixir-Code-Smells/blob/main/README.md — embasa: lista de smells de design e de baixo nível específicos de um ecossistema funcional, restritos na tabela a formulações genéricas.
- Tabela de refatorações por smell da 2ª ed. (transcrição de terceiros) — https://gist.github.com/paseaf/dd53cca0cbd9870edfe87738eaba1eac — embasa: conferência das refatorações indicadas por smell (fonte secundária; o livro é a primária).
