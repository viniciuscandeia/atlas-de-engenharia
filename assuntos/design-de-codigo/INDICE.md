---
assunto: "design-de-codigo"
resumo: "Design de código agnóstico: complexidade, coesão e acoplamento, legibilidade, SOLID, tipos e contratos, estilo funcional, injeção de dependência, padrões GoF, DDD tático, acesso a dados, pacotes, interfaces, smells, refatoração, legado, métricas e calibragem."
quando_ler: "ao estruturar, revisar ou evoluir código: dividir módulos, decidir onde uma regra mora, escolher abstrações e padrões, modelar o domínio no código, organizar pacotes, refatorar ou alterar código legado, e dosar quanto design aplicar."
---

# Design de código: índice para agentes

Leia primeiro as regras-núcleo. Abra o tópico indicado só quando a tarefa tocar o tema. Cada tópico traz regras numeradas, tabela de decisões, checklist, antipadrões e exemplo agnóstico. Tópicos com subpasta (06, 08, 10, 23) têm `INDICE.md` próprio: leia-o e abra só o subtópico necessário.

## Regras-núcleo

1. DEVE decompor por decisões de projeto prováveis de mudar, cada módulo escondendo uma delas, e não pela ordem de execução; porque a ocultação de informação é o que limita o raio de uma mudança. Ver [01](./01-fundamentos-de-design-de-codigo.md).
2. DEVE preferir módulos profundos (interface simples, funcionalidade substancial) e EVITAR subdividir por tamanho; porque módulos rasos aumentam a interface sem esconder complexidade. Ver [01](./01-fundamentos-de-design-de-codigo.md), [21](./21-design-de-interfaces-de-modulos-e-bibliotecas.md).
3. DEVE avaliar toda dependência por força, grau e localidade, e manter junto o que muda junto; aceitar acoplamento forte só quando local, estável e barato. Alocar comportamento a quem detém os dados. Ver [02](./02-coesao-e-acoplamento.md), [05](./05-fundamentos-de-orientacao-a-objetos.md).
4. DEVE dar a cada função um único nível de abstração, nomes que revelam intenção, comando separado de consulta, e comentário só para porquê, contrato ou armadilha; tamanho de função é alarme, não meta. Ver [03](./03-legibilidade-nomes-e-funcoes.md).
5. DEVE tratar DRY como unicidade de conhecimento e preferir duplicação à abstração errada: esperar a regra de três e reverter abstração que acumula parâmetros de modo. Funcionalidade presumida (YAGNI) tem custo de construção, atraso, carregamento e reparo. Ver [04](./04-abstracao-duplicacao-e-simplicidade.md).
6. DEVE separar o que muda por motivos diferentes (responsabilidade por ator), abstrair só variação real e garantir substituibilidade comportamental de subtipos; EVITAR interface para tudo e extensão especulativa, porque SOLID é heurística ponderada por custo. Ver [06](./06-principios-solid/INDICE.md).
7. DEVE estabelecer invariantes na construção, analisar a entrada uma vez na borda em tipo mais rico e tornar estados ilegais irrepresentáveis; porque o tipo que garante a regra dispensa revalidação interna. Ver [07](./07-contratos-invariantes-e-modelagem-com-tipos.md).
8. DEVE manter o núcleo de decisão puro e imutável e empurrar efeitos para uma casca fina; mutação local só se não escapar da função. Ver [08](./08-paradigma-funcional-e-imutabilidade/INDICE.md).
9. DEVE injetar dependências voláteis por construtor, montar o grafo numa única raiz de composição e EVITAR localizador de serviços e contexto ambiente, porque escondem dependências e falham em execução. Ver [09](./09-injecao-de-dependencia.md).
10. DEVE partir da força real (problema, contexto, consequências) antes de aplicar padrão do catálogo, e verificar se a linguagem já oferece o recurso; EVITAR instância única global, porque é estado global encapsulado. Ver [10](./10-padroes-de-projeto-gof/INDICE.md).
11. DEVE escolher o padrão de organização da lógica pela complexidade das regras (roteiro, módulo, modelo de domínio) e manter a camada de serviço fina: orquestra, controla a transação e delega; invariantes moram no objeto que guarda o estado. Ver [11](./11-organizacao-da-logica-de-negocio.md), [16](./16-servicos-de-aplicacao-e-objetos-de-transferencia.md).
12. DEVE desenhar agregados a partir de invariantes verdadeiras, pequenos, e referenciar outros por identidade; DEVERIA alterar um agregado por transação, com exceções registradas ([13](./13-agregados.md), regra 16); entidade tem identidade estável, valor é imutável e comparado por atributos. Ver [12](./12-entidades-e-objetos-de-valor.md), [13](./13-agregados.md).
13. DEVE demarcar a transação no caso de uso (um caso de uso, uma unidade de trabalho, um commit), manter chamadas remotas fora da janela transacional e usar um repositório por raiz de agregado com interface no domínio. Ver [18](./18-repository.md), [19](./19-unidade-de-trabalho-e-fronteira-transacional.md), [17](./17-padroes-de-mapeamento-objeto-relacional-no-codigo.md).
14. DEVE manter o grafo de pacotes acíclico, a superfície pública mínima e as dependências apontando do instável para o estável; verificar as regras no pipeline com linha de base congelada. Ver [20](./20-modularizacao-em-pacotes.md), [25](./25-metricas-e-analise-estatica-de-codigo.md).
15. DEVE refatorar em passos pequenos com testes verdes, separar mudança estrutural de comportamental, e em código legado criar costura e testes de caracterização antes de mudar; EVITAR reescrita total de produto em uso. Ver [23](./23-refatoracao/INDICE.md), [24](./24-codigo-legado-e-costuras.md), [22](./22-code-smells.md).
16. DEVERIA dosar o design à complexidade real: promover de degrau por sintoma observável, nunca por antecipação; tratar métrica como indicador, não meta. Ver [26](./26-calibragem-do-design-ao-contexto.md), [25](./25-metricas-e-analise-estatica-de-codigo.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Fundamentos de design de código](./01-fundamentos-de-design-de-codigo.md) | Complexidade, ocultação de informação, módulos profundos, vazamento de abstração, tática x estratégica | Antes de decompor um sistema em módulos |
| 02 | [Coesão e acoplamento](./02-coesao-e-acoplamento.md) | Níveis de coesão e acoplamento, conascência, Deméter, acoplamento temporal, alocação de comportamento | Decidir onde um comportamento mora, avaliar dependência |
| 03 | [Legibilidade, nomes e funções](./03-legibilidade-nomes-e-funcoes.md) | Nomes, tamanho e abstração de funções, comando x consulta, guardas, comentários, estilo | Escrever ou revisar funções e nomes |
| 04 | [Abstração, duplicação e simplicidade](./04-abstracao-duplicacao-e-simplicidade.md) | DRY, regra de três, YAGNI, KISS, design simples, reversão de abstração errada | Duplicar ou extrair, adicionar flexibilidade |
| 05 | [Fundamentos de orientação a objetos](./05-fundamentos-de-orientacao-a-objetos.md) | Encapsulamento, responsabilidades, polimorfismo, composição x herança, objeto de caso especial | Escolher herança x composição, revisar classes anêmicas |
| 06 | [Princípios SOLID](./06-principios-solid/INDICE.md) | Cinco princípios, relação entre eles, fora de OO, críticas e excessos | Dividir módulos, pontos de extensão, substituibilidade |
| 07 | [Contratos, invariantes e modelagem com tipos](./07-contratos-invariantes-e-modelagem-com-tipos.md) | Pré/pós/invariantes, objetos sempre válidos, tipos de domínio, estados ilegais irrepresentáveis | Modelar tipo novo, decidir onde validar |
| 08 | [Paradigma funcional e imutabilidade](./08-paradigma-funcional-e-imutabilidade/INDICE.md) | Funções puras, imutabilidade, ordem superior, tipos soma, núcleo funcional e casca imperativa | Separar lógica de efeitos, tornar tipos imutáveis |
| 09 | [Injeção de dependência](./09-injecao-de-dependencia.md) | IoC x DIP x DI, raiz de composição, contêiner, ciclos de vida, antipadrões | Decidir como uma classe obtém colaboradores |
| 10 | [Padrões de projeto GoF](./10-padroes-de-projeto-gof/INDICE.md) | Catálogo dos 23, distinção entre parecidos, recursos de linguagem, instância única, refatoração para padrões | Aplicar ou revisar padrão, escolher entre parecidos |
| 11 | [Organização da lógica de negócio](./11-organizacao-da-logica-de-negocio.md) | Roteiro de transação, módulo de tabela, modelo de domínio, camada de serviço, migração gradual | Estruturar regras de negócio, regra espalhada |
| 12 | [Entidades e objetos de valor](./12-entidades-e-objetos-de-valor.md) | Identidade x valor, imutabilidade, igualdade, persistência de valores | Modelar conceito novo do domínio |
| 13 | [Agregados](./13-agregados.md) | Fronteira de consistência, raiz, agregados pequenos, referência por identidade, consistência eventual | Definir unidade de gravação, contenção e conflitos |
| 14 | [Serviços de domínio, fábricas e especificações](./14-servicos-de-dominio-fabricas-e-especificacoes.md) | Serviço de domínio, fábrica, especificação, política, duplo despacho | Regra sem dono natural, criação complexa |
| 15 | [Eventos de domínio no código](./15-eventos-de-dominio-no-codigo.md) | Registrar x despachar, momento do despacho, evento de domínio x integração | Efeito entre agregados, expor fato a outro contexto |
| 16 | [Serviços de aplicação e objetos de transferência](./16-servicos-de-aplicacao-e-objetos-de-transferencia.md) | Casos de uso, comando e consulta, DTO, modelos de entrada e saída, mapeamento | Código entre a borda e o domínio |
| 17 | [Mapeamento objeto-relacional no código](./17-padroes-de-mapeamento-objeto-relacional-no-codigo.md) | Registro ativo, mapeador de dados, gateways, mapa de identidade, carga tardia | Escolher como objetos são lidos e gravados |
| 18 | [Repository](./18-repository.md) | Coleção de agregados, um por raiz, interface no domínio, críticas ao genérico | Desenhar acesso a agregados |
| 19 | [Unidade de trabalho e fronteira transacional](./19-unidade-de-trabalho-e-fronteira-transacional.md) | Unidade de trabalho, demarcação, armadilhas declarativas, controle otimista | Quem abre e confirma a transação |
| 20 | [Modularização em pacotes](./20-modularizacao-em-pacotes.md) | REP/CCP/CRP, ADP/SDP/SAP, camada x funcionalidade x componente, ciclos | Estrutura de pacotes, ciclos, build lento |
| 21 | [Design de interfaces de módulos e bibliotecas](./21-design-de-interfaces-de-modulos-e-bibliotecas.md) | Superfície mínima, difícil de usar errado, compatibilidade, obsolescência, extensão | Criar ou alterar módulo com consumidores |
| 22 | [Code smells](./22-code-smells.md) | Catálogo por família, sintoma, causa, refatoração, exceções, priorização | Revisar código existente, decidir o que refatorar |
| 23 | [Refatoração](./23-refatoracao/INDICE.md) | Definição, passos seguros, quando, catálogos, ferramentas, mudança de grande porte, reescrever | Planejar reestruturação, escolher a refatoração |
| 24 | [Código legado e costuras](./24-codigo-legado-e-costuras.md) | Costuras, quebra de dependências, caracterização, broto e embrulho, pontos quentes | Alterar código sem testes |
| 25 | [Métricas e análise estática de código](./25-metricas-e-analise-estatica-de-codigo.md) | Ciclomática x cognitiva, pontos quentes, Goodhart, formatadores, portões de qualidade | Escolher métricas, limiares e portões |
| 26 | [Calibragem do design ao contexto](./26-calibragem-do-design-ao-contexto.md) | Custo das técnicas, degraus, excesso x falta, reversibilidade, estilo existente | Decidir quanto design aplicar |

