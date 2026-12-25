---
assunto: arquitetura-de-clientes
topico: componentizacao-e-composicao-de-interface
resumo: "Como definir componentes de interface (contrato, granularidade, encapsulamento) e combiná-los por composição, separando apresentação de orquestração e lógica de interação de marcação."
quando_ler: "ao decompor uma tela em componentes, ao desenhar a API de um componente reutilizável ou ao decidir entre extrair, generalizar ou duplicar"
relacionados: [arquitetura-de-clientes/01-fundamentos-de-arquitetura-de-clientes, arquitetura-de-clientes/03-sistemas-de-design-e-bibliotecas-de-componentes, arquitetura-de-clientes/06-gerencia-de-estado-no-cliente, arquitetura-de-clientes/09-formularios-e-entrada-de-dados, arquitetura-de-clientes/19-acessibilidade, arquitetura-de-clientes/25-antipadroes-e-criterios-de-escolha-em-clientes, design-de-codigo, arquitetura-e-estilos]
---
# Componentização e composição de interface

## Conceitos

**Componente** é a unidade de interface com fronteira explícita: recebe entradas, emite saídas e esconde estrutura, estilo e comportamento internos. Quem usa conhece apenas o contrato.

**Contrato de componente** tem quatro partes:

- **Entradas de dados**: valores que descrevem o que exibir.
- **Entradas de configuração**: variações de aparência ou comportamento (poucas, fechadas).
- **Saídas**: eventos ou funções de retorno que informam intenção do usuário ("selecionou", "confirmou"), nunca detalhes de implementação.
- **Pontos de inserção (slots)**: regiões onde o chamador injeta conteúdo próprio.

**Interface declarativa**: a tela é descrita como função do estado atual (`tela = f(estado)`). Não se manipulam nós existentes; muda-se o estado, chama-se a função de novo e o runtime aplica a diferença. Consequências: a função de descrição deve ser rápida, determinística para as mesmas entradas e sem efeitos colaterais, porque o runtime pode reexecutá-la a qualquer momento, pulá-la, cancelá-la ou chamá-la em ordem não prevista. Efeitos (rede, armazenamento, escrita em estado compartilhado) pertencem a callbacks de evento ou a pontos de ciclo de vida explícitos, nunca ao corpo que descreve a tela.

**Ciclo de vida**: um componente é criado, atualizado quando as entradas mudam e destruído. Trabalho que precisa de início e limpeza (assinatura, temporizador, requisição) é declarado como efeito ligado a esse ciclo, com a limpeza correspondente.

**Composição** é montar componentes maiores a partir de menores sem que um conheça a implementação do outro. Formas principais:

- **Aninhamento direto**: o pai instancia filhos fixos e repassa entradas.
- **Conteúdo projetado**: o componente recebe como entrada o conteúdo a renderizar (contenção) e decide apenas onde colocá-lo.
- **Slots nomeados**: várias regiões injetáveis (cabeçalho, corpo, rodapé), que também podem ser passadas como valores comuns.
- **Especialização**: um componente específico é um genérico configurado (diálogo de boas-vindas = diálogo + título + mensagem). Não se usa herança entre componentes.
- **Componentes compostos (compound)**: conjunto de peças cooperantes (lista, item, gatilho) que compartilham estado implícito por um ancestral comum, expondo ao chamador a estrutura e escondendo a coordenação.
- **Inversão de controle**: o componente cede decisões (como renderizar um item, como filtrar, o que fazer ao mudar de estado) ao chamador via função de renderização, slot ou estado controlado.
- **Componente sem aparência (headless)**: concentra estado e comportamento (abrir/fechar, seleção, teclado, atributos de acessibilidade) e não impõe visual; o chamador fornece a marcação.

**Apresentação x orquestração**:

- **Componente de apresentação**: puro; entradas prontas para exibir, sem estado de negócio, sem acesso a rede. Mesma entrada, mesma saída.
- **Componente de orquestração (composição)**: pouco ou nenhum visual próprio; obtém estado e dados (por unidades de lógica reutilizável), liga eventos a ações e compõe os componentes de apresentação.
- Regras de negócio não pertencem a nenhum dos dois: ficam em módulos de domínio independentes de interface, que também são reaproveitáveis fora dela.

