---
assunto: arquitetura-e-estilos
topico: 06-padroes-de-apresentacao/05-estado-validacao-navegacao-testabilidade-e-escolha
resumo: Onde ficam estado de tela, validação de formulário e navegação em cada padrão de apresentação, o que cada padrão permite testar sem interface gráfica, e critérios para escolher o padrão conforme plataforma e mecanismo de ligação.
quando_ler: ao decidir qual padrão de apresentação adotar, ao colocar validação e navegação numa tela nova, ou ao avaliar por que a lógica de uma tela não é testável
relacionados: [arquitetura-e-estilos/06-padroes-de-apresentacao/01-apresentacao-separada-e-mvc, arquitetura-e-estilos/06-padroes-de-apresentacao/02-mvp-visao-passiva-e-controlador-supervisor, arquitetura-e-estilos/06-padroes-de-apresentacao/03-modelo-de-apresentacao-e-mvvm, arquitetura-e-estilos/06-padroes-de-apresentacao/04-fluxo-unidirecional-e-mvi, arquitetura-e-estilos/02-arquitetura-em-camadas, testes-e-qualidade, erros-e-validacao, arquitetura-de-clientes]
---
# Estado de tela, validação, navegação, testabilidade e critérios de escolha

## Conceitos

**Tipos de lógica que uma tela mistura.**

- *Lógica de negócio*: implementa requisitos sobre os dados (marcar favorito, calcular total, aplicar desconto). Vive no domínio, nunca na camada de apresentação.
- *Lógica de apresentação* (de comportamento de interface): como exibir mudanças de estado (que texto mostrar, quando habilitar um botão, quando exibir "vazio"). Vive no intermediário (apresentador, modelo de visão ou detentor de estado).
- *Lógica de interface gráfica pura* (que depende do kit de widgets): obter recursos de plataforma, abrir diálogo nativo, animar. Vive na visão ou em objeto auxiliar acoplado ao ciclo de vida da visão. Um detentor de estado simples, que acompanha o ciclo de vida da interface, pode abrigar lógica dependente de plataforma; o intermediário de vida longa não deve.

**Estado de tela.** Tudo o que a tela precisa para renderizar: dados a exibir, indicadores (carregando, enviando), erros e mensagens, seleção, modo, campos de formulário em edição. Dois tempos de vida:

- *Estado efêmero de interface* (posição de rolagem, foco, animação em curso): pertence à visão.
- *Estado de tela* (o que o usuário vê como resultado de dados e interações): pertence ao intermediário, e deve sobreviver à recriação da visão (mudança de orientação, tema, idioma, retorno de segundo plano) quando a plataforma recria telas.
- *Estado durável* (dados do usuário que persistem): pertence ao domínio e à persistência, não à tela.

**Onde cada padrão põe estado de tela, validação e navegação.**

| Aspecto | MVC web (requisição e resposta) | MVC de interface gráfica | Visão passiva | Controlador supervisor | Modelo de visão (MVVM) | Fluxo unidirecional / MVI |
|---|---|---|---|---|---|---|
| Estado de tela | Reconstruído a cada requisição a partir do modelo e de sessão ou parâmetros | Nos modelos observados e nos widgets | No apresentador (e no modelo) | Divide-se: ligação na visão, estado complexo no apresentador | No modelo de visão (propriedades observáveis) | No estado único imutável |
| Validação de formato e de campo | No controlador de entrada antes de chamar o domínio; erros voltam na visão | No controlador do widget ou no modelo | No apresentador | No apresentador (ou ligação declarativa de validação na visão) | No modelo de visão, delegando ao modelo as regras de domínio | Na função de atualização (erros no estado) ou no efeito |
| Validação de invariantes de negócio | Domínio | Domínio | Domínio | Domínio | Domínio | Domínio |
| Navegação | Controlador de entrada ou controlador de aplicação escolhe a próxima visão | Controlador do widget abre outra janela ou troca visão | Apresentador pede à visão (intenção: "ir para X") | Apresentador pede à visão | Modelo de visão emite intenção ou usa serviço de navegação; coordenador | Destino como parte do estado ou efeito emitido |
| Condição de habilitação | Decidida ao gerar a visão | Código de widget, ou controlador | Apresentador | Visão (simples) ou apresentador | Comando com condição de execução | Derivada do estado |

