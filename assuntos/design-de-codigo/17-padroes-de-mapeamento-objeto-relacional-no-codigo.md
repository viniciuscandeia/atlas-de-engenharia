---
assunto: "design-de-codigo"
topico: "padroes-de-mapeamento-objeto-relacional-no-codigo"
resumo: "Como ligar objetos a dados armazenados pelo lado do código: gateways, registro ativo, mapeador de dados, mapa de identidade, carga tardia, objeto de consulta, ignorância de persistência e como escolher conforme a complexidade da lógica."
quando_ler: "ao decidir como os objetos de domínio serão lidos e gravados no banco, ao escolher entre registro ativo e mapeador de dados, ou ao ver identidade duplicada, carga tardia imprevisível ou modelo de domínio moldado pelo esquema."
relacionados: [design-de-codigo/11-organizacao-da-logica-de-negocio, design-de-codigo/12-entidades-e-objetos-de-valor, design-de-codigo/13-agregados, design-de-codigo/14-servicos-de-dominio-fabricas-e-especificacoes, design-de-codigo/16-servicos-de-aplicacao-e-objetos-de-transferencia, design-de-codigo/18-repository, design-de-codigo/19-unidade-de-trabalho-e-fronteira-transacional, design-de-codigo/09-injecao-de-dependencia, design-de-codigo/26-calibragem-do-design-ao-contexto, banco-de-dados/11-acesso-a-dados-pela-aplicacao, banco-de-dados/03-modelagem-logica-e-normalizacao]
---
# Padrões de acesso a dados no código: registro ativo, mapeador de dados e gateways

## Conceitos

**O problema.** Objetos em memória e tabelas relacionais organizam a informação de modos diferentes. Esse descompasso (de impedância objeto-relacional) é uma força de design: ele não some com ferramenta, apenas muda de lugar. As diferenças que importam no código:

| Aspecto | Mundo de objetos | Mundo relacional | Consequência de design |
|---|---|---|---|
| Ligações | Referências em memória, coleções no lado "um" | Chave estrangeira no lado "muitos"; sem campo multivalorado | Estrutura invertida: o pedido tem itens, mas a linha do item guarda a chave do pedido |
| Identidade | Endereço em memória (`==`) e igualdade por valor | Chave primária; linhas duplicadas são corrupção | É preciso guardar a chave no objeto e garantir uma instância por linha |
| Herança e polimorfismo | Nativos | Inexistentes | Três estratégias de mapeamento, todas com custo (ver assunto banco de dados) |
| Dados e comportamento | Juntos na classe | Só dados | Onde fica o código que carrega e grava? |
| Navegação × conjunto | Seguir referências, um objeto por vez | Operações sobre conjuntos | Navegação ingênua gera muitas idas ao banco |
| Carga parcial | Um objeto tem todos os campos ou não existe | Projeção de colunas | Carregar tudo desperdiça; carregar parte cria objeto incompleto |
| Dono do esquema | Quem define as classes | Frequentemente outro grupo, com relatórios e outros consumidores | O esquema congela e trava refatoração do modelo |
| Dois esquemas | Modelo de objetos | Modelo de tabelas | Toda mudança precisa ser sincronizada nos dois lados |

**Dois eixos do mapeamento.** (1) *Estrutural*: como campos, referências, coleções e herança viram colunas e chaves. (2) *Comportamental*: quando e como objetos são carregados e gravados, como se evita ler a mesma linha duas vezes, como se sabe o que mudou e como se evita puxar um grafo enorme. Na prática, o eixo comportamental e a escolha arquitetural costumam ser a parte mais difícil. Esta nota trata sobretudo do arquitetural e do comportamental; o tratamento da transação e do rastreio de mudanças está em [Unit of Work](./19-unidade-de-trabalho-e-fronteira-transacional.md).

**Catálogo dos padrões desta nota.**