**Controlado x não controlado**:

- **Não controlado**: o componente é dono do estado (ex.: valor de um campo, painel aberto). Uso simples, pouca coordenação.
- **Controlado**: o estado vem de fora por entrada e a mudança sai por evento. Permite coordenação, validação e sincronização externas, ao custo de configuração.
- Na prática, componentes reutilizáveis oferecem os dois: valor inicial interno por padrão, controle externo quando a entrada de valor é fornecida.

**Reuso de lógica sem reuso de marcação**: extrair comportamento (estado + efeitos + transições) para uma unidade de lógica reutilizável (função, serviço de apresentação, componente headless), deixando cada tela com sua própria marcação.

**Granularidade**: o tamanho do componente. Pequeno demais fragmenta a leitura e multiplica contratos; grande demais mistura responsabilidades e impede reuso e teste.

Este tópico não cobre padrões de apresentação como MVC, MVP e MVVM (ver [arquitetura-e-estilos](../arquitetura-e-estilos/)), nem coesão e acoplamento em geral (ver [design-de-codigo](../design-de-codigo/)), nem estado além do local do componente (ver [gerência de estado no cliente](./06-gerencia-de-estado-no-cliente.md)), nem tokens e governança de biblioteca (ver [sistemas de design e bibliotecas de componentes](./03-sistemas-de-design-e-bibliotecas-de-componentes.md)).

## Regras

