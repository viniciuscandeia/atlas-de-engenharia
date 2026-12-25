---
assunto: arquitetura-de-clientes
topico: modularizacao-da-aplicacao-cliente
resumo: "Como dividir uma base de código de cliente em camadas e módulos por funcionalidade, com interface pública mínima, dependências verificáveis, injeção de dependências e código compartilhado sob custo controlado."
quando_ler: "ao estruturar uma aplicação cliente nova, ao dividir uma base que cresceu em módulos, ao definir regras de dependência para vários times ou ao decidir compartilhar código entre plataformas"
relacionados: [arquitetura-de-clientes/01-fundamentos-de-arquitetura-de-clientes, arquitetura-de-clientes/02-componentizacao-e-composicao-de-interface, arquitetura-de-clientes/03-sistemas-de-design-e-bibliotecas-de-componentes, arquitetura-de-clientes/05-composicao-de-front-ends-independentes, arquitetura-de-clientes/06-gerencia-de-estado-no-cliente, arquitetura-de-clientes/12-fronteira-entre-cliente-e-back-end, arquitetura-de-clientes/16-build-empacotamento-e-compatibilidade-de-plataformas, arquitetura-de-clientes/21-arquiteturas-de-clientes-moveis, arquitetura-de-clientes/25-antipadroes-e-criterios-de-escolha-em-clientes, arquitetura-e-estilos]
---
# Modularização e estrutura da aplicação cliente

## Conceitos

**Modularização** é organizar a base de código em partes fracamente acopladas e autocontidas, cada uma com propósito claro. Dividir um problema grande em subproblemas menores reduz a complexidade de projetar e manter o sistema. O ganho só existe se a divisão for imposta por mecanismo (visibilidade, ferramenta de build, verificação automática), não por convenção de pasta.

**Camadas do cliente.** O modelo de três camadas é o ponto de partida:

- **Apresentação**: comportamento de interface, renderização, estado de tela.
- **Domínio**: validações, cálculos, regras de negócio.
- **Acesso a dados**: persistência local e serviços remotos, convertendo formatos externos em tipos de domínio.

A dependência aponta para o domínio: apresentação → domínio ← dados. O domínio define os modelos e o contrato do repositório; os dados implementam esse contrato. Cliente sem camada de domínio põe modelos e contrato na API pública do módulo de dados, e a apresentação depende dela. Camadas são lógicas, não camadas físicas de implantação, e não definem sequência de construção nem organização de times. Camadas adicionais (serviço de aplicação, modelo de apresentação) não quebram o modelo. Sobre os estilos em si (em camadas, hexagonal, fatias verticais) e sobre MVC, MVP e MVVM, ver [arquitetura-e-estilos](../arquitetura-e-estilos/); este tópico trata só da aplicação deles à estrutura de um cliente.

**Fatia vertical (módulo por funcionalidade).** Em vez de usar as camadas como agrupamento de topo (todas as telas juntas, todos os repositórios juntos), o topo é dividido por domínio ou funcionalidade, e cada módulo é internamente em camadas. Funcionalidade é uma parte isolada do comportamento do produto, geralmente uma tela ou um fluxo curto (cadastro, pagamento). Estruturas "por tipo técnico" (pastas de componentes, de estado, de modelos) servem a bases pequenas e viram problema quando muitos times mexem no mesmo código.

**Tipos de módulo** recorrentes:

| Tipo | Conteúdo | Pode depender de |
|---|---|---|
| Aplicação (entrada) | Raiz, navegação de topo, composição final, ligação de implementações | Funcionalidades, núcleo |
| Funcionalidade | Interface, estado de tela, lógica de apresentação de um fluxo | Domínio (ou a API pública de dados, se não houver domínio), núcleo |
| Domínio (opcional) | Modelos, contrato do repositório, regras de negócio | Núcleo mínimo |
| Dados (por domínio) | Implementação do repositório como API pública, fontes de dados escondidas | Domínio, núcleo |
| Núcleo/comum | Biblioteca de interface, rede, análise de uso, utilitários | Outros módulos de núcleo mínimos |
| Teste | Dados e utilitários de teste compartilhados, testes de integração | Conforme necessário |