**Validação em camadas.** Três níveis com responsabilidades distintas: (1) *formato e preenchimento* (obrigatório, tamanho, formato de e-mail, número parseável) na apresentação, para resposta rápida; (2) *invariantes e regras de negócio* (valor máximo, duplicidade, permissão) no domínio, sempre, porque a apresentação pode ser contornada; (3) *validação no servidor ou na fronteira* sempre repetida em cliente remoto. O erro é descrito em dados (campo, código, mensagem), e a apresentação decide como exibi-lo. O modelo de visão pode ter validação própria para propriedades que só existem na tela e delegar o resto ao modelo. Assunto geral de validação: [erros-e-validacao](../../erros-e-validacao/).

**Estado de formulário.** Cinco coisas que costumam ser esquecidas: valor atual de cada campo (rascunho), valor original (para saber se mudou), erros por campo, flags de interação (tocado, enviando) e condição de envio derivada. Tudo isso é estado de tela, não do domínio. O rascunho só atinge o modelo no envio bem-sucedido.

**Navegação.** Dois sub-problemas: *decidir para onde ir* (regra: após salvar vai à lista; sem permissão vai ao login) e *executar a transição* (mecanismo de plataforma). Decidir é lógica de apresentação e deve ser testável; executar é da visão. Formas:

- *Intenção emitida*: o intermediário diz "ir para detalhe do item 7" por uma interface ou por um valor; a visão traduz em transição.
- *Estado*: um campo de estado "destino pendente" consumido e limpo pela visão.
- *Coordenador ou controlador de aplicação*: objeto que conhece o grafo de telas e as regras de fluxo; as telas só pedem "concluí" ou "cancelei". Indicado quando o fluxo é condicional ou em etapas; quando a mesma lógica de "qual vem depois" se repetiria em muitas telas ([01](./01-apresentacao-separada-e-mvc.md)).
- No MVC web, a navegação é o próprio controlador de entrada devolvendo outra visão ou um redirecionamento; para fluxos longos, controlador de aplicação.

**Testabilidade, por padrão.** O critério é: que parte da lógica de tela executa sem iniciar a interface gráfica?

| Padrão | Testável sem tela | Fica sem teste automático |
|---|---|---|
| MVC web | Controlador de entrada, com requisição simulada e visão substituída | Template renderizado (verificável com teste de renderização, mas não é unidade) |
| MVC de interface gráfica | Modelo; controlador só se desacoplado do kit | Lógica de exibição espalhada entre visão e controlador |
| Visão passiva | Todo o apresentador (com dublê da visão) | Praticamente nada: visão sem lógica |
| Controlador supervisor | Lógica complexa no apresentador | O mapeamento declarativo da visão |
| Modelo de visão | Estado, comandos, conversões, validação | A ligação declarativa entre visão e propriedades |
| Fluxo unidirecional | Redutor puro por tabela, efeitos com dublês, estado exposto | Renderização a partir do estado (função simples) |

> Nota (posição minoritária): a vantagem de testabilidade de uma variação sobre outra (visão passiva versus modelo de apresentação versus controlador supervisor) é descrita nas fontes como "julgamento"; a diferença real depende de quanto mapeamento ficaria na visão e de o time testar a ligação por teste de interface. Para a maioria dos casos, as três dão cobertura equivalente da lógica que importa.

**Critérios de escolha.**

- *Mecanismo de ligação de dados confiável e declarativo*: modelo de visão ou controlador supervisor.
- *Sem ligação ou com ligação frágil*: visão passiva.
- *Interface por página gerada no servidor*: MVC web.
- *Muitos derivados, assincronia e interdependência entre dados*: fluxo unidirecional.
- *Visão feita por outro perfil (design) ou trocável*: modelo de visão.
- *Equipe e plataforma têm convenção forte*: seguir a convenção da plataforma, que costuma já definir um intermediário por tela.
Padrões não são excludentes: é comum um modelo de visão cujo estado é um valor único e imutável atualizado por métodos (fluxo unidirecional leve); ou MVC web no servidor com um componente cliente em fluxo unidirecional (componentização e gerência de estado no cliente: [arquitetura-de-clientes](../../arquitetura-de-clientes/)).

## Regras