1. **DEVE** definir o contrato antes da implementação: entradas, saídas e pontos de inserção, nomeados pela intenção do domínio ou da interação, não pela implementação interna. Porque: o contrato é o que os consumidores acoplam; mudar o interior sem tocar o contrato é o ganho da componentização.
2. **DEVE** fluir dados para baixo (entradas) e intenções para cima (eventos ou funções recebidas). Porque: fluxo unidirecional torna a origem de cada valor rastreável.
3. **DEVE** manter cada dado de estado com um único dono; o que pode ser calculado de entradas ou estado existente **NÃO DEVE** ser armazenado. Porque: cópias divergem e criam estados ilegais.
4. **DEVE** colocar o estado no ancestral comum mais próximo de quem o lê ou o altera, e só subir quando surgir novo consumidor. Porque: estado perto do uso limita o alcance de mudanças e de re-renderizações.
5. **DEVE** construir primeiro a versão estática (só entradas, sem estado) e depois acrescentar interatividade. Porque: separa o que é descrição do que é comportamento e produz componentes de apresentação puros por construção.
6. **DEVE** manter a função que descreve a tela livre de efeitos colaterais, e disparar efeitos em callbacks de evento ou em pontos de ciclo de vida declarados, com limpeza. Porque: o runtime pode reexecutar, pular ou cancelar a descrição.
7. **DEVE** tornar componentes de apresentação puros: sem acesso à rede, sem armazenamento, sem regra de negócio. Porque: pureza dá testabilidade, reuso e previsibilidade.
8. **DEVE** mover regras de negócio (comparações com valores fixos, políticas por região ou perfil) para módulos de domínio sem dependência de interface, e expor ao componente propriedades já resolvidas (`ehPadrao`, `podeEditar`). Porque: regra em marcação se espalha e não é reutilizável nem testável isoladamente.
9. **DEVE** encapsular acesso a dados remotos atrás de um módulo de acesso (gateway) que traduz o formato externo para o modelo interno. Porque: mudança de contrato da API fica restrita a um arquivo.
10. **DEVE** expor eventos de saída com carga semântica mínima (o valor ou a intenção), não o evento bruto do ambiente. Porque: o consumidor não deve depender da plataforma de renderização.
11. **DEVE** preferir composição à herança entre componentes e extrair lógica compartilhada não visual para módulos comuns. Porque: composição é explícita e segura; hierarquias de herança de interface se mostram frágeis.
12. **DEVERIA** passar conteúdo como entrada projetada (contenção ou slots) em vez de adicionar uma entrada de dados por variação visual. Porque: o contêiner deixa de conhecer o que contém e o número de parâmetros não cresce.
13. **DEVERIA** tentar, nesta ordem, antes de propagar um dado por muitas camadas: (a) passar explicitamente; (b) extrair componentes e passar o filho já montado ao contêiner, aproximando quem define o dado de quem o usa; (c) só então usar compartilhamento por ancestral (contexto de árvore) ou estado externo. Porque: a passagem explícita documenta quem usa o quê; as saídas (b) e (c) reduzem camadas sem acoplar tudo a um estado global.
14. **DEVERIA** limitar o contexto de árvore a dados transversais e estáveis (tema, usuário atual, idioma, rota atual) ou ao estado interno de um componente composto. Porque: toda mudança do valor atualiza todos os leitores, e leitores ocultos escondem dependências.
15. **DEVERIA** oferecer componentes reutilizáveis em modo controlado e não controlado, com o controle externo ativado pela presença da entrada de valor. Porque: o caso simples fica simples e o caso coordenado fica possível.
16. **DEVERIA** usar componente composto quando as peças só fazem sentido juntas e o chamador precisa decidir ordem, presença e conteúdo das peças (abas, menus, acordeões, listas selecionáveis). Porque: evita uma entrada gigante de configuração e preserva flexibilidade estrutural.
17. **DEVERIA** usar o padrão sem aparência (headless) quando o comportamento e a acessibilidade são complexos (teclado, foco, papéis semânticos) e o visual varia entre produtos ou temas; para componentes complexos, adotar biblioteca madura em vez de reconstruir. Porque: comportamento acessível correto é caro e independe do visual.
18. **DEVERIA** extrair um subcomponente quando uma região tem responsabilidade distinta, estado próprio, ciclo de vida próprio ou é usada em mais de um lugar; e não quando só deixaria o arquivo mais curto. Porque: extração sem fronteira real adiciona contrato sem ganho.
19. **DEVERIA** colocar componentes de acordo com o nível de reuso (peça básica, grupo simples, seção, layout, página) como vocabulário de conversa, sem tratá-lo como regra rígida de classificação. Porque: o modelo em níveis ajuda a pensar em partes e todo, mas as fronteiras entre níveis são dadas por função, não por critério objetivo.
20. **DEVERIA** declarar acessibilidade como parte do contrato (papéis, nomes, foco, teclado) conforme [acessibilidade](./19-acessibilidade.md). Porque: componente reutilizado replica seus defeitos em todas as telas.
21. **EVITAR** componente com muitas entradas booleanas de modo (`modoCompacto`, `semBorda`, `comIcone`, `variante2`). Porque: entradas booleanas combinam-se em estados impossíveis e sinalizam várias abstrações fundidas em uma.
22. **EVITAR** repassar o estado inteiro ou objetos grandes a componentes que usam um campo. Porque: o contrato fica largo e qualquer mudança no objeto invalida o componente.
23. **EVITAR** duplicar valor recebido em estado local ("copiar entrada para estado"). Porque: cria duas fontes de verdade que divergem após a primeira atualização externa.
24. **EVITAR** abstrair na primeira ou segunda repetição. Porque: a duplicação custa menos que a abstração errada, que acumula parâmetros e ramos condicionais.
25. **EVITAR** reduzir a interface a componentes minúsculos só para ter arquivos pequenos. Porque: fragmentar demais obriga a trocar de contexto para entender um comportamento simples.
26. **EVITAR** acessar o interior de um componente (nós internos, estado privado, estrutura de marcação) a partir do consumidor ou dos testes. Porque: quebra o encapsulamento e impede refatorar o interior.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Duas ou mais ocorrências quase iguais, mesma razão de mudar | Extrair componente com contrato mínimo | Duplicar e esperar mais evidência |
| Duas ocorrências parecidas, razões de mudar diferentes (regras ou donos distintos) | Duplicar | Extrair só a parte realmente idêntica (ex.: apenas a marcação interna) |
| Variação é de conteúdo (o que aparece dentro) | Conteúdo projetado ou slot | Parâmetro de configuração |
| Variação é de aparência em número pequeno e fechado (2 a 4) | Entrada enumerada única (`variante`) | Componentes distintos ou composição de peças |
| Variação cresce, com combinações de parâmetros ou ramos condicionais | Reverter para duplicação, incorporar em cada chamador e re-extrair o que sobra | Continuar sem adicionar mais parâmetros |
| Peças só funcionam juntas e o chamador decide estrutura | Componente composto com estado implícito no ancestral | Componente único com entrada de dados |
| Comportamento complexo e acessível, visual varia | Componente headless (lógica separada da marcação) | Componente completo com visual embutido |
| Mesma lógica de estado e efeitos em várias telas com marcação diferente | Unidade de lógica reutilizável (função ou componente headless) | Manter local ao componente |
| Pai precisa saber ou alterar o valor (validação, sincronismo, reset) | Componente controlado | Não controlado com valor inicial |
| Valor só importa ao próprio componente e ao envio final | Não controlado | Controlado se surgir consumidor externo |
| Dado atravessa camadas que não o usam | Extrair componentes e injetar o filho pronto no contêiner | Compartilhamento por contexto se for transversal; estado externo se for compartilhado por regiões distantes |
| Dado é transversal e estável (tema, idioma, usuário) | Contexto de árvore no topo | Entradas explícitas se poucos consumidores |
| Dado é compartilhado por muitas regiões distantes e muda com frequência | Estado externo (ver [gerência de estado no cliente](./06-gerencia-de-estado-no-cliente.md)) | Elevar ao ancestral comum |
| Componente faz busca de dados, regra e renderização juntos | Dividir em orquestração, domínio, acesso a dados e apresentação | Manter se tiver menos de ~50 linhas e um só uso |
| Regra de negócio em marcação | Mover para domínio e expor propriedade resolvida | Manter apenas se for formatação puramente visual |
| Componente usado por apenas um consumidor e sem expectativa de reuso | Manter local e específico | Generalizar quando o segundo consumidor real aparecer |
| Reuso entre aplicações ou plataformas | Padrão estável de componente em biblioteca (ver [sistemas de design e bibliotecas de componentes](./03-sistemas-de-design-e-bibliotecas-de-componentes.md)) | Manter no repositório da aplicação |