**Módulo de abstração e módulo de implementação.** Contrato (interfaces e modelos) fica em um módulo; implementações dependem do contrato; quem consome depende só do contrato. A ligação ocorre por injeção de dependências, tipicamente no módulo de aplicação.

**Regra de dependência.** Dependências de código-fonte apontam só para dentro (para o que muda menos). O inverso se resolve por inversão de dependência: o código interno define a interface, o externo a implementa. Frameworks, armazenamento e rede são detalhes de borda.

**Quanta lógica de domínio no cliente.** A camada de domínio é opcional no cliente: existe para encapsular lógica complexa ou lógica simples reutilizada por várias telas. A fronteira com o servidor (o que o servidor decide, o que o cliente replica por latência ou modo offline) está em [fronteira entre cliente e back-end](./12-fronteira-entre-cliente-e-back-end.md). Aqui vale o critério estrutural: toda regra que o cliente precisa executar mora em código sem dependência de interface, para ser testada sem tela e movida para outro lugar (outra plataforma, servidor) se preciso.

## Regras

1. **DEVE** separar código de interface de código sem interface (estado, regras, acesso a dados) antes de qualquer outra divisão. Porque: é a divisão que mais barateia teste e reuso, e é pré-requisito das demais.
2. **DEVE** manter a dependência entre camadas em um sentido só: apresentação → domínio ← dados, com os dados implementando o contrato que o domínio define. Domínio nunca importa apresentação nem dados. Porque: domínio sem dependência de interface é testável sem tela e reaproveitável.
3. **DEVE** manter o código de domínio livre de tipos de interface, de rede e de armazenamento. Porque: tipos de borda vazando para dentro forçam mudanças em cascata quando o formato externo muda.
4. **DEVE** converter formatos externos em tipos de domínio em um único ponto (camada anticorrupção no acesso a dados). Porque: mudança no formato remoto passa a tocar um só arquivo.
5. **DEVE** organizar módulos de topo por funcionalidade/domínio, com camadas dentro de cada módulo, assim que mais de um time contribuir ou a base passar de um tamanho que um time único compreenda. Porque: autonomia, propriedade clara e menos colisão em revisão.
6. **DEVE** expor uma interface pública mínima por módulo (ponto de entrada único) e esconder todo o resto com visibilidade do módulo. Porque: o que não é exposto não pode ser acoplado.
7. **DEVE** impor regras de dependência por ferramenta (lint, grafo de dependências, metadados de visibilidade) e falhar a integração contínua em violação. Porque: regra só documentada é erodida por prazo.
8. **DEVE** proibir ciclos entre módulos. Quando dois módulos precisam se falar, usar um terceiro que medeia (em geral o dono da navegação) ou um módulo de abstração. Porque: ciclos impedem compilação independente e revelam fronteira errada.
9. **DEVE** proibir dependência direta entre módulos de funcionalidade. Comunicação via módulo de aplicação, navegação por identificadores ou contrato em módulo de abstração. Porque: dependência lateral reconstrói o monólito.
10. **DEVE** trocar entre módulos identificadores simples, não objetos de domínio, e carregar o recurso na camada de dados do receptor. Porque: mantém baixo acoplamento e uma única fonte de verdade.
11. **DEVE** fazer o módulo de funcionalidade declarar o que precisa (interfaces) e receber as implementações de fora, na raiz de composição. Porque: permite trocar implementações em teste, em variantes de produto e por plataforma.
12. **DEVE** manter a raiz de composição (onde as dependências são construídas e ligadas) no módulo de aplicação, e só ali. Porque: construção espalhada cria dependências ocultas; localizadores globais de serviço escondem o grafo real.
13. **DEVERIA** preferir injeção por construtor, com dependências obrigatórias explícitas. Porque: torna o grafo legível e os testes triviais (basta passar um dublê).
14. **DEVERIA** dar a cada módulo um dono (time) e registrar em arquivo de propriedade, com revisão obrigatória do dono. Porque: módulo sem dono vira depósito.
15. **DEVERIA** separar código de "cola" (composição, navegação de topo), que muda pouco, do código de funcionalidade, e exigir revisão adicional na cola. Porque: pequenas mudanças na cola afetam todos os times.
16. **DEVERIA** manter núcleo/comum pequeno e sem regra de negócio de funcionalidade; qualquer utilitário só vira comum quando dois consumidores reais o usam. Porque: o "comum" cresce até virar o novo monólito que todo módulo importa e que invalida cache de build a cada mudança.
17. **DEVERIA** separar contrato e implementação em módulos distintos quando houver múltiplas implementações plausíveis, equipes independentes, vários apps compartilhando capacidade ou base grande. Porque: mudança na implementação não recompila quem usa só o contrato.
18. **DEVERIA** centralizar configuração de build (versões de dependências, regras compartilhadas) em um ponto. Porque: cada módulo novo é overhead de configuração e divergência de versão é fonte de erro.
19. **DEVERIA** preferir módulos de linguagem pura a módulos amarrados à plataforma quando não precisam de recursos nativos. Porque: custam menos build e são portáveis.
20. **DEVERIA** compartilhar entre plataformas primeiro módulos isolados (rede, armazenamento, regras de domínio), depois lógica de apresentação, e só então interface, avançando por etapas. Porque: o retorno é maior e o risco menor nas camadas sem interface.
21. **DEVERIA** consolidar módulos quando o overhead de build e boilerplate superar o ganho de autonomia. Porque: granularidade fina demais é custo sem retorno.
22. **EVITAR** módulos grandes demais (por exemplo, todos os dados em um módulo quando a base já é grande). Porque: viram outro monólito e perdem os benefícios.
23. **EVITAR** modularizar base pequena que não vai crescer. Porque: o ganho de escalabilidade e compilação não se aplica e o overhead permanece.
24. **EVITAR** reexportar dependências transitivas de um módulo. Porque: vaza detalhes, amplia o que precisa recompilar e cria acoplamento invisível.
25. **EVITAR** repositórios, camadas de serviço ou casos de uso que apenas repassam chamadas, impostos por regra rígida. Porque: cerimônia sem benefício; adicione a camada quando houver lógica a encapsular.
26. **EVITAR** organizar times por camada (um time de interface, outro de dados). Porque: toda funcionalidade passa a exigir coordenação entre times; organizar por funcionalidade.
27. **EVITAR** compartilhar interface entre plataformas por padrão quando o produto exige comportamento nativo de cada uma. Porque: o custo de adaptar costuma superar a economia.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Base pequena, um time, sem previsão de crescimento | Estrutura única com camadas por pastas e visibilidade por convenção forte | Modularize por funcionalidade |
| Mais de um time ou base que um time não comporta | Módulos por funcionalidade com camadas internas e regras verificadas | Mantenha pastas por funcionalidade dentro de um módulo só |
| Módulos precisam trocar dados ou eventos | Navegação por identificadores e módulo mediador; ou dados em módulo compartilhado | Nunca ciclo nem dependência lateral |
| Lógica é complexa ou repetida entre telas | Camada de domínio com casos de uso pequenos | Telas chamam dados diretamente |
| Existem várias implementações possíveis ou testes com dublês | Módulo de contrato + módulos de implementação + injeção | Dependa da implementação concreta |
| Impor que apresentação nunca acesse dados direto | Só se houver lógica transversal (por exemplo registro de uso) a não contornar | Acesso direto permitido, casos de uso sob demanda |
| Funcionalidade deve ser opcional, entregue sob demanda ou variar por produto | Módulo separado de funcionalidade, sem dependência lateral, ligado na raiz de composição | Mantenha no módulo principal |
| Compilação lenta em base grande | Módulos pequenos, contratos separados, dependências não transitivas, cache e build incremental | Antes de modularizar, meça onde o tempo vai |
| Mais de uma plataforma de cliente com regras comuns | Compartilhe regras de domínio e acesso a dados em módulo portável, interface nativa | Duplique até que a divergência dói |
| Cliente web que compartilha regras com servidor | Domínio em módulo puro, sem tipos de interface, consumível por ambos | Mantenha as regras só no servidor e valide no cliente por contrato |
| Dúvida se um módulo deve existir | Dois módulos que se conhecem demais devem ser um; duas partes que quase não interagem devem ser dois | Reavalie a fronteira |