| Padrão | Uma frase |
|---|---|
| Gateway de tabela (Table Data Gateway) | Um objeto por tabela concentra todo o SQL de leitura e gravação; os métodos devolvem estruturas tabulares genéricas ou valores simples. Sem lógica de domínio. |
| Gateway de linha (Row Data Gateway) | Um objeto por linha, com campos iguais às colunas e métodos de inserir, atualizar e excluir. Sem lógica de domínio. Precisa de um objeto buscador separado. |
| Registro ativo (Active Record) | Gateway de linha com lógica de domínio: o próprio objeto de domínio sabe carregar e gravar a si mesmo. |
| Mapeador de dados (Data Mapper) | Camada separada que move dados entre objetos de domínio e o banco; o domínio não conhece o banco e o esquema não conhece o domínio. |
| Mapa de identidade (Identity Map) | Registro de tudo que já foi lido no escopo de uma operação, para garantir uma só instância por linha. |
| Carga tardia (Lazy Load) | Objeto ou campo que ainda não tem os dados, mas sabe obtê-los. Quatro variantes: inicialização tardia, proxy virtual, value holder, fantasma (ghost). |
| Objeto de consulta (Query Object) | Consulta representada como estrutura de objetos expressa em termos do modelo, não do esquema. |
| Campo de identidade, mapeamento de chave estrangeira | Técnicas estruturais para guardar a chave no objeto e trocar referências por chaves e vice-versa. |

**Registro ativo.** Aplica-se quando o domínio é simples e as classes correspondem quase 1:1 às tabelas. A vantagem é a economia de indireção: quem lê a classe vê dados, regras e persistência. As restrições que ele impõe ao modelo:

- A forma da classe segue a forma da tabela (uma classe por tabela, campos por coluna). O modelo não pode ser fatiado em classes menores livremente.
- A herança de domínio e padrões que dependem dela (estratégia, polimorfismo) esbarram na ausência de herança no banco.
- A lógica de domínio só é testável com banco ou com substitutos do acesso a dados embutidos no próprio objeto.
- A persistência fica misturada às regras: invariantes, validação e gravação convivem na mesma classe, e o código que usa o objeto passa a depender de métodos de I/O.
- Não há ponto único que controle identidade e rastreio de mudanças; sem estrutura adicional, duas leituras da mesma linha geram dois objetos.

À medida que a lógica cresce em direção a um modelo de domínio rico, a correspondência um-para-um falha e o registro ativo passa a atrapalhar. O limite é qualitativo; os sinais práticos estão em Decisões e Antipadrões.

**Mapeador de dados.** É a camada que isola por completo domínio e banco: o domínio não tem código de acesso nem conhece o esquema; o esquema desconhece os objetos. Os dois lados variam de forma independente. O que ele compra: modelo de domínio livre das restrições do esquema, testes de domínio sem banco, liberdade para usar herança, objetos de valor e agregados, e possibilidade de trocar a tecnologia de persistência sem tocar nas regras. O que ele custa: uma camada a mais; mapeamento a escrever e manter (à mão ou por ferramenta); dois esquemas a sincronizar; é o mais complexo dos padrões de mapeamento; e exige tratar identidade, carga e gravação de forma explícita. Para um domínio realmente rico, escrever o mapeador à mão costuma custar mais que adotar uma ferramenta de mapeamento objeto-relacional madura, mas nenhuma ferramenta elimina o trabalho de configurar e ajustar.

**Gateways.** São a escolha natural quando a lógica é simples (roteiro de transação, módulo de tabela): isolam o SQL da lógica, deixam o SQL localizável por quem precisa ajustá-lo e dispensam a camada de mapeamento. O gateway de tabela combina bem com conjuntos de registros genéricos. Com um modelo de domínio rico, o gateway costuma ser indireção demais ou de menos: mantém o domínio acoplado ao esquema e obriga a transformar campos do gateway em campos do objeto. Não use gateway como mecanismo primário de persistência de um modelo de domínio rico. Ele continua útil para encapsular tabelas ou serviços tratados como interface externa, mesmo em sistemas que usam mapeador.

**Mapa de identidade.** Sem ele, ler a mesma linha por dois caminhos produz dois objetos independentes; atualizar ambos e gravar faz uma gravação sobrescrever a outra e deixa o código com duas verdades sobre o mesmo dado. O mapa guarda, por tipo e chave, cada objeto lido; toda leitura consulta o mapa primeiro e só vai ao banco se não encontrar. Escopo correto: uma transação de negócio (uma requisição, um caso de uso, uma unidade de trabalho). Seu propósito primário é a correção da identidade; a economia de leituras é efeito colateral. Um mapa de vida longa e compartilhado entre operações vira cache com dados vencidos e problemas de concorrência: isso é decisão de cache (assunto 5), não de identidade. Consultas ainda vão ao banco; o resultado é que passa pelo mapa para devolver a instância já conhecida.

**Carga tardia.** Existe porque carregar um objeto com todas as suas referências pode puxar um grafo enorme. A carga tardia deixa um marcador no lugar e só busca os dados quando alguém segue o elo. Efeitos sobre o design:

