---
assunto: "arquitetura-e-estilos"
topico: "06-padroes-de-apresentacao/04-fluxo-unidirecional-e-mvi"
resumo: "Fluxo unidirecional de dados (estado, ação, redutor) e MVI: a tela como função do estado, mudanças só por ações, e o que isso resolve nas cascatas de atualização dos padrões bidirecionais."
quando_ler: "ao projetar telas com muitos dados derivados ou assíncronos, ao depurar atualizações em cascata de ligação de dados, ou ao escolher entre modelo de visão com ligação e estado único com ações"
relacionados: [arquitetura-e-estilos/06-padroes-de-apresentacao/01-apresentacao-separada-e-mvc, arquitetura-e-estilos/06-padroes-de-apresentacao/03-modelo-de-apresentacao-e-mvvm, arquitetura-e-estilos/06-padroes-de-apresentacao/05-estado-validacao-navegacao-testabilidade-e-escolha, arquitetura-de-clientes, arquitetura-e-estilos/16-event-sourcing, design-de-codigo]
---
# Fluxo unidirecional de dados e MVI

## Conceitos

**Ideia central.** A tela é uma função do estado. O estado muda por um único caminho, em um único sentido: o usuário (ou um evento externo) gera uma **ação** (descrição do que aconteceu); a ação passa por uma lógica de atualização que produz o **próximo estado**; a visão recebe o novo estado e se redesenha. A visão nunca escreve no estado: só emite intenções. Estado desce, eventos sobem.

```
evento do usuário ou do mundo
        |
        v
   ação / intenção   (objeto que descreve o que aconteceu)
        |
        v
   atualização       (estado anterior + ação -> próximo estado; função pura)
        |
        v
   estado único      (fonte única de verdade, imutável por instantâneo)
        |
        v
   visão renderiza   (função do estado)  ----> gera novos eventos (volta ao topo)
```

**O que isso resolve e os padrões bidirecionais não resolvem.** Em arranjos com observação ou ligação em duas vias entre muitos objetos, uma ação do usuário pode alterar um objeto, que notifica outros, que alteram outros, em cadeia. Marcar uma mensagem como lida, por exemplo, atualiza o item, depois a contagem de não lidas, depois o título da aba. A ordem das atualizações e a origem de cada mudança ficam implícitas, e o resultado pode ser imprevisível. O fluxo unidirecional elimina isso por três propriedades:

- **Fonte única de verdade**: o estado inteiro (ou de cada tela) vive em um lugar; dados derivados são calculados a partir dele, não copiados.
- **Estado somente leitura para a visão**: só ações o mudam. Não há escrita escondida em callbacks de visão ou de rede.
- **Mudanças por função pura e em ordem**: dado o mesmo estado e a mesma ação, o resultado é o mesmo. Mudanças acontecem uma a uma, em ordem estrita; isso reduz condições de corrida de atualização.

Consequências práticas: toda mudança é rastreável até uma ação; ações são dados simples e podem ser registradas, serializadas, repetidas (depuração e teste); desfazer e refazer ficam triviais quando o estado é imutável e único; o estado pode ser persistido e restaurado.

**Variações (do mais leve ao mais formal).**

1. **Fluxo unidirecional com detentor de estado** (a forma mais comum em plataformas modernas): um detentor de estado por tela expõe um valor de estado observável e recebe chamadas de eventos como métodos; internamente ele atualiza o estado e o republica. Não há ação como objeto nem redutor formal, mas o sentido do fluxo é o mesmo e o estado é um instantâneo imutável.
2. **Estado único com ações e redutor**: ações são objetos; um redutor puro calcula o novo estado; um armazém de estado guarda e publica. Efeitos colaterais (rede, disco, relógio) ficam fora do redutor, em camada de efeitos que recebe ações e emite novas ações.
3. **Despachante central com armazéns por domínio**: ações passam por um despachante, vários armazéns reagem; armazéns podem depender uns dos outros em hierarquia estrita declarada. Evita ligação em duas vias.
4. **Atualização por mensagens (modelo, visão, atualização)**: modelo é o estado, visão transforma estado em saída, atualização transforma mensagem e estado em novo estado. Visão e atualização são funções puras. A composição vale também para modelo e atualização, não só para visão.
5. **MVI (modelo, visão, intenção)**: formulação em fluxos reativos: *intenção* converte eventos de interface em intenções do usuário; *modelo* converte intenções em estado; *visão* converte estado em saída. É um ciclo fechado de fluxos observáveis; efeitos de entrada e saída são tratados como fluxos.