## Ordem de leitura sugerida

- Código novo, módulo novo: 01, 02, 26, 04, 03; depois 06 e 20 ao dividir.
- Regras de negócio e domínio: 11, 26, 12, 13, 14, 07; depois 16, 18, 19 e 15 conforme a necessidade.
- Persistência e transação no código: 17, 18, 19, 13, 16.
- Revisão de código ou PR: 22, 03, 02, 04; 25 se houver relatório de análise estática.
- Mudar código existente sem testes: 24, 23, 22; antes, 02 e 09 para entender as dependências.
- Reestruturação ou débito: 22, 23, 25, 26, 20.
- Escolher herança, composição ou padrão: 05, 06, 10, 08, 04.
- Testabilidade e dependências: 09, 24, 02, 08.
- Biblioteca ou módulo com consumidores: 21, 20, 01, 07.
- Excesso de abstração ou camadas: 26, 04, 22, 10.

## Bibliografia essencial

Livros (a maioria só por página oficial, trecho ou resenha; ver ressalvas em cada tópico):

- Ousterhout, A Philosophy of Software Design. https://web.stanford.edu/~ouster/cgi-bin/book.php (01, 03, 21, 26)
- Fowler, Refactoring, 2ª ed. https://martinfowler.com/books/refactoring.html e trecho https://www.informit.com/articles/article.aspx?p=2952392 (22, 23)
- Fowler, Patterns of Enterprise Application Architecture (catálogo). https://martinfowler.com/eaaCatalog/ (11, 16, 17, 18, 19)
- Percival e Gregory, Architecture Patterns with Python (gratuito). https://www.cosmicpython.com/book/chapter_04_service_layer.html (11, 13, 15, 16, 17, 18, 19)
- Feathers, Working Effectively with Legacy Code. https://archive.org/details/working-effectively-with-legacy-code (24)
- Seemann e van Deursen, Dependency Injection Principles, Practices, and Patterns. https://www.manning.com/books/dependency-injection-principles-practices-patterns (09)
- Gamma et al., Design Patterns. https://www.informit.com/store/design-patterns-elements-of-reusable-object-oriented-9780201633610 (10)
- Evans, Domain-Driven Design (síntese do autor). https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf (12, 14)
- Kerievsky, Refactoring to Patterns. https://www.industriallogic.com/xp/refactoring/ (10, 23)
- Khononov, Balancing Coupling in Software Design. https://coupling.dev/ (02, 11, 26)
- Wlaschin, Domain Modeling Made Functional. https://pragprog.com/titles/swdddf/domain-modeling-made-functional/ (07, 08)
- Winters et al., Software Engineering at Google. https://abseil.io/resources/swe-book/html/ch01.html (21)
- Tornhill, Software Design X-Rays. https://pragprog.com/titles/atevol/software-design-x-rays/ (24, 25)