> Nota (posição minoritária): parte dos autores considera que, em interfaces declarativas, separar componente de apresentação de orquestração em arquivos distintos é cerimônia desnecessária, porque a separação por unidades de lógica reutilizável já dá o mesmo ganho. A posição dominante aqui é separar por responsabilidade, mas não necessariamente em arquivos ou componentes distintos para casos de um só uso.

> Nota (posição minoritária): há quem sustente que o padrão headless é complexidade acima do necessário e que a principal motivação histórica de separar lógica e interface (testar a interface em ambiente automatizado) perdeu peso. Adote a posição dominante quando o comportamento é de fato complexo e reutilizado; para casos simples, componente completo.

> Nota (posição minoritária): o modelo em níveis de reuso (peça, grupo, seção, layout, página) é rejeitado por alguns como taxonomia rígida que atrapalha a discussão. O próprio autor o apresenta como modelo mental, não como sequência obrigatória nem critério de classificação objetivo.

## Checklist

**Ao planejar**

- [ ] Desenhar caixas sobre o layout, nomear cada componente e dar a cada um uma responsabilidade única.
- [ ] Verificar se a hierarquia de componentes espelha a forma dos dados; se não espelha, rever a modelagem dos dados antes.
- [ ] Construir a versão estática (apenas entradas) antes de qualquer estado.
- [ ] Listar o estado mínimo: o que muda com o tempo, não vem do pai e não é calculável.
- [ ] Definir o dono de cada estado como o ancestral comum mais próximo dos leitores.
- [ ] Escrever o contrato de cada componente reutilizável: entradas, saídas, slots, estados controlado e não controlado.
- [ ] Separar o que é regra de domínio, acesso a dados, lógica de interação e marcação.
- [ ] Decidir, para cada variação, se é conteúdo (slot), configuração (entrada enumerada) ou outro componente.
- [ ] Prever como o componente será usado com teclado, leitor de tela e foco.