- *Encapsulamento*: o objeto passa a ter I/O oculto dentro de um acesso a campo ou coleção; o chamador não vê onde o banco é tocado.
- *Fronteiras*: o grafo de objetos fica aberto para o banco por trás dos limites do modelo. Um objeto que escapa do escopo em que foi carregado pode falhar ou devolver dados incompletos ao ser navegado depois.
- *Previsibilidade*: o custo de uma função passa a depender de quais campos o chamador acessa; consultas surgem em laços, em serialização e em exibição. O padrão de falha típico (muitas consultas pequenas) é tratado no assunto de banco de dados.
- *Restrições ao modelo*: proxies e fantasmas exigem que as classes aceitem substituição e campos carregados sob demanda; objetos parcialmente carregados enfraquecem invariantes.
- *Política global*: configurar a carga por classe ou campo vale para todos os casos de uso, e sempre haverá casos em que a política escolhida é a errada.

Variantes: inicialização tardia (um valor especial como nulo indica "não carregado"; cada acesso verifica); proxy virtual (mesma interface do real, carrega no primeiro uso; cuidado com identidade e igualdade); value holder (objeto com um método de obtenção explícito; o I/O fica visível no tipo); fantasma (o próprio objeto real, mas vazio, que se preenche no primeiro uso). Das quatro, o value holder é a que não esconde o I/O.

**Objeto de consulta.** Substitui consultas escritas em termos de tabelas e colunas por objetos que expressam critérios em termos de classes e campos. Resolve: consultas ad hoc que não cabem em métodos de busca fixos; SQL duplicado em vários lugares; mudança de esquema que se espalha pelas consultas; autores de consulta que não conhecem o esquema. Limites: se o objeto de consulta expõe quase tudo do SQL, vira uma linguagem paralela sem ganho; critérios que exigem chamar comportamento do objeto não podem ser avaliados no banco. Consultas de leitura que não precisam de objetos de domínio podem ir direto ao banco (ver nota sobre leituras em Decisões). Atenção: buscas consultam o estado do banco, não o estado em memória; objetos criados ou alterados na operação em curso não aparecem em consultas feitas antes de gravar, por isso consultas devem vir no início da operação.

**Ignorância de persistência.** É o grau em que as classes de domínio são objetos comuns, focados no problema de negócio, sem código acrescentado por razão de infraestrutura. Teste prático: o módulo de domínio importa bibliotecas de acesso a dados ou de mapeamento? Se sim, há infraestrutura dentro do núcleo. É um espectro, não um binário. O ganho: domínio testável sem banco, evolução independente do esquema e da tecnologia, foco no negócio. O custo: mapeamento mantido à parte, mais código, mais indireção para quem não conhece o padrão, perda de atalhos da ferramenta, e restrições práticas (alguns recursos de carga tardia ou de rastreio de mudanças exigem concessões no modelo). O custo só compensa quando o domínio é complexo o bastante; em CRUD simples nem o modelo rico nem o isolamento se pagam.

**Modelo de domínio separado do modelo de persistência.** Há três posições, em ordem crescente de isolamento e custo:

1. *Uma só classe, com anotação ou herança de ferramenta*: o modelo depende do mecanismo de mapeamento. Barato; o domínio fica acoplado.
2. *Uma só classe, mapeamento externo*: o domínio fica puro e o mapeamento, em arquivo ou código à parte, referencia o domínio (a dependência aponta para o domínio). O melhor custo-benefício para domínios ricos.
3. *Duas classes (domínio e registro de persistência) mais tradutor*: isolamento máximo; campos duplicados, código de tradução e risco de divergência. Só quando o modelo limpo não pode ser mapeado diretamente, o esquema é imposto por terceiros ou o armazenamento é muito diferente do modelo.

Regra de partida: modele o domínio sem copiar o esquema e trate o esquema como forma de persistir os dados. Mas integre cada pedaço do modelo ao banco em iterações curtas; construir meses de domínio sem banco para persistir depois é arriscado, porque os problemas de desempenho e de mapeamento aparecem tarde.

## Regras