1. **DEVE** classificar cada decisão de tela como negócio, apresentação ou interface pura antes de decidir o lugar. Porque: erra-se menos quando a pergunta é "que tipo de lógica é esta?".
2. **DEVE** manter o estado de tela no intermediário, e o estado efêmero de interface na visão. Porque: o intermediário é testável e pode sobreviver à recriação da visão.
3. **DEVE** repetir no domínio toda validação que protege invariantes, mesmo quando a apresentação já validou. Porque: a apresentação pode ser contornada.
4. **DEVE** validar formato e preenchimento na apresentação para resposta imediata, descrevendo o erro por campo em dados (campo, código, mensagem). Porque: a visão exibe sem decidir.
5. **DEVE** guardar rascunho de formulário no estado de tela e só enviá-lo ao domínio no envio. Porque: cancelar não deixa estado sujo no modelo.
6. **DEVE** decidir a navegação no intermediário (testável) e executar a transição na visão ou em serviço de navegação. Porque: a regra "para onde vai" é lógica de apresentação.
7. **DEVE** garantir que efeitos de disparo único (navegação, mensagem transitória) sejam consumidos uma vez e não repitam quando a tela é recriada. Porque: efeito repetido é bug visível.
8. **DEVERIA** extrair coordenador ou controlador de aplicação quando o fluxo de telas é condicional, em etapas ou compartilhado. Porque: concentra o grafo de navegação e permite testá-lo.
9. **DEVERIA** usar a convenção do padrão que a plataforma já oferece em vez de importar outro por gosto. Porque: a plataforma resolve ciclo de vida, ligação e navegação conforme sua convenção.
10. **DEVERIA** medir a testabilidade pela pergunta "que parte da lógica de tela roda sem iniciar interface gráfica?", e registrar a resposta na revisão. Porque: critério objetivo e comparável entre padrões.
11. **EVITAR** validação apenas na apresentação. Porque: segurança e integridade não podem depender do cliente.
12. **EVITAR** navegação por chamada direta a tipos de tela concretos dentro do intermediário. Porque: acopla o intermediário à interface e quebra o teste sem tela.
13. **EVITAR** estado de tela duplicado entre visão e intermediário (por exemplo, texto do campo em ambos sem ligação). Porque: duas origens de verdade divergem.
14. **EVITAR** misturar dois padrões na mesma tela sem fronteira clara. Porque: ninguém sabe onde está a lógica.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Ligação de dados declarativa e confiável existe | Modelo de visão (ou controlador supervisor se a plataforma é orientada a eventos) | Visão passiva |
| Página gerada no servidor, sem estado vivo | MVC web com controlador de entrada fino | Se há trechos interativos ricos, componente cliente com fluxo unidirecional |
| Regras de validação de formato | Apresentação (resposta rápida) + domínio (invariantes) | Só domínio, se a resposta rápida não é requisito |
| Fluxo de telas condicional ou em etapas | Controlador de aplicação ou coordenador | Intenção emitida simples ao concluir |
| Efeito de disparo único (navegar, mensagem) | Estado consumível ou canal de efeitos com garantia de entrega única | Chamada direta, só se a tela nunca é recriada |
| Estado de tela precisa sobreviver à recriação da visão | Mantê-lo no intermediário com vida mais longa que a visão | Guardar na visão só se for efêmero |
| Time quer teste unitário de toda a lógica de tela | Visão passiva ou fluxo unidirecional | Modelo de visão ou supervisor, com teste de interface para o mapeamento |
| Tela trivial (leitura, poucos campos) | Sem intermediário, visão consulta o modelo | Introduzir intermediário ao surgir a primeira regra condicional |

## Checklist

**Ao planejar**

- [ ] Escolhi o padrão pela plataforma, pelo mecanismo de ligação e pela complexidade de estado.
- [ ] Listei o estado de tela, o efêmero e o durável, e atribuí cada um ao seu dono.
- [ ] Defini onde cada nível de validação roda e como o erro é descrito.
- [ ] Defini como a navegação é decidida e executada, e quem a testa.
- [ ] Defini como efeitos de uma vez sobrevivem à recriação da tela.

**Ao revisar**

- [ ] Toda regra de negócio está no domínio; a de apresentação no intermediário; a de interface pura na visão.
- [ ] Invariantes validadas também no domínio.
- [ ] Rascunho do formulário só chega ao domínio no envio.
- [ ] A decisão de navegação tem teste sem tela.
- [ ] Respondi "que lógica de tela roda sem iniciar a interface gráfica?" e a resposta cobre estado, validação e navegação.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Regra de desconto ou permissão dentro do tratador de clique | Mover para o domínio; o tratador chama o caso de uso |
| Intermediário importa a classe da tela seguinte para navegar | Emitir intenção ou usar serviço de navegação por interface |
| Validação só na tela; o servidor aceita o que a tela barrou | Duplicar invariantes no domínio e na fronteira |
| Mensagem de sucesso aparece de novo ao girar a tela | Estado consumível com marca de tratado |
| Campos do formulário gravados direto na entidade a cada tecla | Rascunho no estado de tela; gravar no envio |
| Mesma sequência "se A, vá a X; senão vá a Y" copiada em muitas telas | Controlador de aplicação ou coordenador |
| Dois padrões convivendo na mesma tela, com estado em ambos | Escolher um e migrar por tela, não por camada |

