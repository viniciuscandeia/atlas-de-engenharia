---
assunto: arquitetura-e-estilos
topico: 06-padroes-de-apresentacao/01-apresentacao-separada-e-mvc
resumo: Princípio da apresentação separada do domínio e o MVC, com a diferença entre o MVC original de interface gráfica (visão observa o modelo) e o MVC praticado em aplicações web no servidor (requisição e resposta).
quando_ler: ao decidir onde fica a lógica de tela, ao projetar o ciclo requisição-resposta de uma aplicação web no servidor ou ao revisar um "MVC" cujos papéis estão misturados
relacionados: [arquitetura-e-estilos/02-arquitetura-em-camadas, arquitetura-e-estilos/03-arquitetura-hexagonal, arquitetura-e-estilos/06-padroes-de-apresentacao/02-mvp-visao-passiva-e-controlador-supervisor, arquitetura-e-estilos/06-padroes-de-apresentacao/04-fluxo-unidirecional-e-mvi, design-de-codigo, arquitetura-de-clientes]
---
# Apresentação separada e MVC

## Conceitos

**Apresentação separada.** Todo código que toca widgets, cabeçalhos de protocolo, HTML, argumentos de linha de comando ou saída formatada é código de apresentação. O restante (regras, cálculos, persistência, serviços) é domínio. A regra é de dependência: a apresentação pode conhecer o domínio, o domínio não pode conhecer a apresentação. O domínio é "ignorante" de qual interface o consome. Esse é o princípio sobre o qual MVC, MVP e MVVM são variações. A separação é lógica (pacotes, módulos, verificação de dependência no build); camadas físicas separadas por rede só se justificam por outro motivo. Camadas em geral: [02-arquitetura-em-camadas](../02-arquitetura-em-camadas.md); a mesma regra de dependência vista de dentro para fora: [03-arquitetura-hexagonal](../03-arquitetura-hexagonal.md).

**Teste da interface alternativa.** Imagine uma segunda interface (linha de comando no lugar da tela, ou uma API no lugar de uma página). Toda lógica que seria duplicada nas duas pertence ao domínio. O que sobra (qual cor representa uma categoria, em que ordem mostrar campos, qual texto exibir) é apresentação.

**MVC original (interface gráfica com estado vivo em memória).** Três papéis:

| Papel | Responsabilidade | Conhece |
|---|---|---|
| Modelo | Dados e comportamento do domínio; responde a consultas de estado e aplica mudanças | Nada da interface. Apenas mantém uma lista genérica de dependentes a notificar |
| Visão | Saída gráfica ou textual dentro da área que lhe cabe; pode conter subvisões | O modelo (consulta para desenhar) |
| Controlador | Interpreta entrada (mouse, teclado) e comanda o modelo e/ou a visão | O modelo e a sua visão |

Propriedades que definem o MVC original:

- Cada visão tem exatamente um controlador e vice-versa; ambos referenciam o mesmo modelo. A unidade de aplicação é o widget (cada caixa de seleção, campo de texto, lista), não a tela. Uma tela é uma árvore de trios modelo-visão-controlador; o controle de entrada desce pela árvore de visões até a visão sob o cursor.
- O controlador altera o **modelo**, não a visão. A visão se atualiza porque observa o modelo. Visão e controlador quase não se falam: comunicam-se por meio do modelo.
- O modelo notifica por um mecanismo de dependentes: "mudei, possivelmente com indicação do aspecto que mudou". Cada dependente então **consulta** o modelo e se redesenha se necessário. A notificação carrega aviso, não dado.
- Um modelo passivo (sem notificação) funciona quando só o par visão-controlador o altera: o controlador avisa a visão. Um modelo ativo precisa notificar quando pode mudar por outras origens.
- Um mesmo modelo serve vários trios ao mesmo tempo (duas janelas sobre o mesmo dado), sem que o controlador saiba quais outras visões existem.
- Limite conhecido: lógica puramente de apresentação (mapear categoria para cor, habilitar um botão por estado de outro campo) não tem lugar natural. Colocá-la no modelo é um compromisso "impuro"; colocá-la em visão e controlador a espalha pelos widgets. É essa lacuna que MVP e modelo de apresentação preenchem ([02](./02-mvp-visao-passiva-e-controlador-supervisor.md), [03](./03-modelo-de-apresentacao-e-mvvm.md)).

