---
assunto: design-de-codigo
topico: coesao-e-acoplamento
resumo: Os dois eixos de avaliação de um design — níveis de coesão e de acoplamento, conascência (força, localidade, grau), Lei de Deméter, acoplamento temporal e por estado global — e como usá-los para decidir onde um comportamento deve morar.
quando_ler: ao decidir em que módulo ou classe um comportamento deve ficar, ao revisar um design que "muda em cascata", ou ao avaliar se uma dependência é aceitável.
relacionados: [design-de-codigo/01-fundamentos-de-design-de-codigo, design-de-codigo/03-legibilidade-nomes-e-funcoes, design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/06-principios-solid, design-de-codigo/09-injecao-de-dependencia, design-de-codigo/20-modularizacao-em-pacotes, design-de-codigo/22-code-smells, design-de-codigo/23-refatoracao, design-de-codigo/25-metricas-e-analise-estatica-de-codigo, design-de-codigo/26-calibragem-do-design-ao-contexto]
---
# Coesão e acoplamento

## Conceitos

**Coesão** mede quão fortemente os elementos internos de um módulo (função, classe, arquivo) pertencem uns aos outros. **Acoplamento** mede quanto um módulo depende de, ou precisa saber sobre, outros módulos. A origem do par é o projeto estruturado: o objetivo é módulos que mudam por um único motivo (alta coesão) e cuja mudança não se propaga aos vizinhos (baixo acoplamento). Os dois são faces da mesma moeda: elementos que compartilham muito conhecimento devem morar juntos (coesão); elementos distantes devem compartilhar pouco (acoplamento baixo). Coesão é, no vocabulário de Khononov, "acoplamento bom": a dependência forte que está à distância mínima.

Acoplamento nunca é zero: módulos que não se conhecem não cooperam. O objetivo é **acoplamento adequado**, não ausente. Custo real de acoplamento = probabilidade de uma mudança em A obrigar mudança em B × custo de descobrir e fazer essa mudança.

### Níveis de coesão (do pior ao melhor)

| Nível | O que agrupa | Sinal em código real |
|---|---|---|
| Coincidental | Partes sem relação, juntas por acaso | Módulo "utilidades", "helpers", "comum" com funções de domínios distintos |
| Lógica | Partes da mesma categoria lógica, mas de naturezas diferentes; o chamador escolhe qual executar | Função com parâmetro de modo/flag que seleciona entre comportamentos; módulo "todos os tratadores de entrada" |
| Temporal | Partes executadas no mesmo momento | `inicializar()`, `finalizar()`, "ao ocorrer erro": fecha arquivos, grava log, notifica, sem relação entre si |
| Procedural | Partes que seguem uma sequência de controle fixa, sem dados em comum | Função que verifica permissão e depois abre o recurso |
| Comunicacional (informacional) | Partes que operam sobre os mesmos dados | Módulo que lê, valida, formata e persiste o mesmo registro |
| Sequencial | A saída de uma parte é a entrada da seguinte | Função que lê dados e os processa em estágios encadeados |
| Funcional | Todas as partes contribuem para uma única tarefa bem definida | Análise léxica de um texto; cálculo de um imposto |

Os níveis têm valor de diagnóstico, não de contabilidade: coincidental, lógica e temporal são consideradas inferiores; comunicacional e sequencial, boas; funcional, a meta. Em classes de domínio, a coesão se enxerga como **alta proporção de métodos que usam a maioria dos atributos**: se subconjuntos disjuntos de métodos usam subconjuntos disjuntos de campos, são várias classes fundidas.

### Níveis de acoplamento (do mais forte ao mais fraco)

