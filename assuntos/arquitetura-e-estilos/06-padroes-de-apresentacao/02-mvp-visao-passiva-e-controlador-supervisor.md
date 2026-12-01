---
assunto: "arquitetura-e-estilos"
topico: "06-padroes-de-apresentacao/02-mvp-visao-passiva-e-controlador-supervisor"
resumo: "MVP e suas duas variações de tela (visão passiva e controlador supervisor): o apresentador no nível da tela, a visão reduzida a uma interface, e o preço em código e em testabilidade de cada variação."
quando_ler: "ao projetar telas interativas sem mecanismo de ligação de dados, ao decidir quanto da sincronização fica na visão, ou ao tornar testável a lógica de uma tela que hoje só roda com a interface gráfica"
relacionados: [arquitetura-e-estilos/06-padroes-de-apresentacao/01-apresentacao-separada-e-mvc, arquitetura-e-estilos/06-padroes-de-apresentacao/03-modelo-de-apresentacao-e-mvvm, arquitetura-e-estilos/06-padroes-de-apresentacao/05-estado-validacao-navegacao-testabilidade-e-escolha, testes-e-qualidade, design-de-codigo]
---
# MVP: visão passiva e controlador supervisor

## Conceitos

**MVP** generaliza o MVC separando o modelo da *apresentação* (visão mais controle) e elevando o controlador do nível do widget para o nível da tela ou do componente. O papel que sobra é o **apresentador**: interpreta eventos e gestos do usuário e aplica a lógica que os mapeia para operações sobre o modelo. Na formulação original do MVP, a pergunta "como eventos viram mudanças nos dados" é respondida por *interactors* (rastreio de mouse, teclado), e a pergunta "como junto tudo" é respondida pelo apresentador; o modelo é decomposto em dado, *seleções* (subconjuntos do dado que o usuário aponta) e *comandos* (operações sobre seleções, o que facilita desfazer e refazer).

Em práticas posteriores de MVP, o apresentador é tipicamente um objeto por tela. A visão é um contêiner de widgets que repassa eventos ao apresentador. Há três decisões que distinguem as variações:

1. Quem trata a entrada do usuário? Sempre o apresentador (a visão só repassa o evento, sem decidir nada).
2. Onde mora a lógica de exibição (habilitar botão, mostrar mensagem, escolher cor por categoria)? No apresentador, se for a variação passiva; dividida, se for a supervisora.
3. Como a visão recebe os dados? O apresentador seta os widgets (visão passiva) ou a visão se liga declarativamente ao modelo para os casos simples (controlador supervisor).

**Visão passiva.** A visão é "completamente passiva": não se atualiza a partir do modelo e não contém lógica. Visão e modelo não dependem um do outro. O apresentador atualiza o modelo e depois **recarrega** a visão: busca os dados necessários e seta cada widget. A sincronização é grosseira (qualquer mudança recarrega a tela inteira). O apresentador acessa a visão por uma **interface estreita** (porta de acesso à janela), de modo que um dublê substitua a janela real em teste. É o caso extremo do princípio de objeto humilde: o código difícil de testar (widgets) é reduzido ao mínimo e todo comportamento vai para objetos testáveis.

**Controlador supervisor.** A visão cuida do mapeamento simples e declarativo entre widgets e propriedades do modelo, geralmente por ligação de dados. O apresentador entra só onde a ligação não dá conta: lógica de exibição condicional (por exemplo, mudar a cor de um campo conforme uma categoria que o modelo calcula). Princípio: "deixe a visão fazer o máximo e só intervenha quando há lógica mais complexa". O apresentador pode acessar a visão diretamente ou por interface. Continua acoplado à sua tela; o benefício principal é testar a lógica complexa sem a interface gráfica.

**Quadro comparativo.**

| Aspecto | Visão passiva | Controlador supervisor |
|---|---|---|
| Quem seta os widgets | Apresentador, todos | Visão (casos simples, por ligação); apresentador (casos complexos) |
| Sincronização | Explícita e grosseira (recarregar a tela) | Declarativa na visão; fina |
| Código no apresentador | Maior | Menor |
| Lógica sem teste automático | Praticamente nenhuma | O mapeamento declarativo da visão |
| Exige interface estreita de visão | Sim, obrigatória | Recomendada |
| Depende de mecanismo de ligação da plataforma | Não | Sim |
| Legibilidade e depuração | Alta (explícito, sem observador) | Média (parte do comportamento está em declarações) |