**Sincronização por observador versus por fluxo.**

- *Por observador*: controladores mudam o modelo e quem observa se atualiza. Quem muda não precisa saber quem exibe. Custo: o comportamento é implícito e difícil de rastrear lendo o código; cascatas de notificação aparecem quando há dados derivados.
- *Por fluxo*: o código de fluxo da aplicação atualiza explicitamente cada controle em pontos conhecidos (abrir tela, salvar). Custo: o fluxo precisa conhecer todas as telas que dependem do dado. Benefício: legível e depurável.
O padrão Observer em si é assunto de [design-de-codigo](../../design-de-codigo/).

**MVC praticado em aplicações web no servidor.** O ciclo é requisição e resposta, sem estado de tela vivo entre interações. Isso muda três coisas em relação ao MVC original:

1. **Não existe visão observando o modelo.** A visão é gerada uma vez por requisição, a partir de um instantâneo de dados, e descartada. Notificação de mudança some; quem decide "o que exibir agora" é o controlador ao montar a resposta.
2. **O controlador é um controlador de entrada da requisição**, não de gestos de mouse. Ele extrai parâmetros, chama o domínio, escolhe a visão e entrega os dados a ela. Duas formas: *controlador de página* (um controlador por página lógica; o mapeamento caminho para tratador é simples de entender) e *controlador frontal* (um único ponto recebe todas as requisições, executa comportamento comum como segurança, localização e escolha de visão por perfil, e despacha para comandos específicos).
3. **A visão é um modelo de página (template).** HTML escrito normalmente, com marcadores resolvidos por chamada que recupera os dados. A visão não deve conter lógica de negócio nem acesso a dados; lógica condicional na visão fica restrita a decisões de exibição.

Quando a navegação entre telas é complexa (assistentes, telas condicionais, escolha baseada em entradas anteriores) e vários controladores repetiriam a mesma lógica de fluxo, extrai-se um *controlador de aplicação*: um ponto central que, dado o contexto, diz qual comando executar no modelo e qual visão exibir (ver [05](./05-estado-validacao-navegacao-testabilidade-e-escolha.md)).

> Nota (posição minoritária): parte da literatura de plataformas de interface declarativa afirma que o controlador "desapareceu" porque os controles tratam sozinhos dispositivos de entrada, e que a lógica de tela migrou para um modelo de visão ([03](./03-modelo-de-apresentacao-e-mvvm.md)). A posição dominante nas fontes de padrões é que o controlador continua existindo como papel; o que mudou é onde ele mora. Registre o papel, não o nome.

## Regras