**Ao revisar**

- [ ] Componentes de apresentação são puros e não importam acesso a rede ou armazenamento.
- [ ] A descrição da tela não tem efeitos colaterais (nada escrito em estado compartilhado, nada de requisição direta).
- [ ] Nenhuma regra de negócio por comparação com valor fixo dentro da marcação.
- [ ] Nenhum estado derivado armazenado ou valor de entrada copiado para estado local.
- [ ] O contrato tem no máximo poucas entradas booleanas de modo e nenhuma combinação impossível aceita.
- [ ] Componentes não recebem objetos inteiros quando usam um ou dois campos.
- [ ] Dado que atravessa mais de 2 ou 3 camadas sem uso foi tratado por extração, conteúdo projetado ou contexto, de forma deliberada.
- [ ] Contexto de árvore é usado só para dado transversal e não como estado global disfarçado.
- [ ] Uma mudança simples não exige editar vários arquivos de componente (sinal de fragmentação ou vazamento de regra).
- [ ] Abstrações novas têm pelo menos dois usos reais e a mesma razão de mudança.
- [ ] Testes exercem o contrato (entrada, saída, evento), não a estrutura interna.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Componente que busca dados, mapeia, decide regras e renderiza | Dividir em módulo de acesso, domínio, orquestração e apresentação |
| Muitos estados internos num componente só | Separar por responsabilidade; levar lógica a unidades reutilizáveis |
| Entradas booleanas e condicionais crescentes (`if (variante === ...)` dentro do componente genérico) | Reverter para duplicação, incorporar nos chamadores e re-extrair o comum |
| Componente genérico com mais ramos de exceção que código comum | Dividir em componentes específicos ou compor peças menores |
| Camadas intermediárias que só repassam entradas que não usam | Extrair componentes e projetar o filho pronto; contexto se transversal |
| Contexto de árvore usado para tudo, com todos os leitores re-renderizando a cada mudança | Dividir por assunto ou levar o dado dinâmico a estado externo ([gerência de estado](./06-gerencia-de-estado-no-cliente.md)) |
| Estado global para valor de campo ou modal aberto | Estado local no componente ou no ancestral comum |
| Entrada copiada para estado local (`estado = entrada`) | Usar a entrada diretamente ou fazer o componente controlado |
| Campo com valor fixo e sem evento de mudança (somente leitura inesperado) | Fornecer o par valor + evento, ou deixá-lo não controlado |
| Componente com regra `pais === "X"` ou `perfil === "Y"` na marcação | Mover a regra para domínio e expor propriedade resolvida |
| Componente que escreve em variável compartilhada ao descrever a tela | Mover o efeito para callback de evento ou efeito de ciclo de vida com limpeza |
| Componente que depende da ordem de renderização de irmãos | Tornar cada componente autocontido; comunicar por entradas e estado explícito |
| Herança entre componentes de interface | Composição e especialização por configuração |
| Conjunto de dezenas de componentes de uma linha, sem comportamento próprio | Fundir de volta; extrair só com fronteira real |
| Teste que localiza elementos pela estrutura interna | Testar pelo contrato público e papéis acessíveis |
| Componente reutilizado sem teclado, foco ou semântica | Tratar acessibilidade no contrato; adotar padrão headless maduro |
| Edição de uma regra exige alterar vários componentes (*shotgun surgery*) | Concentrar a regra no domínio e rever fronteiras |

## Exemplo agnóstico

Pseudocódigo neutro. Cenário: tela de seleção de método de pagamento, ilustrando camadas, estado mínimo, componente controlado/não controlado, componente composto e conteúdo projetado.