1. **DEVE** escolher o padrão de acesso a dados em conjunto com o padrão de organização da lógica de negócio (ver [organização da lógica](./11-organizacao-da-logica-de-negocio.md)), e fazê-lo cedo. Porque: a escolha afeta todo o design e é cara de refatorar.
2. **DEVE** escolher um único padrão como mecanismo primário de persistência do modelo. Porque: misturar registro ativo, gateways e mapeadores para o mesmo modelo produz código confuso.
3. **DEVE** isolar todo o SQL de acesso (em gateways, mapeadores, buscadores ou objetos de consulta), fora da lógica de domínio e da camada de apresentação. Porque: o SQL fica localizável para ajuste e as mudanças de esquema ficam localizadas.
4. **DEVERIA** usar registro ativo apenas quando o domínio é simples, a lógica é moderada e há correspondência próxima entre classes e tabelas. Porque: é a opção mais simples e a indireção extra não paga nesses casos.
5. **DEVE** migrar de registro ativo para mapeador de dados quando surgirem sinais de que o modelo precisa divergir do esquema (ver Decisões). Porque: persistir com o padrão errado trava a evolução do modelo e torna os testes lentos.
6. **DEVERIA** adotar mapeador de dados para modelo de domínio rico, preferindo uma ferramenta madura a escrever a camada à mão. Porque: a camada é complexa e a ferramenta já resolveu a maior parte; mas a ferramenta não dispensa conhecer o banco.
7. **EVITAR** gateway de linha ou de tabela como mecanismo primário de um modelo de domínio rico. Porque: mantém o domínio acoplado ao esquema e exige transformação entre os campos do gateway e os do objeto.
8. **DEVE** manter lógica de domínio fora de gateways. Porque: um gateway com regras vira registro ativo informal, sem as garantias de nenhum dos dois.
9. **DEVE** garantir uma única instância por linha dentro do escopo de uma operação, com mapa de identidade ou equivalente. Porque: duas instâncias da mesma linha geram gravações sobrescrevendo uma à outra e leituras inconsistentes.
10. **DEVE** limitar o escopo do mapa de identidade à operação (requisição, caso de uso, unidade de trabalho). Porque: mapa de vida longa serve dados vencidos e mistura identidade com cache.
11. **EVITAR** tratar o mapa de identidade como cache. Porque: cache tem política de invalidação e consistência própria; o mapa existe para correção.
12. **DEVE** definir a fronteira de carga pelo agregado: carregar o agregado inteiro de uma vez e referenciar outros agregados por identificador (ver [agregados](./13-agregados.md)). Porque: elimina a necessidade de navegar entre agregados e torna o custo de carga previsível.
13. **EVITAR** carga tardia por padrão em coleções e referências do modelo de domínio. Porque: esconde I/O, abre o grafo para o banco e torna o custo dependente de quem acessa.
14. **DEVERIA** reservar carga tardia para campos grandes ou raramente usados e preferir a variante que torna o I/O visível (value holder ou método de obtenção explícito). Porque: o chamador vê onde o banco é tocado.
15. **DEVE** garantir que nenhum objeto com carga tardia seja navegado fora do escopo em que foi carregado (serialização, camada de apresentação, outra thread). Porque: o acesso falha ou devolve dado incompleto, e o erro aparece longe da causa.
16. **DEVERIA** carregar por caso de uso: consultas específicas que trazem exatamente os dados necessários, em vez de uma política de carga global por classe. Porque: o custo certo varia por caso de uso e uma política única sempre erra em algum.
17. **DEVERIA** usar objeto de consulta quando houver filtros dinâmicos ou muitos parâmetros opcionais; usar métodos de busca nomeados quando as consultas forem poucas e fixas. Porque: o objeto de consulta evita explosão de métodos e SQL duplicado, mas acrescenta uma linguagem a manter.
18. **DEVERIA** servir leituras que não precisam de comportamento de domínio (listagens, relatórios, telas) por consultas diretas ao banco que devolvam objetos de transferência, fora do modelo de domínio. Porque: a leitura é o caso simples do problema; passar pelo modelo rico custa mapeamento e carga sem benefício (ver [serviços de aplicação e objetos de transferência](./16-servicos-de-aplicacao-e-objetos-de-transferencia.md)).
19. **DEVERIA** manter no mapeador (ou no mapeamento) a informação puramente de persistência: chave substituta, versão para concorrência otimista, marcador de linha nova. Exceção: a versão pode ser campo somente leitura da raiz quando precisa ir ao cliente e voltar ([19](./19-unidade-de-trabalho-e-fronteira-transacional.md)). Nos dois casos, só a gravação condicionada a incrementa ([13](./13-agregados.md)). Porque: são dados de implementação, não conceitos de negócio (ver [concorrência e estado](../concorrencia-e-estado/)).
20. **DEVERIA** começar com uma classe por tabela e uma tabela por hierarquia, e só complicar o mapeamento quando medições mostrarem problema. Porque: é o mapeamento mais simples e evolui por refatoração; detalhes de herança em tabelas estão no assunto [banco de dados](../banco-de-dados/INDICE.md).
21. **EVITAR** deixar o esquema ditar o modelo de domínio e **EVITAR** o oposto sem integrar com o banco em iterações curtas. Porque: modelo copiado do esquema vira modelo anêmico acoplado; modelo construído por meses sem banco esconde problemas de mapeamento e desempenho.
22. **DEVE** testar o mapeamento contra o banco real (ou equivalente fiel) para cada tipo mapeado, e testar o domínio sem banco quando houver mapeador. Porque: o mapeamento é onde o descompasso se manifesta; o domínio isolado é o ganho do mapeador.
23. **EVITAR** depender de ordem arbitrária de coleções na persistência. Porque: manter ordem arbitrária em tabela é difícil; prefira conjuntos ou ordene por regra explícita na consulta.
24. **DEVERIA** definir a dependência do mapeamento em direção ao domínio (o mapeamento conhece o domínio, nunca o contrário) quando o domínio for rico. Porque: é a inversão de dependência aplicada ao mapeamento (ver [injeção de dependência](./09-injecao-de-dependencia.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Lógica em roteiros de transação, poucas regras, esquema próprio | Gateways (linha ou tabela); SQL isolado, sem lógica de domínio | Se as regras começam a se repetir entre roteiros, mover para registro ativo |
| Lógica organizada por tabela, uso de conjuntos de registros | Gateway de tabela com estrutura tabular genérica | Se precisar de objetos com comportamento, subir para modelo de domínio |
| Modelo de domínio simples, classes quase 1:1 com tabelas, lógica moderada | Registro ativo | Se houver sinal de divergência (abaixo), mapeador de dados |
| Modelo de domínio rico: herança, objetos de valor, agregados, invariantes entre objetos | Mapeador de dados (ferramenta madura) com mapeamento externo ao domínio | Se não houver necessidade real de domínio rico, manter registro ativo |
| Esquema legado ou controlado por terceiros, lógica simples | Gateways que espelham o esquema, com a lógica por cima | Lógica complexa: modelo de domínio construído aos poucos com mapeadores |
| Esquema legado ou controlado por terceiros, lógica complexa | Mapeador de dados; considerar modelo de persistência separado com tradutor se o esquema for hostil | Não distorcer o modelo de domínio para o esquema |
| O mesmo registro pode ser lido por caminhos diferentes na mesma operação | Mapa de identidade no escopo da operação | Se cada operação lê cada linha uma única vez e não grava, pode ser dispensado |
| Operações que escrevem vários objetos | Mapa de identidade junto com unidade de trabalho | Para leitura pura, mapa de identidade opcional |
| Filtros dinâmicos, muitos critérios opcionais | Objeto de consulta (ou especificação, ver [serviços de domínio, fábricas e especificações](./14-servicos-de-dominio-fabricas-e-especificacoes.md)) | Poucas consultas fixas: métodos de busca nomeados |
| Leitura para tela ou relatório, sem regra de domínio | Consulta direta a objeto de transferência | Se a leitura precisa aplicar regra de domínio, carregar o agregado |
| Campo grande ou raramente usado | Carga tardia explícita (value holder ou método de obtenção) | Campo pequeno: carregar junto |
| Referência a outro agregado | Guardar apenas o identificador e carregar por caso de uso | Mesmo agregado: carregar junto, sem carga tardia |
| Domínio limpo não pode ser mapeado diretamente | Modelo de persistência separado, com tradutor | Mapeamento externo à classe de domínio |
| Muitas classes sem comportamento, CRUD sobre tabelas | Registro ativo ou gateway; não pagar por isolamento | Domínio rico real: mapeador |

**Sinais de que o registro ativo atrapalha** (qualquer dois justificam migrar):

- Classe de domínio precisa ser dividida em duas ou mais classes por tabela ou a mesma tabela alimenta várias classes.
- Regra de domínio precisa de polimorfismo ou estratégia e a hierarquia não cabe nas tabelas.
- Teste de uma regra exige banco, ou o objeto precisa de um substituto do acesso a dados embutido nele.
- Mudar o modelo obriga a mudar o esquema (e vice-versa) sem necessidade de negócio.
- Invariantes envolvem vários objetos que são gravados por caminhos diferentes.
- Os campos da classe espelham colunas que o domínio não usa (chaves, versões, auditoria) ou existem colunas de tipo para simular herança.

> Nota (posição minoritária): parte dos autores sustenta que o descompasso objeto-relacional não tem boa solução e que a saída honesta é escolher um lado: abandonar objetos ricos (modelo centrado no banco, consultas relacionais diretas) ou abandonar o banco relacional. A posição dominante, adotada aqui, é que a ferramenta de mapeamento é melhor que a alternativa feita em casa na maioria dos casos, desde que se conheça o banco, se use SQL direto quando o mapeamento não bastar e se evite o modelo de domínio rico onde ele não paga. Há também quem aceite as anotações da ferramenta nas classes de domínio por pragmatismo ("praticidade vence pureza"); é defensável em domínio moderado, mas é a posição 1 da seção de modelos separados, com seu acoplamento.

## Checklist

**Ao planejar**

- [ ] O padrão de organização da lógica (roteiro, módulo de tabela, modelo de domínio) está decidido e o padrão de acesso combina com ele.
- [ ] Está definido quem é dono do esquema e se ele pode evoluir com o modelo.
- [ ] Foi decidido se o domínio será isolado do mapeamento e em que grau (posição 1, 2 ou 3).
- [ ] Os limites de carga estão definidos por agregado; referências entre agregados são por identificador.
- [ ] Há política de leituras: o que passa pelo modelo e o que vai direto ao banco.
- [ ] O escopo do mapa de identidade está fixado (por operação) e está ligado à unidade de trabalho.
- [ ] Está definido onde ficam chave substituta, versão e outras informações só de persistência.
- [ ] A integração do modelo com o banco ocorre em iterações curtas, não no fim.
- [ ] Existe plano de testes: domínio sem banco, mapeamento com banco.

**Ao revisar**

- [ ] Todo SQL está atrás de gateway, mapeador, buscador ou objeto de consulta.
- [ ] Nenhum gateway contém regra de domínio.
- [ ] Um único padrão persiste o modelo (sem mistura de registro ativo e mapeador para as mesmas classes).
- [ ] O módulo de domínio não importa biblioteca de acesso a dados quando a decisão foi isolá-lo.
- [ ] Não há duas instâncias da mesma linha na mesma operação; igualdade de entidades é por identidade.
- [ ] Nenhum objeto com carga tardia é navegado fora do escopo em que foi carregado.
- [ ] Acessos a campo ou coleção não disparam I/O não previsto; consultas em laço foram eliminadas.
- [ ] Consultas dinâmicas usam objeto de consulta e não montam SQL por concatenação de texto com valores externos.
- [ ] Buscas que dependem de estado em memória foram feitas antes de alterar os objetos ou o resultado foi reconciliado.
- [ ] Leituras de tela e relatório não carregam agregados inteiros sem necessidade.
- [ ] O mapeamento tem teste contra o banco para cada tipo, incluindo coleções e herança.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Domínio rico (herança, estratégias) construído sobre registro ativo; classes divididas à força para caber nas tabelas | Migrar para mapeador de dados; separar o mapeamento do modelo |
| Testes de regra de negócio que precisam de banco ou de simulação do próprio objeto | Isolar domínio com mapeador; testar regras com objetos em memória |
| Gateway de linha com métodos de regra de negócio e usado como modelo de domínio | Decidir: registro ativo assumido (domínio simples) ou domínio separado com mapeador |
| Mesmo agregado carregado duas vezes na mesma operação e atualizações perdidas | Mapa de identidade no escopo da operação; unidade de trabalho |
| Mapa de identidade global e permanente com dados vencidos | Restringir à operação; se for cache, tratar como cache com invalidação |
| Falha ou dado vazio ao navegar um objeto fora da operação em que foi carregado | Carregar o necessário antes de sair do escopo; devolver objetos de transferência |
| Tela lenta porque acessar uma propriedade dispara consulta para cada item | Carregar por caso de uso com consulta específica; evitar carga tardia implícita (ver [banco de dados: acesso pela aplicação](../banco-de-dados/11-acesso-a-dados-pela-aplicacao.md)) |
| Todo o grafo carregado a cada leitura porque tudo está ligado | Quebrar em agregados; referências por identificador |
| Política global de carga tardia ajustada a cada reclamação de desempenho | Carga por caso de uso; fronteiras por agregado |
| Classes de domínio com campos só de persistência (versão, chave, marcador de nova) visíveis a todos | Mover para o mapeador ou deixar com visibilidade restrita à persistência; a versão pode ficar como campo somente leitura da raiz se o cliente precisa devolvê-la |
| Modelo de domínio idêntico ao esquema, sem comportamento, e lógica nos serviços | Se o domínio é simples, assumir gateways ou registro ativo; senão, enriquecer o modelo |
| Camada de mapeamento escrita à mão e crescendo (cache, carga, herança, concorrência) | Avaliar ferramenta madura; limitar o que se escreve à mão |
| Mapeamento ou ferramenta usados para esconder o banco e ninguém sabe SQL | Treinar no banco relacional; manter saída para SQL direto onde o mapeamento não serve |
| Dois modelos (domínio e persistência) com tradutor sem necessidade real | Voltar ao mapeamento externo da mesma classe |
| Domínio construído por meses sem tocar o banco | Integrar por iteração; validar mapeamento e desempenho cedo |
| Objeto de consulta que reimplementa o SQL inteiro | Limitar a expressividade ou usar consulta direta para leitura |
| Mistura de registro ativo, gateways e mapeadores para o mesmo modelo | Escolher um mecanismo primário; gateways só para externos |

## Exemplo agnóstico

Mesmo domínio ("pedido com itens") nas três formas, em pseudocódigo.

**Esquema neutro**
```
tabela pedido(id PK, cliente_id, status, versao)
tabela item_pedido(id PK, pedido_id FK->pedido, produto_id, quantidade, preco)
```

**1. Gateway de tabela (lógica em roteiros)**
```
classe PedidoGateway:
    buscarPorId(id)        -> linha  // linha = estrutura tabular genérica
    buscarPorCliente(cid)  -> lista de linhas
    inserir(cliente_id, status) -> id
    atualizarStatus(id, status)

roteiro fecharPedido(id):
    p = pedidoGateway.buscarPorId(id)
    se p.status != "ABERTO": erro
    pedidoGateway.atualizarStatus(id, "FECHADO")
```

**2. Registro ativo (domínio simples, classe ≈ tabela)**
```
classe Pedido:                       // campos = colunas
    id, cliente_id, status
    estático buscar(id) -> Pedido    // SQL aqui dentro
    salvar()                         // SQL aqui dentro
    fechar():                        // regra de domínio + persistência
        se status != "ABERTO": erro
        status = "FECHADO"
        salvar()
```

**3. Mapeador de dados (domínio rico; domínio sem conhecer o banco)**
```
// domínio: nenhuma importação de acesso a dados
classe Pedido:
    id, cliente_id, status, itens: lista de ItemPedido
    fechar():
        se status != ABERTO ou itens.vazio(): erro
        status = FECHADO

// camada de mapeamento: conhece o domínio e o esquema
classe PedidoMapper:
    ler(id, escopo):
        se escopo.mapaIdentidade.tem(Pedido, id): retorne escopo.mapaIdentidade.obter(Pedido, id)
        linha  = consultar("select ... from pedido where id = :id", id)
        itens  = consultar("select ... from item_pedido where pedido_id = :id", id)
        p = novo Pedido(linha.id, linha.cliente_id, status(linha.status),
                        [novo ItemPedido(i.produto_id, i.quantidade, i.preco) para i em itens])
        escopo.mapaIdentidade.registrar(Pedido, id, p)   // registra antes de resolver elos
        escopo.versoes[p] = linha.versao                 // informação só de persistência
        retorne p

    gravar(p, escopo):
        versaoLida = escopo.versoes[p]
        atualizar pedido set status = :s, versao = versao + 1
                  onde id = :id e versao = :versaoLida   // concorrência otimista
        se linhasAfetadas == 0: erro de conflito
        escopo.versoes[p] = versaoLida + 1              // permite nova gravação no mesmo escopo
        sincronizar item_pedido com p.itens             // inclui/remove itens da coleção
```

**Mapa de identidade na operação**
```
operação processar(id):
    escopo = novoEscopo()
    a = pedidoMapper.ler(id, escopo)
    b = pedidoMapper.ler(id, escopo)
    afirmar a é b                  // mesma instância, uma só verdade
```

**Carga tardia explícita só para campo pesado**
```
classe Produto:
    id, nome
    foto: ValueHolder<bytes>       // I/O visível no tipo
    obterFoto() -> foto.valor()    // primeira chamada dispara a leitura

// referência entre agregados: por identificador, sem carga tardia
classe Pedido:
    cliente_id                     // não "cliente: Cliente"
```

**Objeto de consulta (critérios em termos do modelo)**
```
q = consultaDe(Pedido)
q.onde(campo(status).igual(ABERTO))
q.e(campo(cliente_id).em(ids))
q.ordenarPor(campo(criado_em).desc())
pedidos = pedidoMapper.executar(q, escopo)

// leitura de tela: sem domínio, direto
linhas = consultar("select p.id, p.status, count(i.id) total
                    from pedido p left join item_pedido i on i.pedido_id = p.id
                    where p.cliente_id = :c group by p.id, p.status", c)
retorne linhas.mapear(ResumoPedidoDto)
```

## Referências

**Livros**

- Martin Fowler, *Patterns of Enterprise Application Architecture*, cap. 3 (Mapping to Relational Databases) e cap. 10 (Data Source Architectural Patterns) — https://ptgmedia.pearsoncmg.com/images/0321127420/samplechapter/fowlerch03.pdf (capítulo de amostra aberto) — embasa: escolha entre gateways, registro ativo e mapeador conforme a lógica de domínio, problema comportamental, mapa de identidade, carga tardia, campo de identidade, mapeamento de chave estrangeira, construção do modelo antes do banco com iterações curtas, não misturar padrões.
- Martin Fowler, *Patterns of Enterprise Application Architecture*, cap. 10 (trecho publicado) — https://informit.com/articles/article.aspx?p=30661 — embasa: limites do registro ativo, quando gateways não servem a um modelo de domínio, mapeador como isolamento completo, gateway para interfaces externas.
- Harry Percival e Bob Gregory, *Architecture Patterns with Python* (publicado abertamente online), caps. 1 e 2 — https://www.cosmicpython.com/book/chapter_02_repository.html e https://www.cosmicpython.com/book/chapter_01_domain_model.html — embasa: inversão de dependência no mapeamento, ignorância de persistência, custos e benefícios do mapeamento externo, retorno do isolamento condicionado à complexidade do domínio.
- Jimmy Nilsson, *Applying Domain-Driven Design and Patterns*, cap. 6 (Preparing for Infrastructure; trecho aberto) — https://www.infoq.com/articles/Nilsson-Domain-Driven-Design — embasa: definição de ignorância de persistência e teste prático da dependência do domínio em bibliotecas de infraestrutura.

**Artigos/papers**

- Ted Neward, *The Vietnam of Computer Science* (2006) — https://www.odbms.org/wp-content/uploads/2013/11/031.01-Neward-The-Vietnam-of-Computer-Science-June-2006.pdf — embasa: lista dos problemas do descompasso (herança, associações, identidade, esquema de dois lados, propriedade do esquema, objeto parcial e paradoxo do momento de carga, linguagens de consulta).
- Scott W. Ambler, *Mapping Objects to Relational Databases: O/R Mapping In Detail* — http://agiledata.org/essays/mappingObjects.html — embasa: informação de sombra (chaves e marcadores de concorrência), estratégias de herança, mapeamento de relacionamentos, regras de partida (uma classe por tabela, uma tabela por hierarquia), esquema como restrição e não como determinante.

**Blogs**

- Martin Fowler, *OrmHate* — https://martinfowler.com/bliki/OrmHate.html — embasa: por que a ferramenta de mapeamento costuma superar a solução caseira, limites de 80 a 90%, leitura por consulta direta e CQRS, SQL como saída, opções para evitar o descompasso.
- Jeff Atwood, *Object-Relational Mapping is the Vietnam of Computer Science* — https://blog.codinghorror.com/object-relational-mapping-is-the-vietnam-of-computer-science/ — embasa: posição minoritária de escolher um lado e a lista de opções de Neward.

**Sites/guias de referência**

- Catálogo de padrões de Fowler: Active Record — https://martinfowler.com/eaaCatalog/activeRecord.html — embasa: definição do registro ativo.
- Data Mapper — https://martinfowler.com/eaaCatalog/dataMapper.html — embasa: isolamento mútuo entre objetos e banco.
- Identity Map — https://martinfowler.com/eaaCatalog/identityMap.html — embasa: problema da dupla carga e escopo por transação de negócio.
- Lazy Load — https://martinfowler.com/eaaCatalog/lazyLoad.html — embasa: as quatro variantes.
- Table Data Gateway — https://martinfowler.com/eaaCatalog/tableDataGateway.html — embasa: gateway de tabela.
- Row Data Gateway — https://martinfowler.com/eaaCatalog/rowDataGateway.html — embasa: gateway de linha.
- Query Object — https://martinfowler.com/eaaCatalog/queryObject.html — embasa: objeto de consulta e seus benefícios.
