---
assunto: "arquitetura-e-estilos"
topico: "06-padroes-de-apresentacao/03-modelo-de-apresentacao-e-mvvm"
resumo: "Modelo de apresentação e MVVM: abstração da tela independente de widgets, com estado de visão, comandos e conversores, ligada à visão por ligação de dados; custos de sincronização e o risco do modelo de visão que vira depósito."
quando_ler: "ao projetar telas em plataformas com ligação de dados, ao decidir onde fica seleção, modo de edição e habilitação de botões, ou ao revisar um modelo de visão que cresceu demais"
relacionados: [arquitetura-e-estilos/06-padroes-de-apresentacao/01-apresentacao-separada-e-mvc, arquitetura-e-estilos/06-padroes-de-apresentacao/02-mvp-visao-passiva-e-controlador-supervisor, arquitetura-e-estilos/06-padroes-de-apresentacao/04-fluxo-unidirecional-e-mvi, arquitetura-e-estilos/06-padroes-de-apresentacao/05-estado-validacao-navegacao-testabilidade-e-escolha, arquitetura-de-clientes, erros-e-validacao]
---
# Modelo de apresentação e MVVM

## Conceitos

**Modelo de apresentação.** Move o estado e o comportamento da visão para uma classe própria, independente dos controles usados na interface. Ele guarda o estado dinâmico da tela (conteúdo de campos, flags de habilitação, seleção, modo de edição), decide a lógica de exibição e trata ações (aplicar, cancelar), delegando o comportamento de domínio ao modelo. Não espelha todos os controles: guarda só o estado que muda durante a interação. A visão apenas exibe esse estado e repassa as ações do usuário. Exemplo canônico: um campo só é habilitado quando uma caixa de seleção está marcada; a regra mora no modelo de apresentação como propriedade derivada, não na visão.

**MVVM** é a formulação desse padrão para plataformas com visão declarativa e ligação de dados. Três papéis:

| Papel | O que é | Conhece |
|---|---|---|
| Modelo | Dados e lógica de domínio, independentes de interface | Nada de visão |
| Visão | Elementos visuais declarados (frequentemente em linguagem declarativa e por ferramenta de design); gerencia dispositivos de entrada | O modelo de visão, só por ligação |
| Modelo de visão ("modelo da visão") | Abstração da visão e também especialização do modelo para ligação: guarda estado de visão (seleção, modos), converte tipos do modelo em tipos de visão, expõe **comandos** | O modelo; **não** referencia a visão |

O mecanismo central é a **ligação de dados**: a visão liga propriedades de seus controles a propriedades do modelo de visão (uma via para exibir; duas vias para editar). Quando o modelo de visão muda uma propriedade, a ligação propaga para a tela; quando o usuário age, um comando do modelo de visão executa. O modelo de visão, nunca a visão, altera os dados do modelo. A visão não sabe que o modelo existe; o modelo de visão e o modelo não sabem que a visão existe.

**Por que não ligar a visão direto ao modelo.** Só um subconjunto pequeno da interface liga direto: tipos do modelo muitas vezes não mapeiam em controles, a interface precisa de operações específicas demais para o modelo, e é preciso um lugar para estado de visão. O modelo de visão assume essas três tarefas.

**Por que a seleção fica no modelo de visão e não nos controles.** Vários controles precisam coordenar-se em torno de uma seleção única; é mais simples ligar todos a uma só representação do que sincronizar controles entre si. Efeito colateral útil: trocar um tipo de controle por outro não exige recopiar a lógica de seleção.

**Relação entre os nomes.** Modelo de apresentação e MVVM são o mesmo padrão com ênfases diferentes: o primeiro enfatiza uma abstração de visão independente de plataforma; o segundo, o uso de recursos padronizados de ligação e comandos de uma plataforma. Em MVC de interface gráfica essa abstração aparece como "modelo da aplicação" entre o domínio e os widgets.

**Sincronização entre visão e modelo de visão.** É necessária, repetitiva e mais fina que a do domínio (nível de campo). Há duas formas de implementá-la:

1. *A visão referencia o modelo de visão e contém o código de sincronização* (ou uma ligação declarativa o faz). O teste foca o modelo de visão; o que a visão tem de lógica é mínimo. É a forma de MVVM.
2. *O modelo de visão observa a visão por interface e contém o código de sincronização.* A visão fica fina e a sincronização é testável, ao custo de acoplamento e de dublês.
Sincronizar grosseiramente (salvar a tela inteira, recarregar a tela inteira) é comum e exige guarda contra laços de atualização infinitos (atualizar propriedade dispara evento que atualiza propriedade).

**Comparação com MVP.** Um apresentador mantém referência à visão e a manipula; um modelo de visão não precisa de referência à visão. A sincronização no modelo de apresentação é por ligação (ou por código no modelo); na visão passiva não existe sincronização, o apresentador seta tudo.

> Nota (posição minoritária): quem trabalha com plataformas que têm o conceito de "controlador de visão" (camada que possui a interface e conversa com o controlador do modelo) enxerga o modelo de visão como o mesmo papel com outro nome; a discordância é de terminologia, não de estrutura.