| Nível | Definição | Exemplo |
|---|---|---|
| Conteúdo | Um módulo usa o interior de outro (desvia para dentro dele, altera seu estado privado, depende da implementação) | Alterar campo privado por reflexão; ler tabelas de outro módulo diretamente |
| Comum (global) | Vários módulos leem e escrevem o mesmo dado global | Variável global, singleton mutável, registro estático compartilhado |
| Externo | Módulos compartilham formato de dados, protocolo ou interface imposta de fora | Dois componentes que precisam concordar com o mesmo formato de arquivo |
| Controle | Um módulo diz ao outro o que fazer passando um indicador de comportamento | `processar(pedido, modo_rapido=verdadeiro)` |
| Estampa (dado estruturado) | Módulos compartilham uma estrutura composta mas usam só parte dela | Passar o registro inteiro do usuário a quem só precisa do e-mail |
| Dado | Módulos trocam apenas valores elementares por parâmetros | `raiz_quadrada(x)` |

Complementos: **acoplamento por mensagem** (apenas chamadas por interface pública, o mais frouxo entre módulos que precisam colaborar) e **acoplamento lógico/evolutivo** (módulos que mudam juntos segundo o histórico, mesmo sem dependência explícita no código; é o sinal empírico de que a fronteira está no lugar errado).

### Acoplamento aferente e eferente

- **Aferente (fan-in):** quantos módulos dependem deste. Alto = módulo muito reutilizado, mudar é caro, precisa ser estável e com interface pequena.
- **Eferente (fan-out):** de quantos módulos este depende. Alto = módulo frágil, sofre com mudanças alheias, difícil de testar isoladamente.

Um módulo com alto aferente e alto eferente é o pior caso: muda por muitas razões e, quando muda, quebra muitos. Valores numéricos e ferramentas: ver [métricas e análise estática](./25-metricas-e-analise-estatica-de-codigo.md). Aplicação desses conceitos entre pacotes: ver [modularização em pacotes](./20-modularizacao-em-pacotes.md).

### Conascência

Dois elementos são **conascentes** se uma mudança em um exige mudança no outro para manter o sistema correto. A conascência refina "acoplamento" em uma taxonomia de formas, cada uma avaliada em três eixos:

- **Força:** quão difícil é descobrir e refatorar a forma. Formas fortes são mais difíceis.
- **Grau:** com quantos elementos o elemento é conascente. Muitos = pior.
- **Localidade:** quão próximos estão os elementos. Mesmo método < mesma classe < mesmo módulo < módulos distantes < processos/repositórios/equipes diferentes. A mesma força e o mesmo grau custam mais quanto maior a distância.

Heurística de custo: custo ≈ força × grau ÷ proximidade.

**Formas estáticas** (detectáveis lendo o código, do mais fraco ao mais forte):

| Forma | Os componentes concordam sobre | Exemplo | Como enfraquecer |
|---|---|---|---|
| Nome | O nome de uma entidade | Chamador e método usam o mesmo identificador | Inevitável e geralmente inofensivo; renomeação assistida por ferramenta resolve |
| Tipo | O tipo de uma entidade | Função só aceita determinado tipo concreto | Depender de um papel/interface mínima |
| Significado (convenção) | O significado de valores específicos | `nivel == 0` significa administrador; `tipo == "001"` | Constante nomeada ou tipo enumerado; método `ehAdministrador()` |
| Posição | A ordem dos valores | Argumentos posicionais; array cujos índices têm sentido fixo | Objeto de parâmetros ou argumentos nomeados |
| Algoritmo | Um algoritmo particular | Cálculo de impressão digital/hash duplicado em produtor e consumidor; teste que reimplementa a lógica | Extrair o algoritmo para um único lugar |

**Formas dinâmicas** (só aparecem em execução, mais difíceis de descobrir, em geral mais fortes que as estáticas):

| Forma | Os componentes concordam sobre |
|---|---|
| Execução | A ordem de execução de chamadas (acoplamento temporal, ver abaixo) |
| Temporização | O momento relativo da execução (corrida, tempo limite, espera) |
| Valor | Valores que devem mudar juntos (invariante entre campos; checksum e conteúdo; chave duplicada em dois lugares) |
| Identidade | A referência ao mesmo objeto/instância (dois componentes devem apontar para a mesma instância) |