> Nota (posição minoritária): parte dos autores observa que trocar a implementação de acesso a dados raramente acontece na prática e que abstrações criadas por esse motivo são cerimônia. A posição dominante mantém a inversão por testabilidade, variantes e tempo de compilação, não por troca futura. Outra divergência: algumas orientações de plataforma tratam "domínio" no cliente como camada opcional de casos de uso, enquanto o estilo de entidades e regras de negócio internas a considera o centro obrigatório. Adote o critério prático: crie a camada quando houver lógica a proteger ou reutilizar.

> Nota (organização por camada técnica): uma das fontes de referência organiza o código do cliente por papel técnico (componentes, estado, modelos) sem pastas por funcionalidade. Serve a explicar a separação de responsabilidades, mas a posição dominante para bases com vários times é topo por funcionalidade com camadas dentro.

## Checklist

**Ao planejar**

- [ ] Cada funcionalidade tem um módulo (ou pasta com fronteira) e um dono.
- [ ] A direção de dependência está desenhada e escrita: aplicação → funcionalidade → domínio ← dados, todos podendo usar o núcleo, sem laterais nem ciclos.
- [ ] Cada módulo tem lista de exportações públicas, mínima e deliberada.
- [ ] Definido onde mora a raiz de composição e como implementações são escolhidas por variante e por teste.
- [ ] Definido que lógica de domínio o cliente executa e onde ela fica (módulo sem tipos de interface).
- [ ] Definido como módulos se comunicam (identificadores, mediador, contrato).
- [ ] Granularidade avaliada contra tamanho e crescimento esperado da base.
- [ ] Decidido o que é compartilhado entre plataformas e entre cliente e servidor, e o que não será.
- [ ] Configuração de build centralizada (versões, regras comuns).
- [ ] Medido o tempo de compilação de partida, para comparar depois.