## Regras

1. **DEVE** manter o modelo de visão sem referência à visão e sem tipos de kit de interface. Porque: é isso que o torna testável sem tela e permite várias visões para o mesmo modelo de visão.
2. **DEVE** expor ao modelo de visão apenas o que a visão precisa, na forma que ela exibe (texto formatado, flags de habilitação, listas de itens de tela), e não entidades de domínio cruas. Porque: conversão de tipo e formatação são responsabilidade do modelo de visão; a visão não deve decidir.
3. **DEVE** colocar no modelo de visão o estado de visão compartilhado entre controles: seleção, modo (visualização ou edição), item em foco, passo atual de um assistente. Porque: uma representação única é mais simples de ligar que controles se coordenando.
4. **DEVE** expor as ações do usuário como comandos (com condição de habilitação) no modelo de visão, e ligar controles a eles. Porque: a visão não precisa de tratador de evento, e a habilitação vira estado testável.
5. **DEVE** garantir que apenas o modelo de visão altera o modelo de domínio. Porque: evita duas origens de verdade.
6. **DEVE** proteger contra laços de atualização: não disparar notificação se o valor não mudou. Porque: ligação em duas vias gera ciclos.
7. **DEVERIA** deixar o arquivo de comportamento da visão (o código por trás da visão) vazio ou limitado a boilerplate; qualquer ramo ali é sinal de lógica fora do lugar. Porque: lógica na visão não tem teste automático.
8. **DEVERIA** decidir se algo pertence à visão ou ao modelo de visão com o teste mental: "consigo testar isto sem criar nenhum objeto de interface?". Se sim, é do modelo de visão. Porque: critério prático e verificável.
9. **DEVERIA** compor telas grandes com modelos de visão filhos, um por região com ciclo de vida próprio. Porque: um modelo de visão por tela inteira tende a virar depósito.
10. **DEVERIA** montar o estado de tela relacionado (lista, carregando, erro, vazio) como um valor único e coerente quando ele puder ficar inconsistente em partes ([04](./04-fluxo-unidirecional-e-mvi.md)). Porque: evita estados impossíveis, como "carregando" e "erro" ao mesmo tempo.
11. **EVITAR** regra de negócio no modelo de visão. Porque: ele passa a ser a camada de domínio de fato e fica preso à tela.
12. **EVITAR** ligação de dados para fluxos complexos de ações encadeadas em que a ordem de atualização importa. Porque: a propagação implícita é difícil de rastrear e depurar; use estado único e fluxo explícito ([04](./04-fluxo-unidirecional-e-mvi.md)).
13. **EVITAR** hierarquia profunda de classes base para modelos de visão. Porque: capacidades comuns (notificação, nome de exibição, fechar) cabem em composição e pequenas bases; hierarquia profunda esconde comportamento.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Plataforma oferece ligação de dados e comandos declarativos | Modelo de visão com ligação | Controlador supervisor ou visão passiva ([02](./02-mvp-visao-passiva-e-controlador-supervisor.md)) |
| A visão é desenhada por outra equipe ou ferramenta de design | Modelo de visão como contrato estável da tela | Apresentador, se a visão é código na mesma equipe |
| Precisa trocar a visão (tema, variante, plataforma) mantendo lógica | Modelo de visão independente de plataforma | Visão passiva com interface |
| Muitos controles dependem da mesma seleção ou modo | Estado de seleção no modelo de visão | Estado local no controle, se só um controle usa |
| Estado de tela com várias partes que mudam juntas (lista, erro, carregando) | Um único valor imutável de estado de tela, exposto como observável | Propriedades independentes, se os dados são de fato independentes |
| Ações encadeadas com efeitos colaterais e ordem importante | Fluxo unidirecional com ações explícitas | Comandos simples no modelo de visão |
| A tela é só leitura e simples | Ligação direta visão para modelo (uma via) | Modelo de visão assim que houver a primeira conversão ou estado de visão |

## Checklist

**Ao planejar**

- [ ] Listei o estado de visão da tela (seleção, modos, habilitações, mensagens) e o atribuí ao modelo de visão.
- [ ] Defini os comandos e a condição de habilitação de cada um.
- [ ] Defini conversões de tipo entre modelo e visão e onde ficam.
- [ ] Defini a granularidade: um modelo de visão por tela, por região ou por item de lista.
- [ ] Defini onde a validação acontece e como erros chegam à visão ([05](./05-estado-validacao-navegacao-testabilidade-e-escolha.md)).

**Ao revisar**