### Lei de Deméter (princípio do menor conhecimento)

Formulação: um método `m` de um objeto `a` só deve chamar métodos de: `a` mesmo; parâmetros de `m`; objetos criados dentro de `m`; atributos (componentes diretos) de `a`; globais visíveis em `m`. Resumo operacional: "fale só com amigos imediatos". O indício clássico de violação é o **encadeamento de acessos** (`a.obterB().obterC().fazer()`), que faz o chamador conhecer a estrutura interna de `a` e de `b`. O corolário positivo é **diga, não pergunte**: peça ao objeto que faça o trabalho em vez de extrair seu estado para decidir fora dele.

A lei é uma aplicação específica de baixo acoplamento e de ocultação de informação. Não é contagem de pontos: o que importa é *quanta estrutura interna o chamador precisa conhecer*.

### Acoplamento a abstrações × a implementações

Depender de uma interface estável (contrato mínimo, só o que o cliente usa) é acoplamento por contrato: o implementador pode mudar sem afetar o cliente. Depender de uma classe concreta acopla o cliente a seus detalhes, ao seu ciclo de vida e a seus efeitos colaterais. Em escala maior, Khononov ordena a **força de integração**: *intrusiva* (usa o interior, ex.: leitura direta do armazenamento alheio) > *funcional* (compartilha conhecimento de regras de negócio) > *de modelo* (compartilha o mesmo modelo de domínio) > *de contrato* (só um contrato explícito que oculta modelo e funcionalidade). Detalhe: ver [injeção de dependência](./09-injecao-de-dependencia.md) e [princípios SOLID](./06-principios-solid/INDICE.md).

### Dependências implícitas

Dependência implícita é a que não aparece na assinatura nem no tipo: leitura de relógio, de configuração global, de variável de ambiente, de singleton, de estado deixado por chamada anterior, de ordem de chamadas, de formato de texto "combinado". Elas escondem acoplamento de conteúdo/comum/execução e destroem a testabilidade e a capacidade de raciocinar localmente.

### Acoplamento temporal e por estado global

- **Acoplamento temporal (conascência de execução):** operações devem rodar numa ordem que nada no código impõe ou revela (`abrir()` antes de `escrever()`, `configurar()` antes de `executar()`, `inicializar()` pós-construtor). O compilador não detecta ordem errada; o erro aparece longe da causa.
- **Estado global mutável:** qualquer módulo pode alterar, qualquer outro lê; o comportamento de uma função depende de quem rodou antes. É acoplamento comum + temporal + de valor ao mesmo tempo, e é um problema de concorrência (ver [concorrência e estado](../concorrencia-e-estado/)).

### Onde o comportamento deve morar (critérios de alocação)

Critérios de atribuição de responsabilidade, em ordem de prioridade:

1. **Especialista na informação:** dê o comportamento ao módulo que já possui os dados necessários. Reduz acoplamento porque o dado não viaja.
2. **Baixo acoplamento e alta coesão como critérios de desempate** entre alternativas: escolha a que cria menos dependências novas e deixa o módulo mais focado.
3. **Fabricação pura:** quando o especialista na informação causaria baixa coesão ou alto acoplamento (ex.: fazer a entidade de domínio saber persistir-se), crie um módulo artificial, sem correspondente no domínio, com um conjunto coeso de responsabilidades.
4. **Indireção:** um mediador entre dois elementos evita acoplamento direto, ao custo de mais um elemento.
5. **Variações protegidas:** envolva em interface estável os pontos de variação *comprovadamente* instáveis; não faça isso por especulação.

## Regras