Artigos e papers:

- Parnas, On the Criteria To Be Used in Decomposing Systems into Modules. https://cse.sc.edu/~mgv/csce330f24/ParnasCriteria.pdf (01, 20)
- Brooks, No Silver Bullet. https://worrydream.com/refs/Brooks-NoSilverBullet.pdf (01)
- Moseley e Marks, Out of the Tar Pit. https://curtclifton.net/papers/MoseleyMarks06a.pdf (01, 08)
- Liskov e Wing, Behavioral Subtyping. https://www.cs.cmu.edu/~wing/publications/LiskovWing94.pdf (06)
- Martin, princípios OCP, LSP, ISP, DIP (1996). https://courses.cs.duke.edu/compsci307d/current/readings/ocp.pdf (06)
- Martin, Granularity e Stability de pacotes. https://staff.cs.utu.fi/~jounsmed/doos_06/material/Granularity.pdf e https://staff.cs.utu.fi/~jounsmed/doos_06/material/Stability.pdf (20)
- Vernon, Effective Aggregate Design. https://www.dddcommunity.org/wp-content/uploads/files/pdf_articles/Vernon_2011_1.pdf (12, 13)
- Evans e Fowler, Specifications. https://www.martinfowler.com/apsupp/spec.pdf (14, 18)
- Norvig, Design Patterns in Dynamic Languages. https://norvig.com/design-patterns/design-patterns.pdf (10)
- Bloch, How to Design a Good API and Why it Matters. https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/32713.pdf (21)
- Hughes, Why Functional Programming Matters. https://www.cs.kent.ac.uk/people/staff/dat/miranda/whyfp90.pdf (08)
- Wadler, The Expression Problem. https://homepages.inf.ed.ac.uk/wadler/papers/expression/expression.txt (08)
- Sonar, Cognitive Complexity. https://www.sonarsource.com/docs/CognitiveComplexity.pdf (25)
- Nagappan e Ball, Use of relative code churn measures. https://www.st.cs.uni-saarland.de/edu/recommendation-systems/papers/ICSE05Churn.pdf (25)