## Exemplo agnóstico

Estado de formulário com validação em camadas e navegação por intenção, no estilo modelo de visão:

```
estado do formulário Cadastro:
    campos = {nome: "", email: ""}              // rascunho
    original = {nome: "", email: ""}
    erros = {}                                  // por campo
    enviando = nao
    destino = nulo                              // intenção pendente

derivadas:
    alterado    = campos != original
    podeEnviar  = alterado e nao enviando e erros.vazio()

aoMudarCampo(nome, valor):
    campos[nome] = valor
    erros[nome] = validarFormato(nome, valor)   // nível 1: formato e preenchimento

aoEnviar():
    se nao podeEnviar: retornar
    enviando = sim
    resultado = casoDeUso.cadastrar(campos)     // nível 2: invariantes no domínio
    enviando = nao
    se resultado.violou:     erros = erros + resultado.errosPorCampo
    senao se resultado.ok:   destino = lista(cadastroNovo=resultado.id)  // decide para onde vai

visão:
    quando destino != nulo: executarTransicao(destino); avisarTratado()   // executa e limpa

teste "cadastro com e-mail inválido não envia":
    f = Cadastro(casoDeUsoFalso); f.aoMudarCampo("email", "x")
    afirmar f.podeEnviar == nao; afirmar f.erros["email"] != nulo

teste "envio ok decide navegação":
    f = Cadastro(casoDeUsoQueAceita); preencherValido(f); f.aoEnviar()
    afirmar f.destino == lista(cadastroNovo=...)
```

## Referências

**Livros**

- Martin Fowler et al., *Patterns of Enterprise Application Architecture*, cap. 14 — https://martinfowler.com/books/eaa.html — embasa: controlador de aplicação para navegação e fluxo, controlador de entrada no MVC web (não aberto: citado por conhecimento consolidado; confirmado pelas páginas de catálogo abertas abaixo).

**Artigos/papers**

- Josh Smith, *Patterns: WPF Apps With The Model-View-ViewModel Design Pattern*, MSDN Magazine, fev. 2009 — https://learn.microsoft.com/en-us/archive/msdn-magazine/2009/february/patterns-wpf-apps-with-the-model-view-viewmodel-design-pattern — embasa: validação no modelo de visão com delegação ao modelo e regras próprias de tela, comando de salvar com condição de habilitação, navegação por espaços de trabalho no modelo de visão principal, teste sem objetos de interface.

**Blogs**

- Martin Fowler, *GUI Architectures* — https://martinfowler.com/eaaDev/uiArchs.html — embasa: quadro de quem trata entrada, quem tem lógica de interface e quem atualiza a visão; comparação de testabilidade e risco residual de cada variante de visão humilde.
- Martin Fowler, *Humble Object* — https://martinfowler.com/bliki/HumbleObject.html — embasa: critério de testabilidade (minimizar o código sem teste).
- Martin Fowler, *Passive View* e *Supervising Controller* — https://martinfowler.com/eaaDev/PassiveScreen.html e https://martinfowler.com/eaaDev/SupervisingPresenter.html — embasa: julgamento sobre testabilidade e dependência de suporte de ligação de dados.

**Sites/guias de referência**

- Guia da camada de interface da plataforma móvel Android — https://developer.android.com/topic/architecture/ui-layer — embasa: tipos de lógica (negócio versus de interface), lógica de interface dependente de plataforma em detentor de estado de vida curta, navegação como evento consumido por componente próprio, mensagens de erro como estado.
- Martin Fowler, catálogo PEAA: *Application Controller* — https://martinfowler.com/eaaCatalog/applicationController.html — embasa: ponto central de navegação e fluxo de telas, para evitar lógica repetida em controladores.
- Martin Fowler, catálogo PEAA: *Front Controller* — https://martinfowler.com/eaaCatalog/frontController.html — embasa: ponto único de entrada no MVC web.