1. **DEVE** alocar um comportamento ao módulo que detém a maior parte dos dados de que ele precisa. Porque: dados que não viajam entre módulos eliminam acoplamento de estampa e a necessidade de expor internos.
2. **DEVE** poder descrever cada módulo em uma frase sem "e" nem "ou". Porque: a frase com conjunção indica mais de um motivo de coesão (mais de um motivo para mudar).
3. **DEVE** tornar dependências explícitas na assinatura ou no construtor (parâmetros, colaboradores injetados, relógio e configuração incluídos). Porque: dependência implícita é acoplamento invisível, não testável e não rastreável.
4. **DEVE** garantir que um objeto, ao ser entregue, esteja pronto para uso (construtor ou fábrica que exige os dados obrigatórios; operações inseparáveis em uma só). Porque: ordem obrigatória não imposta pelo código é acoplamento de execução; o erro só aparece em tempo de execução.
5. **DEVE** manter o estado mutável compartilhado fora do escopo global: passe-o explicitamente ou encapsule-o em um dono único. Porque: estado global é acoplamento comum, e qualquer módulo pode quebrar qualquer outro sem tocar no código dele.
6. **DEVE** avaliar cada dependência por força, grau e localidade, e aceitar força alta somente com localidade alta (mesmo módulo/arquivo) e grau baixo. Porque: o custo de mudança cresce com a distância; a mesma convenção tolerável dentro de uma função é perigosa entre módulos.
7. **DEVERIA** converter conascência forte em fraca quando cruzar fronteira de módulo: significado vira nome (constante/enumeração nomeada), posição vira nome (objeto de parâmetros), algoritmo duplicado vira um único ponto. Porque: reduz a força sem reduzir a funcionalidade.
8. **DEVERIA** passar a quem consome só o que ele usa (valor ou interface mínima), não o registro inteiro. Porque: acoplamento de estampa faz a mudança de qualquer campo reverberar em consumidores que nem o usam.
9. **DEVERIA** depender de contratos pequenos e estáveis (interfaces, mensagens) em vez de classes concretas quando o fornecedor é volátil, externo ou plural. Porque: o contrato isola o cliente da mudança de implementação.
10. **DEVERIA** aplicar a Lei de Deméter em objetos com comportamento e estrutura interna que pode mudar, trocando cadeias de acessos por uma operação com nome de intenção ("diga, não pergunte"). Porque: o chamador deixa de conhecer a estrutura interna e a intenção fica explícita.
11. **DEVERIA** separar um módulo quando subconjuntos disjuntos de suas operações usam subconjuntos disjuntos de seus dados, ou quando mudanças de natureza distinta o tocam. Porque: são sinais de dois motivos de coesão fundidos.
12. **DEVERIA** juntar elementos que sempre mudam juntos (acoplamento lógico/evolutivo) no mesmo módulo ou arquivo. Porque: dependência forte deve estar a distância mínima; é isso que coesão significa.
13. **EVITAR** módulos "utilidades", "comum", "gerenciador", "helper" como destino padrão de código sem dono. Porque: produzem coesão coincidental e acoplamento aferente alto em um ponto sem identidade.
14. **EVITAR** parâmetros de modo/indicador que escolhem entre comportamentos. Porque: acoplamento de controle e coesão lógica; prefira operações separadas ou polimorfismo.
15. **EVITAR** que um módulo acesse o armazenamento, os campos privados ou o estado interno de outro. Porque: acoplamento de conteúdo/intrusivo; qualquer mudança interna quebra o terceiro.
16. **EVITAR** criar indireção (camadas, interfaces de implementação única, delegadores) sem uma variação ou fronteira real que a justifique. Porque: indireção sem variação soma elementos sem remover dependência real e piora a rastreabilidade.
17. **EVITAR** aplicar a Lei de Deméter por contagem de pontos ou a estruturas de dados puras. Porque: a regra visa estrutura interna escondida; em estrutura que é o dado (registro de transferência, árvore de configuração, tabela), expor a navegação é o contrato.
18. **EVITAR** eliminar acoplamento onde ele é local, estável e barato (mesma função, módulo que não muda). Porque: desacoplar custa clareza; ver [calibragem do design](./26-calibragem-do-design-ao-contexto.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Um comportamento usa principalmente dados de outro módulo | Mover o comportamento para esse módulo (especialista na informação) | Manter; avaliar se o dado deveria ser passado como valor pequeno |
| Mover o comportamento ao dono dos dados o sobrecarrega com motivo de mudança alheio (persistência, formato, transporte) | Criar um módulo artificial coeso (fabricação pura) | Manter no dono dos dados |
| Dois módulos dependem de uma implementação volátil ou plural | Introduzir interface estável com só o que o cliente usa | Depender diretamente da implementação e adiar a abstração |
| Dependência de força alta (significado, posição, algoritmo, valor) cruza fronteira de módulo | Reduzir para nome/tipo (constante nomeada, objeto de parâmetros, ponto único do algoritmo) | Se local e de grau baixo, aceitar e documentar |
| Dependência forte e distante, e o componente muda com frequência | Aproximar (juntar no mesmo módulo) ou enfraquecer (contrato) | Se o componente é estável, aceitar: o custo de mudar raramente é pago |
| Cadeia de acessos em objeto com comportamento | Criar operação com nome de intenção no objeto imediato | Se o objeto é puramente dado, manter a navegação |
| Muitos delegadores triviais surgem para obedecer à Lei de Deméter | Reavaliar a fronteira: talvez o chamador pertença ao módulo, ou a operação seja a abstração certa | Aceitar a navegação direta |
| Ordem de chamadas é obrigatória | Colapsar em uma operação, ou construir o objeto já pronto, ou fazer cada passo retornar o que o próximo consome | Se for sequência inerente (protocolo), tornar o estado explícito e rejeitar chamada fora de ordem |
| Função/classe lê relógio, configuração ou estado global | Receber como parâmetro/colaborador | Se for inerente à borda do sistema, concentrar a leitura em um único ponto |
| Operações do módulo usam grupos disjuntos de dados | Dividir em módulos por grupo | Manter se mudam sempre juntos |
| Módulo tem aferente alto e interface grande | Estreitar a interface e estabilizá-la | Dividir por clientes (cada grupo de clientes recebe sua interface) |
| Dois módulos mudam juntos no histórico sem dependência visível | Procurar a dependência implícita; unir ou explicitar | Se o motivo é externo (formato imposto), isolar o formato em um ponto |

> Nota (posição minoritária): parte dos autores critica a Lei de Deméter por produzir interfaces largas com muitos métodos de encaminhamento e por ter evidência empírica limitada; defendem tratá-la como guia ocasional. A posição dominante a mantém como diretriz para objetos com comportamento, com exceção para estruturas de dados.

> Nota (posição minoritária): a ordem de força da conascência varia entre autores (posição e significado trocam de lugar em alguns textos; um deles lista nome, posição, significado). Adote nome < tipo < significado < posição < algoritmo para as formas estáticas e use a ordem como heurística, não como medida exata.

> Nota (posição minoritária): alta coesão e baixo acoplamento nem sempre andam juntos: coesão máxima pode gerar muitas peças pequenas com muitas dependências entre si; acoplamento mínimo pode fundir responsabilidades. A posição dominante pede equilíbrio, não maximização de um eixo.

## Checklist

**Ao planejar**

- [ ] Cada módulo novo tem uma frase de propósito sem "e"/"ou", e dados e comportamento que o servem estão no mesmo módulo.
- [ ] O dono de cada regra de negócio está definido; a regra não está duplicada em dois módulos.
- [ ] Toda dependência externa (relógio, configuração, armazenamento, outros módulos) é recebida explicitamente.
- [ ] Dependências de força alta estão restritas a elementos próximos; as que cruzam fronteiras são por contrato, nome ou tipo.
- [ ] Pontos de variação reais estão identificados (e só eles recebem interface).
- [ ] Nenhum estado mutável global está previsto.
- [ ] Objetos são entregues prontos para uso (sem protocolo "construir, depois inicializar").

**Ao revisar**

- [ ] O nome do módulo descreve uma coisa; não termina em "Utils", "Helper", "Manager", "Common".
- [ ] Nenhum método passa indicador de modo que ramifica o comportamento principal do chamado.
- [ ] Nenhum chamador navega a estrutura interna de um objeto com comportamento (cadeias de acessos).
- [ ] Nenhum módulo lê ou escreve estado privado, armazenamento ou tabelas de outro.
- [ ] Parâmetros carregam só o necessário (sem registros inteiros para uso de um campo).
- [ ] Não há literais mágicos, arrays posicionais ou algoritmos duplicados cruzando módulos.
- [ ] Ordem de chamadas não é requisito oculto; o tipo ou a construção a impõe.
- [ ] Há interfaces de implementação única, camadas só de encaminhamento ou delegadores triviais? Cada um tem justificativa de variação ou fronteira.
- [ ] Mudanças recentes tocaram sempre os mesmos módulos juntos? Se sim, a fronteira está errada.
- [ ] Testar o módulo exige instanciar muitos colaboradores ou configurar estado global? Se sim, há dependência implícita.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Módulo "utilidades" com funções de assuntos diversos (coesão coincidental) | Distribuir cada função ao módulo que detém os dados que ela usa; criar módulos coesos nomeados pelo propósito |
| Função com indicador booleano ou de modo que escolhe o fluxo (coesão lógica, acoplamento de controle) | Separar em operações nomeadas ou substituir por polimorfismo |
| `inicializar()`/`finalizar()`/`aoErro()` que agrupa tarefas sem relação (coesão temporal) | Cada tarefa vai ao módulo dono do recurso; orquestração fina chama os donos |
| Classe com dois grupos de métodos que usam campos distintos | Dividir em duas classes |
| Mudança de um campo obriga alterar vários consumidores que nem o usam (acoplamento de estampa) | Passar só o valor ou uma interface mínima por consumidor |
| Cadeia `a.b().c().d()` em objetos com comportamento | Operação de intenção no objeto imediato ("diga, não pergunte") |
| Delegadores triviais proliferando em uma classe após aplicar Deméter | Rever a fronteira: unir os módulos ou expor uma abstração de nível mais alto |
| Dados em array ou lista com significado por posição | Objeto nomeado, argumentos nomeados |
| Valores mágicos (`tipo == "001"`) espalhados | Constante nomeada ou enumeração; consulta `ehX()` no dono |
| Mesmo algoritmo (hash, formatação, regra de arredondamento) em produtor e consumidor | Ponto único exportado |
| Objeto exige `criar()` e depois `configurar()` antes de usar (acoplamento temporal) | Construtor/fábrica que recebe os obrigatórios; ou colapsar as operações em uma |
| "Refatoração" que apenas reordena chamadas ou retorna cedo para esconder a ordem | Tornar a ordem impossível de violar (funções que retornam o que a próxima consome, ou tipo que representa o estado) |
| Teste só passa se outro rodar antes ou se um global estiver configurado | Eliminar o global; passar o estado ou usar fixture isolada |
| Módulo lê banco de outro módulo ou campos privados | Expor operação/consulta pública no dono; o consumidor usa a interface |
| Interface com uma única implementação e nenhuma previsão de variação | Remover a interface; reintroduzir quando a segunda implementação for real |
| Módulo com dezenas de dependentes e dezenas de dependências | Estreitar interface, dividir por grupo de clientes, estabilizar |
| Mudanças sempre tocam o mesmo conjunto de módulos juntos | Unir, ou explicitar a dependência que os liga |

## Exemplo agnóstico

Cenário: cálculo do valor de um pedido. Versão acoplada, com cinco defeitos marcados.

```
// ANTES
funcao total_do_pedido(pedido, modo):                      // (1) controle: modo escolhe o fluxo
    soma = 0
    para item em pedido.obter_itens():
        soma += item.obter_produto().obter_preco()          // (2) cadeia: conhece estrutura de item e produto
    se modo == 1:                                            // (3) significado: 1 = "com frete"
        soma += GLOBAL.tabela_frete[pedido.obter_cliente()
                                    .obter_endereco().regiao]  // (4) estado global + cadeia
    retornar soma

cliente = novo Cliente()
cliente.definir_regiao("N")                                  // (5) temporal: sem isto, total_do_pedido falha
```

Versão revisada.

```
// DEPOIS
tipo TabelaDeFrete { frete_para(regiao) -> Dinheiro }        // dependência explícita, contrato mínimo

classe Pedido:
    itens: lista de ItemDePedido                             // dados e comportamento juntos
    cliente: Cliente
    funcao subtotal() -> Dinheiro:
        retornar soma(item.subtotal() para item em itens)    // diga, não pergunte

classe ItemDePedido:
    produto, quantidade
    funcao subtotal() -> Dinheiro:
        retornar produto.preco * quantidade                  // acesso a atributo direto, sem cadeia externa

classe Cliente:
    regiao_de_entrega                                        // construtor exige; sem "definir depois"
    funcao regiao_de_entrega() -> Regiao

funcao total_sem_frete(pedido) -> Dinheiro:
    retornar pedido.subtotal()

funcao total_com_frete(pedido, tabela: TabelaDeFrete) -> Dinheiro:
    retornar pedido.subtotal() + tabela.frete_para(pedido.cliente.regiao_de_entrega())
```

Mapeamento das correções: (1) duas operações nomeadas em vez de indicador de modo (controle → dado); (2) `subtotal()` em cada nível (Deméter, especialista na informação); (3) o significado `1` desapareceu, a operação tem nome; (4) tabela de frete recebida como colaborador, não lida de global; (5) `Cliente` já nasce com região (acoplamento temporal removido). A cadeia `pedido.cliente.regiao_de_entrega()` ainda atravessa dois níveis, mas `cliente` é atributo direto do pedido e `regiao_de_entrega` é parte do contrato público do cliente; se `Pedido` ganhar muitos desses encaminhadores, a decisão é a da tabela acima (reavaliar a fronteira).

## Referências

**Livros**

- Vlad Khononov, *Balancing Coupling in Software Design*, introdução e capítulos sobre força de integração, distância e volatilidade — https://www.infoq.com/podcasts/balancing-coupling-software-design (entrevista com o autor) e https://coupling.dev/ (página do autor sobre o modelo) — embasa: força de integração (intrusiva, funcional, de modelo, de contrato), distância, volatilidade, regra de equilíbrio, coesão como "bom acoplamento", quando o acoplamento é aceitável. O texto do livro não foi aberto; os níveis e a regra foram confirmados na entrevista e no material do autor.
- Steve Freeman, Nat Pryce, *Growing Object-Oriented Software, Guided by Tests*, seção sobre "Tell, Don't Ask" — https://www.informit.com/articles/article.aspx?p=1400614&seqNum=4 (trecho da editora) — embasa: "diga, não pergunte", cadeias de acessos (train wrecks), operação com nome de intenção em vez de cadeia.
- Edward Yourdon, Larry Constantine, *Structured Design* (1979) (não aberto: citado por conhecimento consolidado), capítulos sobre coesão e acoplamento — embasa: níveis clássicos de coesão e acoplamento; confirmado pela página https://en.wikipedia.org/wiki/Cohesion_(computer_science) (que cita McConnell, *Code Complete*, e Stevens/Myers/Constantine) e https://en.wikipedia.org/wiki/Coupling_(computer_programming).
- Meilir Page-Jones, *What Every Programmer Should Know About Object-Oriented Design* (não aberto: citado por conhecimento consolidado), capítulos sobre conascência — embasa: origem da conascência, formas, força/grau/localidade; confirmado por https://connascence.io/ e https://en.wikipedia.org/wiki/Connascent_software_components.
- Craig Larman, *Applying UML and Patterns* (não aberto: citado por conhecimento consolidado), capítulos sobre GRASP — embasa: especialista na informação, baixo acoplamento, alta coesão, fabricação pura, indireção, variações protegidas; confirmado por https://en.wikipedia.org/wiki/GRASP_(object-oriented_design).

**Artigos/papers**

- W. P. Stevens, G. J. Myers, L. L. Constantine, "Structured Design", *IBM Systems Journal*, 1974 (não aberto: citado por conhecimento consolidado; referenciado em https://en.wikipedia.org/wiki/Cohesion_(computer_science)) — embasa: origem dos níveis de coesão e acoplamento.
- Karl Lieberherr, Ian Holland, "Assuring Good Style for Object-Oriented Programs", *IEEE Software*, 1989 (não aberto: referenciado em https://en.wikipedia.org/wiki/Law_of_Demeter) — embasa: formulação original da Lei de Deméter. Os slides do grupo de Lieberherr (https://khoury.northeastern.edu/home/lieber/courses/se-courses/cs5500/sp11/lectures/Kurt-LoD.pdf) foram abertos, mas o conteúdo era ilegível e não foi usado.
- Lei de Deméter — https://en.wikipedia.org/wiki/Law_of_Demeter — embasa: formulação (self, parâmetros, criados, atributos, globais), relação com ocultação de informação e menor privilégio, custo dos delegadores.

**Blogs**

- Phil Haacked, "The Law of Demeter Is Not A Dot Counting Exercise" — https://haacked.com/archive/2009/07/14/law-of-demeter-dot-counting.aspx — embasa: Deméter não é contagem de pontos, estruturas públicas, guia e não lei absoluta.
- Yegor Bugayenko, "Temporal Coupling Between Method Calls" — https://www.yegor256.com/2015/12/08/temporal-coupling-between-method-calls — embasa: definição de acoplamento temporal, por que a ordem escondida é perigosa, correção por composição em vez de procedimentos sobre estado compartilhado.
- thoughtbot, "Connascence as a vocabulary to discuss coupling" — https://thoughtbot.com/blog/connascence-as-a-vocabulary-to-discuss-coupling — embasa: nome, posição, significado, conversão de forte para fraca, heurística força × grau ÷ localidade.
- Practicing Ruby, "Connascence" — https://practicingruby.com/articles/connascence — embasa: nome, tipo, significado, posição, algoritmo; extração do ponto único; "quanto mais remota a conexão, mais fraca a conascência".
- Khalil Stemmler, "Coupling, Cohesion & Connascence" — https://khalilstemmler.com/wiki/coupling-cohesion-connascence/ — embasa: tensão entre alta coesão e baixo acoplamento; refatorar na direção de conascência mais fraca.

**Sites/guias de referência**

- connascence.io — https://connascence.io/ — embasa: formas estáticas e dinâmicas, força, grau, localidade, uso como vocabulário e métrica imperfeita. (A página lista as formas sem defini-las; as definições vêm das demais fontes.)
- Conascência — https://en.wikipedia.org/wiki/Connascent_software_components — embasa: definição de conascência, distinção estática/dinâmica, nome mais resiliente que posição.
- Coesão — https://en.wikipedia.org/wiki/Cohesion_(computer_science) — embasa: os sete níveis de coesão e exemplos.
- Acoplamento — https://en.wikipedia.org/wiki/Coupling_(computer_programming) — embasa: níveis de acoplamento (conteúdo, comum, externo, controle, estampa, dado), acoplamento temporal e lógico/evolutivo, fan-in/fan-out.
- Coupling.dev — https://coupling.dev/ — embasa: coesão como acoplamento bom, as três dimensões do modelo equilibrado.