```
// 1. Domínio (sem dependência de interface)
tipo MetodoPagamento { id, nome, provedor, pais }
funcao ehPadrao(metodo, pais): booleano
    // regra de negócio fica aqui, não na marcação
    retorna metodo.provedor == politicaPadraoDoPais(pais)

// 2. Acesso a dados (traduz formato externo para o modelo interno)
funcao buscarMetodos(pais): Lista<MetodoPagamento>
    resposta = rede.get("/metodos", {pais})
    retorna resposta.itens.mapear(item -> MetodoPagamento(item.id, item.rotulo, item.prov, pais))

// 3. Lógica de interação reutilizável (sem marcação)
// em produto real esta busca passa pela camada de cache do tópico 07; aqui só ilustra a separação
funcao usarMetodos(pais)
    estado = estadoLocal({fase: "carregando"})      // união fechada: carregando | falha | pronto
    tentativa = estadoLocal(0)
    efeito(quando tentativa muda):
        pedido = buscarMetodos(pais)
        pedido.entao(m -> estado = {fase: "pronto", metodos: m})
              .senao(e -> estado = {fase: "falha", erro: e, recarregar})
        retorna limpeza: pedido.cancelar()          // pedido cancelado não altera estado
    recarregar = () -> { estado = {fase: "carregando"}; tentativa += 1 }
    retorna estado

// 4. Apresentação pura: mesma entrada, mesma saída
componente ListaMetodos(metodos, selecionadoId, aoSelecionar)
    para cada m em metodos:
        Item(rotulo = m.nome,
             marcado = (m.id == selecionadoId),
             destaque = m.ehPadrao,          // propriedade já resolvida
             aoAcionar = () -> aoSelecionar(m.id))

// 5. Orquestração: sem visual próprio, só liga as peças
componente Pagamento(pais)
    consulta = usarMetodos(pais)
    // estado mínimo: só o que o usuário escolheu
    selecionadoId = estadoLocal(nulo)

    se consulta.fase == "carregando": retorna Esqueleto()
    se consulta.fase == "falha":
        retorna MensagemErro(consulta.erro, aoTentarNovamente = consulta.recarregar)

    metodosComRegras = consulta.metodos.mapear(m -> m com ehPadrao = ehPadrao(m, pais))
    selecaoValida = consulta.metodos.algum(m -> m.id == selecionadoId)     // derivado, não guardado
    retorna Secao(titulo = "Pagamento")
        ListaMetodos(metodosComRegras, selecionadoId, aoSelecionar = id -> selecionadoId = id)
        BotaoConfirmar(habilitado = selecaoValida)

uso: Pagamento(pais = pais, chave = pais)           // trocar de país recria o componente: busca e seleção recomeçam

// 6. Controlado e não controlado no mesmo componente reutilizável
componente CampoTexto(valor?, valorInicial?, aoMudar?)
    interno = estadoLocal(valorInicial ou "")
    efetivo = (valor != indefinido) ? valor : interno      // controlado se 'valor' foi dado
    aoDigitar(v): se valor == indefinido: interno = v
                  se aoMudar: aoMudar(v)
    retorna Entrada(valor = efetivo, aoMudar = aoDigitar)

// 7. Componente composto: peças cooperantes com estado implícito no ancestral
componente Abas(ativaInicial)            // dono do estado "aba ativa"
    ativa = estadoLocal(ativaInicial)
    provedor(ContextoAbas, {ativa, selecionar: id -> ativa = id})
        projetarConteudo()               // chamador decide a estrutura
componente Abas.Gatilho(id, conteudo)    // lê ContextoAbas; define papel, foco, teclado
componente Abas.Painel(id, conteudo)     // renderiza se id == ativa

uso:
    Abas(ativaInicial = "resumo")
        Abas.Gatilho("resumo", "Resumo")
        Abas.Gatilho("detalhes", "Detalhes")
        Abas.Painel("resumo", Resumo())
        Abas.Painel("detalhes", Detalhes())

// 8. Evitar repasse por camadas: projetar o filho pronto no contêiner
// Em vez de: Layout(posts)  -> Barra(posts) -> Lista(posts)
uso: Layout()
         Lista(posts)                    // quem define o dado monta o filho que o usa
// Layout apenas posiciona; não conhece 'posts'.
```

Fluxo: dados descem por entradas, intenções sobem por funções recebidas, cada estado tem um dono, regras vivem no domínio, efeitos têm limpeza declarada.

## Referências

**Livros**