1. **DEVE** manter a dependência apresentação para domínio, nunca o inverso, e verificá-la por ferramenta de dependências no build. Porque: o domínio fica reutilizável por outras interfaces e testável sem tela.
2. **DEVE** aplicar o teste da interface alternativa a cada regra duvidosa: se uma interface por linha de comando a repetiria, ela vai para o domínio. Porque: evita lógica de negócio presa a uma tecnologia de tela.
3. **DEVE** manter o modelo sem referência a visão ou controlador; a única ligação permitida é uma lista genérica de dependentes. Porque: sem isso o modelo deixa de ser reutilizável e de ser testável isoladamente.
4. **DEVE**, no MVC de interface gráfica, fazer o controlador alterar o modelo e deixar a atualização da visão por conta da notificação. Porque: várias visões do mesmo modelo continuam consistentes sem que o controlador as conheça.
5. **DEVE**, no MVC web, manter o controlador fino: ler e validar a forma da entrada, delegar a um caso de uso ou serviço de domínio, escolher a visão, montar os dados que ela precisa. Porque: regra de negócio num controlador só é executável via requisição HTTP e não é reutilizável.
6. **DEVE** limitar a visão web a renderizar dados já prontos; sem consulta a banco, sem chamada a serviço, sem regra de negócio. Porque: a visão é a parte mais difícil de testar automaticamente.
7. **DEVERIA** usar controlador de página quando cada rota tem tratamento próprio e simples, e controlador frontal quando há comportamento comum a toda requisição (autenticação, autorização grossa, localização, auditoria). Porque: o frontal evita duplicação do comportamento comum e permite mudá-lo em um ponto só.
8. **DEVERIA** extrair um controlador de aplicação quando a mesma lógica de "qual tela vem depois" aparece em vários controladores. Porque: o fluxo deixa de estar espalhado e passa a ser testável como uma máquina de estados.
9. **DEVERIA** entregar à visão web um objeto de dados específico da tela, e não entidades persistentes cruas. Porque: evita carregamento preguiçoso na visão e vazamento de campos internos.
10. **EVITAR** colocar no modelo decisões puramente visuais (cor, ícone, texto de rótulo, ordem de colunas). Porque: o modelo passa a depender da interface; o teste da interface alternativa falha.
11. **EVITAR** usar a palavra "MVC" sem dizer qual: o de interface gráfica (visão observa modelo, um trio por widget) ou o de requisição e resposta (controlador de entrada, visão renderizada uma vez). Porque: as regras de sincronização e de testabilidade diferem.
12. **EVITAR** notificação implícita encadeada entre muitos modelos derivados. Porque: a ordem de atualização fica imprevisível; nesses casos considere o fluxo unidirecional ([04](./04-fluxo-unidirecional-e-mvi.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A interface é de requisição e resposta (página gerada no servidor) | MVC web: controlador de entrada, serviço de domínio, visão de modelo de página | Se há estado de tela vivo e interativo, use MVP, modelo de apresentação ou fluxo unidirecional |
| Poucas rotas, cada uma com tratamento próprio | Controlador de página | Se há comportamento transversal repetido, controlador frontal |
| Todas as requisições passam por autenticação, localização, auditoria | Controlador frontal que despacha para comandos | Controlador de página com filtros declarados se a plataforma os oferece |
| Fluxo de telas condicional ou em etapas | Controlador de aplicação (máquina de estados de navegação) | Redirecionamento simples dentro do controlador de entrada |
| Vários widgets ou janelas exibem o mesmo dado vivo | Modelo ativo com notificação por dependentes | Se a cascata de derivados é grande, estado único com fluxo unidirecional |
| Há lógica de tela não trivial (habilitar, formatar, selecionar) em tela interativa | Introduzir intermediário (apresentador ou modelo de apresentação) | Se a tela é só de leitura, a visão consulta o modelo e basta |

> Nota (posição minoritária): alguns autores preferem sincronização por fluxo explícito justamente por ser fácil de depurar, aceitando o acoplamento do fluxo às telas. É razoável em telas pequenas e de poucas dependências; deixa de ser em telas com muitos campos derivados.

## Checklist

**Ao planejar**

- [ ] A interface é de requisição e resposta ou de estado vivo? Escolhi o MVC correspondente.
- [ ] Listei o que é apresentação e o que é domínio e apliquei o teste da interface alternativa.
- [ ] Defini onde ficam o comportamento transversal de requisição e a lógica de fluxo de telas.
- [ ] Defini o objeto de dados que cada visão recebe.

**Ao revisar**

- [ ] O domínio não importa nada de apresentação (verificado por ferramenta, não por convenção).
- [ ] Controladores não contêm regra de negócio nem consulta direta a banco.
- [ ] Visões não contêm regra de negócio, consulta a banco nem chamada a serviço.
- [ ] O modelo não guarda cor, ícone, rótulo nem formatação.
- [ ] Nenhuma regra de fluxo de navegação está duplicada em controladores diferentes.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Controlador com centenas de linhas, ramos por perfil, cálculos e acesso a dados ("controlador gordo") | Extrair casos de uso ou serviços de domínio; controlador só traduz entrada e escolhe visão |
| Visão com consulta a banco, laços com chamadas a serviço ou cálculos ("visão inteligente") | Mover para o controlador ou serviço e entregar objeto de dados pronto |
| Modelo que referencia classes de visão ou formata texto para tela | Inverter a dependência; formatação passa para a apresentação |
| Mesma regra de "qual é a próxima tela" copiada em vários controladores | Extrair controlador de aplicação |
| Visão que dispara carregamento de associações da entidade ao renderizar | Montar o objeto de dados completo antes de renderizar |
| Cascata de notificações em que atualizar um dado dispara várias atualizações cuja ordem muda o resultado | Estado único e fluxo unidirecional ([04](./04-fluxo-unidirecional-e-mvi.md)) |

## Exemplo agnóstico

MVC de requisição e resposta, controlador de página:

```
tratador GET /pedidos/{id}:                    // controlador
    pedido = servicoDePedidos.obter(id)        // domínio; falha se não existir ou sem permissão
    se pedido é nulo: devolver visao("nao-encontrado", status=404)
    dados = {
        numero:   pedido.numero,
        situacao: rotuloDeSituacao(pedido.situacao),   // decisão visual, fica na apresentação
        itens:    mapear(pedido.itens, i -> {nome: i.nome, total: formatar(i.total)})
    }
    devolver visao("pedido-detalhe", dados)

visao "pedido-detalhe":                        // modelo de página
    <h1>Pedido {{numero}} ({{situacao}})</h1>
    para cada item em itens: <li>{{item.nome}}: {{item.total}}</li>
```

MVC de interface gráfica com modelo ativo:

```
modelo Contador:
    valor = 0
    dependentes = []
    incrementar(): valor += 1; para cada d em dependentes: d.atualizar(aspecto="valor")

visao RotuloDoContador(modelo):
    modelo.dependentes.adicionar(this)
    atualizar(aspecto): se aspecto == "valor": texto = modelo.valor     // consulta, não recebe o dado

controlador BotaoMais(modelo):
    aoClicar(): modelo.incrementar()           // altera o modelo, não a visão
```

## Referências

**Livros**

- Martin Fowler et al., *Patterns of Enterprise Application Architecture*, cap. 14 (Web Presentation) — https://martinfowler.com/books/eaa.html — embasa: existência e escopo do catálogo de padrões de apresentação web (Page Controller, Front Controller, Template View, Application Controller). O texto do capítulo não foi aberto (não aberto: citado por conhecimento consolidado); as regras acima sobre controlador de página, frontal e visão por modelo de página foram confirmadas pelas páginas de catálogo listadas abaixo.

**Artigos/papers**

- Glenn E. Krasner, Stephen T. Pope, *A Cookbook for Using the Model-View-Controller User Interface Paradigm in Smalltalk-80* — https://ics.uci.edu/~dfredmil/ics227-SQ04/papers/KrasnerPope88.pdf — embasa: papéis, mecanismo de dependentes (aviso de mudança e consulta posterior), par visão-controlador, árvore de visões.
- Descrição do MVC no Smalltalk-80 (texto arquivado sem autoria visível na página) — https://discmaster.textfiles.com/file/6326/BURKS_AUG97.ISO/BURKS/LANGUAGE/SMALTALK/MVC.HTM — embasa: modelo passivo versus ativo, um controlador por visão, controlador comandando o modelo, modelo sem acesso direto a visão e controlador.
- Trygve Reenskaug, nota técnica de 10/12/1979 sobre modelo, visão e controlador — https://zenodo.org/records/3676092 — embasa: apenas a data, a autoria e o título da nota original; o conteúdo do PDF não foi lido.

**Blogs**

- Martin Fowler, *GUI Architectures* — https://martinfowler.com/eaaDev/uiArchs.html — embasa: MVC como conjunto de princípios, sincronização por observador versus por fluxo, controlador mudando o modelo e não a visão, lacuna de lógica de apresentação.
- Martin Fowler, *Separated Presentation* — https://martinfowler.com/eaaDev/SeparatedPresentation.html — embasa: regra de dependência apresentação para domínio e teste da interface alternativa.
- John Gossman, *Introduction to Model/View/ViewModel pattern for building WPF apps* — https://learn.microsoft.com/id-id/archive/blogs/johngossman/introduction-to-modelviewviewmodel-pattern-for-building-wpf-apps — embasa: a posição de que o controlador "foi para o segundo plano" em plataformas declarativas.

**Sites/guias de referência**

- Martin Fowler, catálogo PEAA: *Model View Controller* — https://martinfowler.com/eaaCatalog/modelViewController.html — embasa: origem do padrão e remissão ao capítulo 14.
- Martin Fowler, catálogo PEAA: *Page Controller* — https://martinfowler.com/eaaCatalog/pageController.html — embasa: um controlador por página lógica.
- Martin Fowler, catálogo PEAA: *Front Controller* — https://martinfowler.com/eaaCatalog/frontController.html — embasa: ponto único de entrada com comportamento comum e despacho para comandos.
- Martin Fowler, catálogo PEAA: *Template View* — https://martinfowler.com/eaaCatalog/templateView.html — embasa: página com marcadores resolvidos em tempo de execução.
- Martin Fowler, catálogo PEAA: *Application Controller* — https://martinfowler.com/eaaCatalog/applicationController.html — embasa: ponto central de navegação e fluxo de telas.