**Taxonomia útil (para escolher).**

- *Reativa ou passiva*: dados empurrados por fluxos reativos ou passados por funções.
- *Fractal ou não fractal*: o arranjo se repete em cada componente (um componente pode ser embalado e usado dentro de outro) ou depende de orquestradores globais (despachante, armazém único).
- *Funções puras*: redutor, atualização e visão como funções puras facilitam teste e reprodução.

**Estado de tela como valor único.** Dados relacionados (lista, indicador de carregando, mensagens, usuário autenticado, permissões) ficam em um único objeto imutável. Assim, partes inconsistentes não coexistem; propriedades derivadas (por exemplo "pode marcar favorito = autenticado e assinante") são calculadas do mesmo instantâneo. Fluxos separados fazem sentido apenas quando os dados são independentes ou atualizam em frequências muito diferentes.

**Eventos de uma só vez.** Navegar após uma operação, mostrar uma mensagem transitória ou abrir uma caixa de diálogo são efeitos de um disparo. Há duas abordagens: modelá-los como parte do estado ("mensagem pendente", "destino de navegação pendente") que a visão consome e marca como tratado; ou emiti-los por um canal de efeitos separado. O guia de plataforma consultado trata mensagens de erro e gatilhos de navegação como estado consumido pela visão; a vantagem prática é não perder o efeito quando a tela é recriada (ver [05](./05-estado-validacao-navegacao-testabilidade-e-escolha.md)). Os padrões formais de fluxo costumam usar camada de efeitos, então registre qual abordagem o projeto adota.

> Nota (posição minoritária): uma das fontes consultadas, ao comparar arquiteturas unidirecionais, não apresenta o problema "o que o fluxo unidirecional resolve" como tese; descreve só estrutura, taxonomia (fractal) e o ciclo comum. A justificativa acima (cascatas de derivados, rastreabilidade, previsibilidade) vem das documentações dos próprios padrões. Outra divergência: parte da prática aceita um detentor de estado com métodos mutadores (variação 1) como "fluxo unidirecional suficiente"; a corrente formal exige ação como objeto e atualização pura. Adote a variação 1 por padrão; suba para ação e redutor quando precisar de reprodução, desfazer ou trilha de auditoria da interação.

## Regras