- [ ] O modelo de visão não importa tipos de interface gráfica nem de navegação concreta.
- [ ] Há testes do modelo de visão sem criar nenhum objeto de interface.
- [ ] O código por trás da visão está vazio ou é boilerplate.
- [ ] Não há regra de negócio no modelo de visão.
- [ ] Propriedades não disparam notificação sem mudança; não há laço de atualização.
- [ ] O modelo de visão não ultrapassa o tamanho que uma pessoa lê em uma sentada; senão, dividir.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Modelo de visão com centenas de linhas, dezenas de propriedades, chamadas a banco, regras e navegação ("depósito") | Extrair regras para o domínio, dividir em modelos de visão filhos, mover navegação para um coordenador |
| Modelo de visão com referência à janela, a controles ou a caixas de diálogo | Substituir por interface de serviço de interface (pedir confirmação, mostrar mensagem) e injetar |
| Visão com tratadores de evento e `se` no código por trás | Mover para comandos e propriedades derivadas no modelo de visão |
| Visão ligada direto a entidades de domínio mutáveis | Introduzir o modelo de visão como camada de conversão e de estado |
| Propriedade A altera B, que altera A, e a tela pisca ou trava | Guardar contra notificação sem mudança; reduzir ligação em duas vias; estado único |
| Estados impossíveis: carregando e erro visíveis juntos | Modelar o estado de tela como valor único com variantes exclusivas |
| Hierarquia de classes base de modelos de visão com muitos níveis | Composição; manter só base mínima de notificação |

## Exemplo agnóstico

```
modelo de visão EdicaoDeContato(servico: ServicoDeContatos):
    // estado de visão
    contatoId, nome, email                     observáveis
    modo = "visualizacao"                      observável      // visualização ou edição
    erros = {}                                 observável      // por campo
    salvando = nao                             observável

    // derivadas
    podeSalvar = modo == "edicao" e nao salvando e erros.vazio()

    // comandos (a visão liga botões a eles)
    comando Editar:   executar(): modo = "edicao"
    aoMudar(campo, valor):                           // chamado pela ligação de duas vias
        gravar valor em campo
        erros[campo] = validarFormato(campo, valor)  // sem erro, remove a entrada e reabilita Salvar
    comando Cancelar: executar(): recarregar(); modo = "visualizacao"
    comando Salvar(habilitado: podeSalvar):
        executar():
            erros = validarFormatoDeTodos(nome, email)       // validação de formato; invariantes ficam no domínio
            se erros.vazio():
                salvando = sim
                resultado = servico.atualizar(contatoId, nome, email)
                salvando = nao
                se resultado.falhou: erros = traduzir(resultado.erros)
                senao:               modo = "visualizacao"

visão (declarativa, sem código):
    campoNome.texto       <-> modelo.nome          // duas vias; a mudança passa por aoMudar("nome", valor)
    campoNome.erro        <-  modelo.erros["nome"] // uma via
    botaoSalvar.aoClicar  ->  modelo.Salvar
    botaoSalvar.ativo     <-  modelo.Salvar.habilitado

teste "não permite salvar sem editar":
    m = EdicaoDeContato(servicoFalso)
    afirmar m.Salvar.habilitado == nao
    m.Editar.executar()
    afirmar m.Salvar.habilitado == sim

teste "corrigir o campo reabilita salvar":
    m = EdicaoDeContato(servicoFalso); m.Editar.executar()
    m.aoMudar("email", "x");              afirmar m.Salvar.habilitado == nao
    m.aoMudar("email", "a@exemplo.com");  afirmar m.Salvar.habilitado == sim
```

## Referências

**Livros**

- Martin Fowler et al., *Patterns of Enterprise Application Architecture*, cap. 14 — https://martinfowler.com/books/eaa.html — embasa: contexto dos padrões de apresentação; o modelo de apresentação como padrão aparece em texto separado de Fowler (aberto abaixo) (não aberto: citado por conhecimento consolidado; confirmado pelas fontes abertas).

**Artigos/papers**

- Josh Smith, *Patterns: WPF Apps With The Model-View-ViewModel Design Pattern*, MSDN Magazine, fev. 2009 — https://learn.microsoft.com/en-us/archive/msdn-magazine/2009/february/patterns-wpf-apps-with-the-model-view-viewmodel-design-pattern — embasa: modelo de visão sem referência à visão, ligação e comandos, código por trás vazio, teste sem objetos de interface, validação delegada ao modelo e acrescida no modelo de visão, hierarquia de classes base para capacidades comuns, equivalência com modelo de apresentação.

**Blogs**

- John Gossman, *Introduction to Model/View/ViewModel pattern for building WPF apps* — https://learn.microsoft.com/id-id/archive/blogs/johngossman/introduction-to-modelviewviewmodel-pattern-for-building-wpf-apps — embasa: definição dos três papéis, motivo do modelo de visão (tipos que não mapeiam, operações específicas, estado de visão), seleção como estado de modelo de visão, conversores e comandos.
- Martin Fowler, *Presentation Model* — https://martinfowler.com/eaaDev/PresentationModel.html — embasa: estado e comportamento da visão fora dos controles, formas de sincronização, onde fica o código de sincronização, custos e relação com modelo da aplicação e MVVM.
- Martin Fowler, *GUI Architectures* — https://martinfowler.com/eaaDev/uiArchs.html — embasa: modelo da aplicação como antecessor, comparação com MVP e com a visão humilde.

**Sites/guias de referência**

- Guia de arquitetura da camada de interface para a plataforma móvel de um fornecedor — https://developer.android.com/topic/architecture/ui-layer — embasa: estado de tela como valor único e imutável, objeto de estado único para dados relacionados, modelo de visão como detentor de estado de tela.