Blogs e artigos de referência:

- Fowler, Is Design Dead?. https://martinfowler.com/articles/designDead.html (04, 10, 26)
- Fowler, Inversion of Control Containers and the Dependency Injection pattern. https://martinfowler.com/articles/injection.html (09, 10)
- Fowler, Yagni. https://martinfowler.com/bliki/Yagni.html (04, 26)
- Fowler, Anemic Domain Model. https://martinfowler.com/bliki/AnemicDomainModel.html (05, 11, 14)
- Fowler, Parallel Change e Branch by Abstraction. https://martinfowler.com/bliki/ParallelChange.html (23)
- Metz, The Wrong Abstraction. https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction (04)
- Seemann, Composition Root. https://blog.ploeh.dk/2011/07/28/CompositionRoot/ (09)
- Seemann, Dependency rejection. https://blog.ploeh.dk/2017/02/02/dependency-rejection/ (08, 09)
- King, Parse, don't validate. https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/ (07)
- Martin, Single Responsibility Principle. https://blog.cleancoder.com/uncle-bob/2014/05/08/SingleReponsibilityPrinciple.html (06)
- North, CUPID. https://dannorth.net/blog/cupid-for-joyful-coding/ (06)
- Bogard, Vertical Slice Architecture. https://www.jimmybogard.com/vertical-slice-architecture/ (16)
- Understand Legacy Code, pontos-chave de Feathers. https://understandlegacycode.com/blog/key-points-of-working-effectively-with-legacy-code/ (24)
- Spolsky, Things You Should Never Do. https://www.joelonsoftware.com/2000/04/06/things-you-should-never-do-part-i/ (23)

Fontes completas por tópico: `_pesquisa/fontes/design-de-codigo.md`.