**Ao revisar**

- [ ] Ferramenta de regras de dependência roda na integração contínua e falha em violação.
- [ ] Nenhum módulo de funcionalidade importa outro módulo de funcionalidade.
- [ ] Nenhum ciclo no grafo de módulos.
- [ ] Nenhum módulo acessa internos de outro (só o ponto de entrada público).
- [ ] Domínio não importa interface, rede nem armazenamento.
- [ ] Formatos externos são convertidos em um único ponto.
- [ ] Construção de dependências só na raiz de composição; nenhum localizador global de serviço no código de funcionalidade.
- [ ] Módulos comuns não acumulam regra de negócio nem utilitários de um só consumidor.
- [ ] Mudanças típicas tocam um módulo; mudança que toca muitos indica fronteira errada.
- [ ] Tempo de compilação incremental e tamanho do artefato acompanhados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Pastas de topo por tipo técnico (telas, estados, modelos) e toda funcionalidade espalhada em todas | Reorganizar por funcionalidade, camadas dentro de cada uma |
| Funcionalidade A importa classes internas da B | Expor só interface pública; comunicar por identificadores/mediador |
| Módulo "comum" ou "utilitários" com centenas de arquivos que todos importam | Mover cada item para quem o usa; manter só o que tem 2+ consumidores |
| Mudança de campo remoto quebra telas e regras em vários módulos | Camada anticorrupção única convertendo para tipo de domínio |
| Domínio com tipos de componente de interface ou de cliente HTTP | Inverter: domínio define interface, borda implementa |
| Módulos que se importam mutuamente | Extrair contrato ou mediador; reavaliar a fronteira |
| Dezenas de módulos de poucas linhas, build configurado um a um, versões divergentes | Consolidar; centralizar configuração |
| Um módulo de dados gigante com tudo de todos os domínios | Dividir por domínio de dados, cada um com repositório público |
| Casos de uso que só delegam ao repositório, impostos por regra | Remover; criar caso de uso quando surgir lógica |
| Objetos de domínio inteiros trafegando entre telas/módulos | Passar identificador e carregar no destino |
| Construção de dependências espalhada, singletons globais | Raiz de composição e injeção por construtor |
| Regra de dependência só em documento; violação só vista em revisão manual | Verificação automática na integração contínua |
| Time de "interface" e time de "dados" para cada funcionalidade | Times por funcionalidade, donos de módulo |
| Compartilhar interface entre plataformas porque "economiza", e depois cada tela com exceções por plataforma | Compartilhar domínio e dados; interface nativa ou compartilhada só onde a paridade for real |
| Todo cache de build invalidado a cada mudança | Separar contrato de implementação; dependências não transitivas; reduzir módulos centrais mutáveis |