O **modelo de apresentação** ([03](./03-modelo-de-apresentacao-e-mvvm.md)) é a terceira opção para manter a visão humilde; sua cobertura de teste é comparável à do controlador supervisor, e a escolha entre elas é em boa parte de preferência e de suporte da plataforma.

> Nota (posição minoritária): fontes diferem quanto ao ganho real de testabilidade da visão passiva sobre as demais; uma delas chama a diferença de "julgamento". Adote visão passiva quando o custo de uma falha no mapeamento da visão for alto ou a plataforma não oferecer ligação confiável; senão, o ganho marginal raramente paga o código extra.

## Regras

1. **DEVE** definir uma interface de visão por tela, expressa em termos do que a tela mostra e do que o usuário pode fazer ("mostrar erro de campo", "habilitar envio"), e não em tipos de widget. Porque: permite trocar a tecnologia de interface e usar dublê em teste.
2. **DEVE** manter o apresentador sem importar nada do kit de widgets. Porque: se importar, o teste exige a interface gráfica e o padrão perde o objetivo.
3. **DEVE** reduzir a visão a: repassar eventos ao apresentador sem decisão, e exibir o que lhe mandaram. Porque: o código que sobra na visão é o que não tem teste automático.
4. **DEVE** concentrar no apresentador a lógica de exibição que depende de estado do modelo (habilitar, mensagens, estados vazios, indicador de progresso). Porque: é lógica de apresentação com defeito frequente e merece teste.
5. **DEVE** fazer o apresentador alterar o modelo e então atualizar a visão (ou se inscrever em mudança do modelo, se houver). Porque: a visão nunca deve ser a origem de verdade.
6. **DEVERIA** escolher visão passiva quando: a plataforma não oferece ligação de dados, a testabilidade total é requisito, ou o custo de falha na tela é alto. Porque: elimina o mapeamento sem teste.
7. **DEVERIA** escolher controlador supervisor quando a plataforma oferece ligação declarativa confiável e a lógica complexa é minoria. Porque: escreve-se menos código e a visão continua fina.
8. **DEVERIA** soltar a referência do apresentador à visão quando a tela é destruída ou desanexada. Porque: tela com vida mais curta que o apresentador causa vazamento e atualização de tela que não existe mais.
9. **EVITAR** um apresentador que cresce para centenas de linhas por acumular regras de negócio. Porque: regra de negócio pertence ao domínio ([01](./01-apresentacao-separada-e-mvc.md)).
10. **EVITAR** o apresentador chamar a visão com tipos de interface gráfica (cores concretas, componentes). Porque: acopla o apresentador à tecnologia e quebra o teste sem a tela.
11. **EVITAR** compartilhar um único apresentador entre telas sem relação. Porque: o apresentador deixa de refletir uma tela e vira depósito.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Plataforma sem ligação de dados (ou ligação instável) | Visão passiva | Controlador supervisor ou modelo de apresentação |
| Testar toda a lógica de tela é requisito (regulado, tela crítica) | Visão passiva | Controlador supervisor, aceitando mapeamento sem teste |
| Ligação declarativa disponível e a maior parte dos campos é espelho do modelo | Controlador supervisor | Visão passiva |
| Mesma lógica deve valer para várias visões diferentes da mesma tela | Considerar modelo de apresentação ([03](./03-modelo-de-apresentacao-e-mvvm.md)) | Apresentador por tela |
| A tela tem poucos campos e nenhuma lógica condicional | Visão que consulta o modelo, sem intermediário | Introduzir o apresentador quando surgir a primeira regra condicional |
| Recarregar a tela inteira a cada mudança é lento ou perde o foco/rolagem | Controlador supervisor ou atualização parcial no apresentador | Visão passiva com recarga total |

## Checklist

**Ao planejar**

- [ ] Defini a interface da visão em termos de intenção da tela, sem tipos de widget.
- [ ] Decidi a variação (passiva ou supervisora) e registrei o motivo: ligação disponível, testabilidade exigida.
- [ ] Defini quando o apresentador é criado, anexado, desanexado e destruído.
- [ ] Defini que parte da lógica mora no apresentador e que parte vai para o domínio.

**Ao revisar**