1. **DEVE** manter uma única fonte de verdade por tela (ou por região com ciclo de vida próprio) e calcular dados derivados a partir dela. Porque: copias do mesmo dado divergem.
2. **DEVE** tornar o estado exposto à visão somente leitura; só o detentor de estado ou o armazém o altera. Porque: escrita da visão cria uma segunda origem de verdade.
3. **DEVE** representar o estado como instantâneo imutável (novo objeto a cada mudança). Porque: garante o que a tela mostra num dado instante e permite comparação e desfazer.
4. **DEVE** manter a função de atualização pura (sem rede, disco, relógio, aleatoriedade, nem mutação da entrada). Porque: é o que permite testar por tabela de entrada e saída e reproduzir sequências.
5. **DEVE** tratar efeitos colaterais fora da atualização: um efeito recebe ação, executa, e devolve uma nova ação com o resultado. Porque: preserva a pureza e deixa o assíncrono testável.
6. **DEVE** modelar carregando, erro, vazio e sucesso como variantes mutuamente exclusivas do estado ou como campos validados por invariante. Porque: elimina estados impossíveis.
7. **DEVE** expor à visão ações com nome de intenção do usuário (`marcarFavorito`, `enviar`), e não setters de campo. Porque: a descrição "o que aconteceu" é o que torna a trilha legível.
8. **DEVERIA** colocar o estado compartilhado em um único ponto alto da árvore de componentes e passar valores para baixo. Porque: componentes descendentes ficam puros; vários pontos de entrada de dados tornam depuração mais difícil.
9. **DEVERIA** fazer o detentor de estado seguro para chamar do fluxo principal de interface: operações longas movem-se a segundo plano dentro dele. Porque: a visão não deve bloquear.
10. **DEVERIA** usar ação como objeto e redutor quando houver requisito de reproduzir sessão, desfazer, ou auditar interação. Porque: a variação 1 não entrega isso sem custo extra.
11. **EVITAR** ligação em duas vias entre visão e estado em telas com dados derivados. Porque: reintroduz a cascata que o padrão existe para evitar.
12. **EVITAR** um armazém global para estado que só uma tela usa. Porque: acopla telas, aumenta o raio de uma mudança e segura memória.
13. **EVITAR** estado de tela grande demais que força redesenho de tudo a cada campo. Porque: sem diferenciação de mudanças, qualquer emissão atualiza todos os elementos; separe partes independentes ou compare antes de emitir.
14. **EVITAR** padrão formal (despachante, redutores, efeitos) para tela com um formulário simples. Porque: o custo em código supera o benefício.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Tela com poucos dados derivados e sem assincronia complexa | Modelo de visão com ligação ([03](./03-modelo-de-apresentacao-e-mvvm.md)) ou visão supervisionada ([02](./02-mvp-visao-passiva-e-controlador-supervisor.md)) | Fluxo unidirecional com detentor de estado |
| Muitos dados derivados, assíncronos e interdependentes | Estado único com fluxo unidirecional | Ligação direta, se as dependências forem poucas e de uma via |
| Precisa reproduzir sessão, desfazer, trilha de auditoria de interação | Ação como objeto, redutor puro, armazém | Detentor de estado com métodos |
| Interface baseada em fluxos reativos já presentes na plataforma | MVI com fluxos observáveis | Redutor síncrono simples |
| Componentes devem ser reutilizáveis e aninháveis | Arranjo fractal (atualização por mensagens ou MVI por componente) | Armazém global, aceitando o acoplamento |
| Estado de uma tela é local e descartável | Estado local ao detentor da tela | Armazém global só para dado realmente compartilhado entre telas |
| Eventos de disparo único (navegar, mensagem) | Estado consumível, marcado como tratado | Canal de efeitos separado se a plataforma o oferece de modo confiável |

## Checklist

**Ao planejar**

- [ ] Defini o estado de cada tela como um valor único com todas as variantes (carregando, erro, vazio, dados).
- [ ] Listei as ações como intenções do usuário e eventos externos (resposta de rede, relógio).
- [ ] Decidi o grau do padrão (detentor de estado, redutor, MVI) e o motivo.
- [ ] Defini onde ficam os efeitos colaterais e como o resultado volta como ação.
- [ ] Defini como efeitos de uma vez (navegação, mensagem) sobrevivem à recriação da tela.

**Ao revisar**

- [ ] A visão só lê estado e emite ações; não há escrita direta.
- [ ] A função de atualização é pura e tem teste de tabela (estado, ação, estado esperado).
- [ ] Não há duas cópias do mesmo dado em estados diferentes.
- [ ] Estados impossíveis não são representáveis.
- [ ] Efeitos e assincronia estão fora da atualização e são cancelados quando a tela some.
- [ ] Não existe ligação em duas vias na tela com derivados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Redutor que chama rede, grava em disco ou lê o relógio | Mover para camada de efeitos; o redutor só calcula |
| Estado mutado no lugar (`estado.itens.adicionar(x)`) | Criar novo estado a cada mudança |
| Visão que altera campo do estado diretamente | Emitir ação; o dono do estado altera |
| Dois fluxos de estado (lista e contador) que ficam dessincronizados | Fundir em um único estado com o contador derivado |
| Dezenas de ações finas por campo sem significado de domínio | Agrupar em intenções do usuário |
| Armazém global com tudo, inclusive estado local de formulário | Estado local por tela; global só para dado compartilhado |
| Efeito de uma vez (navegação) repetido após recriar a tela | Estado consumível com marca de tratado |
| Estado gigante que redesenha tela inteira por mudança de um campo | Separar partes independentes; comparar antes de emitir |