## Exemplo agnóstico

Estrutura de módulos de um cliente de pedidos, com camadas internas e regras de dependência:

```
app/                          # composição final, navegação de topo
  composition-root            # liga contratos a implementações
features/
  catalogo/                   # funcionalidade
    ui/                       # telas e componentes da funcionalidade
    state/                    # estado e lógica de apresentação
    public/                   # ÚNICO ponto de importação externo
  checkout/
    ui/  state/  public/
domain/
  pedidos/
    public/   Pedido, PedidosRepositorio (interface), RegrasDePreco   # sem tipos de interface nem de rede
  catalogo/
    public/   Produto, CatalogoRepositorio (interface)
data/
  pedidos/
    public/   PedidosRepositorioRemotoComCache      # implementa o contrato do domínio
    internal/ FonteRemota, FonteLocal, mapeadores   # invisíveis fora
  catalogo/
    public/  internal/
core/
  ui-kit/  rede/  analitica/  utilitarios-minimos/
```

Regras verificáveis (declarativas, avaliadas na integração contínua):

```
tag(app)      pode depender de: features, data, domain, core
tag(feature)  pode depender de: domain, core            # nunca de outra feature nem da implementação em data
tag(data)     pode depender de: domain, core            # implementa os contratos do domínio
tag(domain)   pode depender de: nada (ou core mínimo)   # sem interface, sem rede
tag(core)     pode depender de: core
importar de outro módulo: somente via <modulo>/public
ciclos: proibidos
módulo sem tag: não pode depender de nada
```

Contrato e injeção:

```
# domain/pedidos/public
interface PedidosRepositorio:
    obter(idPedido) -> Pedido
    observarPedidosAbertos() -> Fluxo<Lista<Pedido>>

# features/checkout/state  (só conhece o contrato)
class EstadoCheckout(pedidos: PedidosRepositorio, regras: RegrasDePreco):
    carregar(idPedido):
        pedido = pedidos.obter(idPedido)
        total  = regras.calcularTotal(pedido)
        ...

# app/composition-root  (único lugar que constrói)
pedidos = PedidosRepositorioRemotoComCache(fonteRemota, fonteLocal)
em teste:    pedidos = PedidosRepositorioEmMemoria(dadosDeTeste)
checkout = EstadoCheckout(pedidos, RegrasDePreco())
```