- [ ] O apresentador não importa tipos do kit de widgets.
- [ ] Há teste do apresentador com dublê da visão cobrindo: estado inicial, evento válido, evento inválido, erro do domínio.
- [ ] A visão não contém `se`, laços nem cálculo além de formatação trivial.
- [ ] Nenhuma regra de negócio está no apresentador.
- [ ] Nenhuma referência do apresentador à visão sobrevive à destruição da tela.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Apresentador com regras de negócio, acesso a dados e formatação ("controlador gordo" em versão MVP) | Mover regra para o domínio; deixar só decisão de exibição |
| Visão com condicionais que decidem o que mostrar ("visão inteligente") | Mover a decisão para o apresentador e expô-la como operação da interface da visão |
| Interface da visão com um método por widget (`setTextoDoCampoX`) | Reescrever em termos de intenção (`mostrarErro(campo, mensagem)`) |
| Apresentador que só repassa chamadas (cada método delega e nada decide) | Reavaliar: talvez a tela dispense apresentador, ou a lógica esteja em outro lugar |
| Teste do apresentador exige iniciar a interface gráfica | Reintroduzir a interface estreita de visão e usar dublê |
| Tela atualizada após ser fechada | Desanexar o apresentador no fim da vida da tela |

## Exemplo agnóstico

Visão passiva, tela de entrada com dois campos:

```
interface TelaEntrada:
    lerUsuario(): texto
    lerSenha(): texto
    mostrarErro(mensagem)
    habilitarEnvio(sim: booleano)
    mostrarProgresso(sim: booleano)
    irPara(destino)                              // navegação como intenção; ver 05

apresentador Entrada(tela: TelaEntrada, autenticacao: ServicoDeAutenticacao):
    aoMudarCampos():
        tela.habilitarEnvio(tela.lerUsuario() != "" e tela.lerSenha() != "")

    aoEnviar():
        tela.mostrarProgresso(sim)
        resultado = autenticacao.entrar(tela.lerUsuario(), tela.lerSenha())
        tela.mostrarProgresso(nao)
        se resultado.falhou: tela.mostrarErro(mensagemPara(resultado.motivo))
        senao:               tela.irPara(destino="inicio")

teste "habilita envio só com os dois campos preenchidos":
    tela = TelaFalsa(usuario="ana", senha="")
    Entrada(tela, autenticacaoFalsa).aoMudarCampos()
    afirmar tela.envioHabilitado == nao
    tela.senha = "x"; apresentador.aoMudarCampos()
    afirmar tela.envioHabilitado == sim
```

## Referências

**Livros**

- Martin Fowler et al., *Patterns of Enterprise Application Architecture*, cap. 14 — https://martinfowler.com/books/eaa.html — embasa: contexto do catálogo de padrões de apresentação; as variações de MVP desta página vêm dos textos de Fowler abertos abaixo (não aberto: citado por conhecimento consolidado; confirmado pelas fontes abertas).

**Artigos/papers**

- Mike Potel, *MVP: Model-View-Presenter, The Taligent Programming Model for C++ and Java* (Taligent, 1996) — https://www.wildcrest.com/Potel/Portfolio/mvp.pdf — embasa: origem do MVP, separação modelo versus apresentação, seleções, comandos, interactors e o apresentador como controlador elevado ao nível da aplicação.
- Josh Smith, *Patterns: WPF Apps With The Model-View-ViewModel Design Pattern*, MSDN Magazine, fev. 2009 — https://learn.microsoft.com/en-us/archive/msdn-magazine/2009/february/patterns-wpf-apps-with-the-model-view-viewmodel-design-pattern — embasa: descrição de MVP como "o apresentador liga visão e modelo, preenche a visão, reage à entrada e valida" e a diferença para o modelo de visão, que não referencia a visão.

**Blogs**

- Martin Fowler, *Passive View* — https://martinfowler.com/eaaDev/PassiveScreen.html — embasa: visão totalmente passiva, recarga grosseira, interface de acesso (gateway) para dublê, testabilidade, custo em código.
- Martin Fowler, *Supervising Controller* — https://martinfowler.com/eaaDev/SupervisingPresenter.html — embasa: divisão entre ligação declarativa na visão e lógica complexa no controlador, comparação com visão passiva.
- Martin Fowler, *GUI Architectures* — https://martinfowler.com/eaaDev/uiArchs.html — embasa: variações de MVP, apresentador no nível da tela, comparação de testabilidade das três opções de visão humilde.
- Martin Fowler, *Humble Object* — https://martinfowler.com/bliki/HumbleObject.html — embasa: princípio de reduzir o código difícil de testar ao mínimo e mover comportamento para objetos testáveis.