- Brad Frost, *Atomic Design*, cap. 2 "Atomic Design Methodology" — https://atomicdesign.bradfrost.com/chapter-2/ — embasa: modelo em níveis (átomos, moléculas, organismos, templates, páginas) como modelo mental e não como sequência obrigatória; ausência de critério objetivo de classificação (usado na regra 19 e na terceira nota minoritária).
- Heydon Pickering, *Inclusive Components* — https://inclusive-components.design/ — embasa: tratar acessibilidade e semântica como parte do contrato de cada componente (cards, abas, seções recolhíveis, tabelas, notificações, menus); lista de componentes consultada na página do livro, sem texto dos capítulos (regra 20).
- Lydia Hallie e Addy Osmani, *Learning Patterns* (capítulos sobre padrão composto, componente de ordem superior, render props e hooks) — (não aberto: citado por conhecimento consolidado) — embasa: padrões de composição e reuso de lógica (cap. "Compound Pattern", "Hooks Pattern"); confirmado em outras fontes abertas abaixo (Fowler, documentação oficial do React).

**Artigos/papers**

- Juntao Qiu, "Modularizing React Applications with Established UI Patterns", martinfowler.com — https://martinfowler.com/articles/modularizing-react-apps.html — embasa: separação em camadas (apresentação, domínio, dados), componentes de apresentação puros, componente de composição, lógica de estado em unidades reutilizáveis, módulo de acesso a dados como camada anticorrupção, sinais de problema (regra na marcação, *shotgun surgery*, fetch + regra + render no mesmo componente).
- Juntao Qiu, "Headless Component: a pattern for composing React UIs", martinfowler.com — https://martinfowler.com/articles/headless-component.html — embasa: componente sem aparência (estado e comportamento sem prescrever visual), APIs por unidade de lógica ou por componentes compostos com contexto, vantagens (reuso, teste, baixo acoplamento), custos (indireção, curva de aprendizado) e recomendação de biblioteca madura.

**Blogs**

- Sandi Metz, "The Wrong Abstraction" — https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction — embasa: duplicação é mais barata que a abstração errada; processo de decadência (parâmetro + condicional) e saída (reintroduzir a duplicação e re-extrair) (regra 24, decisões de extrair vs duplicar, sinais de abstração prematura).
- Kent C. Dodds, "Application State Management with React" — https://kentcdodds.com/blog/application-state-management-with-react — embasa: colocar o estado perto do uso, não usar estado global por padrão, tentar composição antes de contexto, tratar dados do servidor como cache à parte (regras 4, 13 e 14).

**Sites/guias de referência**

- React, "Thinking in React" — https://react.dev/learn/thinking-in-react — embasa: hierarquia de componentes por responsabilidade única, versão estática primeiro, estado mínimo, dono do estado no ancestral comum, fluxo de dados inverso por funções recebidas (regras 2 a 5).
- React, "Sharing State Between Components" — https://react.dev/learn/sharing-state-between-components — embasa: levantar estado, componentes controlados e não controlados, fonte única de verdade (regras 3, 15 e 23).
- React, "Passing Data Deeply with Context" — https://react.dev/learn/passing-data-deeply-with-context — embasa: prop drilling; alternativas (extrair componentes e passar o filho pronto) antes de contexto; usos legítimos de contexto (tema, usuário, rota) (regras 13 e 14).
- React (documentação legada), "Composition vs Inheritance" — https://legacy.reactjs.org/docs/composition-vs-inheritance.html — embasa: contenção, especialização, slots como valores comuns, composição em vez de herança, lógica não visual em módulos comuns (regras 11 e 12).
- Android Developers, "Thinking in Compose" — https://developer.android.com/develop/ui/compose/mental-model — embasa: interface declarativa como função do estado; funções de descrição rápidas, idempotentes e sem efeitos colaterais; reexecução, cancelamento e ordem arbitrária; efeitos em callbacks (regra 6, conceito de ciclo de vida).
- MDN Web Docs, "Web components" — https://developer.mozilla.org/en-US/docs/Web/API/Web_components — embasa: encapsulamento de estrutura e estilo por elementos customizados, árvore isolada, templates e slots como API pública (conceito de contrato e pontos de inserção).