## Exemplo agnóstico

Redutor puro com efeitos externos:

```
estado Tela:
    carregando: booleano
    itens: lista<Item>
    erro: texto ou nulo
    destinoPendente: destino ou nulo           // efeito de uma vez como estado

ações: Abriu(categoria) | Carregou(itens) | Falhou(mensagem) | Tocou(item) | Navegou

reduzir(estado, ação) -> Tela:                 // pura
    escolher ação:
        Abriu:     retornar copia(estado, carregando=sim, erro=nulo)
        Carregou:  retornar copia(estado, carregando=nao, itens=ação.itens)
        Falhou:    retornar copia(estado, carregando=nao, erro=ação.mensagem)
        Tocou:     retornar copia(estado, destinoPendente=detalhe(ação.item))
        Navegou:   retornar copia(estado, destinoPendente=nulo)      // visão avisou que tratou

efeito(ação, enviar):                          // impuro, fora do redutor
    se ação é Abriu:
        tentar: enviar(Carregou(repositorio.listar(ação.categoria)))
        falhou: enviar(Falhou(mensagemDe(erro)))

ciclo:
    estado = reduzir(estado, ação); publicar(estado)
    efeito(ação, enviar=processar)

visão(estado):
    se estado.carregando: mostrarProgresso()
    se estado.erro != nulo: mostrarMensagem(estado.erro)
    mostrarLista(estado.itens)
    se estado.destinoPendente != nulo: navegar(estado.destinoPendente); emitir(Navegou)

teste "falha limpa carregando":
    afirmar reduzir(Tela(carregando=sim), Falhou("x")) == Tela(carregando=nao, erro="x")
```

## Referências

**Livros**

- Martin Fowler et al., *Patterns of Enterprise Application Architecture*, cap. 14 — https://martinfowler.com/books/eaa.html — embasa: papel do controlador de entrada e da separação entre entrada, lógica e visão que o fluxo unidirecional reorganiza; o capítulo não foi aberto (não aberto: citado por conhecimento consolidado); a distinção entre sincronização por observador e por fluxo vem de *GUI Architectures*, aberto abaixo.

**Artigos/papers**

- Glenn E. Krasner, Stephen T. Pope, *A Cookbook for Using the Model-View-Controller User Interface Paradigm in Smalltalk-80* — https://ics.uci.edu/~dfredmil/ics227-SQ04/papers/KrasnerPope88.pdf — embasa: o mecanismo de notificação a dependentes que, quando encadeado, origina as cascatas que o fluxo unidirecional evita.

**Blogs**

- André Staltz, *Unidirectional User Interface Architectures* — https://staltz.com/unidirectional-user-interface-architectures.html — embasa: taxonomia (fractal, passiva ou reativa, funções puras), ciclo comum evento, ação, estado, saída, e a formulação MVI.
- Martin Fowler, *GUI Architectures* — https://martinfowler.com/eaaDev/uiArchs.html — embasa: sincronização por observador versus por fluxo e o custo de comportamento implícito.

**Sites/guias de referência**

- Documentação do Flux, visão aprofundada — https://facebookarchive.github.io/flux/docs/in-depth-overview — embasa: origem do padrão no problema de cascata de atualizações em MVC, despachante, armazéns, regras (fluxo em um só sentido, estado só em armazéns, dependência entre armazéns em hierarquia estrita, controladores de visão no topo).
- Documentação do Redux, três princípios — https://redux.js.org/understanding/thinking-in-redux/three-principles — embasa: fonte única de verdade, estado somente leitura mudado por ações, mudanças por redutores puros, rastreabilidade, repetição e desfazer.
- Guia do Elm, arquitetura — https://guide.elm-lang.org/architecture/ — embasa: modelo, visão e atualização, mensagens, e a nota de que esse arranjo inspirou o Redux.
- Guia de arquitetura da camada de interface da plataforma móvel Android — https://developer.android.com/topic/architecture/ui-layer — embasa: estado como instantâneo imutável, estado único para dados relacionados, "estado desce, eventos sobem", detentor de estado, consumo de eventos de navegação como estado, segurança de fluxo principal, diferenciação de emissões.