Comunicação entre funcionalidades por identificador, mediada pela aplicação:

```
# app/navegacao
quando catalogo emite  "abrirCheckout(idPedido)":
    navegar("checkout", { idPedido })      # checkout carrega o pedido pelo repositório
```

## Referências

**Livros**

- Gergely Orosz, *Building Mobile Apps at Scale: 39 Engineering Challenges*, cap. 16 (Modular Architecture and Dependency Injection), caps. 20, 21 e 23 — https://www.mobileatscale.com/ — embasa: lista de capítulos (modularização e injeção de dependências, evitar colisão entre times, arquitetura compartilhada entre apps, tempo de build e de merge). Texto do livro (não aberto: citado por conhecimento consolidado): módulos por funcionalidade com injeção de dependências e propriedade por time; as regras desta página sobre isso estão confirmadas pelas fontes abertas abaixo.
- Robert C. Martin, *Clean Architecture*, cap. 22 (The Clean Architecture) — (não aberto: citado por conhecimento consolidado) — embasa: regra de dependência apontando para dentro e inversão de dependência na fronteira; confirmado pelo artigo do mesmo autor, aberto abaixo.

**Artigos/papers**

- Martin Fowler, "Presentation Domain Data Layering" — https://martinfowler.com/bliki/PresentationDomainDataLayering.html — embasa: três camadas, direção de dependência, fatiamento vertical por funcionalidade, lógica no domínio, camadas não são times.
- Juntao Qiu, "Modularizing React Applications with Established UI Patterns" — https://martinfowler.com/articles/modularizing-react-apps.html — embasa: separar interface de lógica sem interface, estado em unidades próprias, domínio sem interface, camada anticorrupção de dados, cautela contra excesso de fatiamento (organiza por papel técnico, não por funcionalidade).
- Robert C. Martin, "The Clean Architecture" — https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html — embasa: regra de dependência, cruzar fronteiras com estruturas simples, frameworks como detalhe.
- Uber Engineering, "Plugins: Mobile Architecture at Uber" (blog de engenharia) — https://www.uber.com/blog/plugins — embasa: módulos de funcionalidade sem dependência entre si, ponto de plug-in como única referência, separação cola × funcionalidade com revisão extra, isolamento reforçado por ferramenta de build e lint, ganhos de compilação (sem números).

**Blogs**

- Blog de engenharia da Uber (acima) classificado como blog corporativo; Martin Fowler (martinfowler.com) hospeda o artigo de camadas.

**Sites/guias de referência**

- Android Developers, "Guide to Android app modularization" — https://developer.android.com/topic/modularization — embasa: definição, benefícios (reuso, visibilidade, entrega sob demanda, escalabilidade, propriedade, build), armadilhas de granularidade.
- Android Developers, "Common modularization patterns" — https://developer.android.com/topic/modularization/patterns — embasa: tipos de módulo (dados, funcionalidade, aplicação, comum, teste), comunicação por mediador e identificadores, inversão de dependência, injeção na raiz, mínima exposição, configuração consistente.
- Android Developers, "Domain layer" — https://developer.android.com/topic/architecture/domain-layer — embasa: camada de domínio opcional, casos de uso, restrição de acesso a dados e seu custo.
- Feature-Sliced Design, "Overview" — https://feature-sliced.design/docs/get-started/overview — embasa: camadas, fatias por domínio, regra de importação só para baixo, sem importação lateral entre fatias.
- Nx, "Enforce Module Boundaries" — https://nx.dev/docs/features/enforce-module-boundaries — embasa: etiquetas por projeto, restrições de dependência declarativas, módulo sem etiqueta sem permissão, verificação na integração contínua.
- Kotlin, "Kotlin Multiplatform overview" — https://kotlinlang.org/docs/multiplatform/kmp-overview.html — embasa: compartilhamento gradual (módulos isolados, depois lógica, depois interface) entre plataformas.
