---
assunto: arquitetura-e-estilos
topico: 06-padroes-de-apresentacao
resumo: Padrões que separam interface de lógica (MVC, MVP, modelo de apresentação e MVVM, fluxo unidirecional e MVI), com critérios para escolher conforme a plataforma e o mecanismo de ligação.
quando_ler: ao projetar ou revisar a camada de apresentação de qualquer sistema com tela, ao decidir onde ficam estado de tela, validação e navegação, ou ao tornar testável a lógica de uma interface
relacionados: [arquitetura-e-estilos/01-fundamentos-de-estilos-arquiteturais, arquitetura-e-estilos/02-arquitetura-em-camadas, arquitetura-e-estilos/03-arquitetura-hexagonal, arquitetura-e-estilos/04-arquiteturas-clean-e-onion, arquitetura-e-estilos/05-fatias-verticais, arquitetura-de-clientes, design-de-codigo, testes-e-qualidade, erros-e-validacao]
---
# Padrões de apresentação: MVC, MVP e MVVM

## Resumo

Todos os padrões deste tópico obedecem a uma só regra: a apresentação depende do domínio, nunca o contrário, e a lógica de tela fica fora dos widgets para poder ser testada sem a interface gráfica. Eles diferem em quem é o intermediário entre modelo e visão e em como os dois se sincronizam.

| Padrão | Intermediário | Sincronização visão e dados | Lógica de tela fica em | Testável sem tela |
|---|---|---|---|---|
| MVC de interface gráfica | Controlador por widget | A visão observa o modelo | Espalhada entre visão e controlador | Parcialmente |
| MVC web (requisição e resposta) | Controlador de entrada | Visão renderizada uma vez por requisição | Controlador de entrada | Controlador sim, template não |
| MVP com visão passiva | Apresentador por tela | Apresentador seta cada widget (recarga) | Apresentador | Quase tudo |
| MVP com controlador supervisor | Apresentador por tela | Ligação declarativa para o simples; apresentador para o complexo | Apresentador e visão | A lógica complexa |
| Modelo de apresentação / MVVM | Modelo de visão | Ligação de dados e comandos | Modelo de visão | Estado, comandos, validação |
| Fluxo unidirecional / MVI | Estado único e função de atualização | Estado desce, ações sobem | Atualização pura e efeitos | Atualização e efeitos |

Regra de bolso: ligação de dados confiável, modelo de visão; sem ligação, visão passiva; página no servidor, MVC web; muitos derivados assíncronos, estado único com fluxo unidirecional. Mesclar é normal, desde que a fronteira de cada tela seja clara.

## Subtópicos

| Subtópico | Arquivo | Quando ler |
|---|---|---|
| Apresentação separada e MVC (original e web) | [01-apresentacao-separada-e-mvc.md](./01-apresentacao-separada-e-mvc.md) | Para definir a fronteira apresentação e domínio, entender o MVC original (visão observa modelo) e projetar o ciclo requisição e resposta no servidor, com controlador de página, frontal e controlador de aplicação |
| MVP: visão passiva e controlador supervisor | [02-mvp-visao-passiva-e-controlador-supervisor.md](./02-mvp-visao-passiva-e-controlador-supervisor.md) | Para telas interativas sem ligação de dados ou quando a testabilidade total da lógica de tela é requisito |
| Modelo de apresentação e MVVM | [03-modelo-de-apresentacao-e-mvvm.md](./03-modelo-de-apresentacao-e-mvvm.md) | Para plataformas com ligação de dados: estado de visão, comandos, conversores; e para evitar o modelo de visão que vira depósito |
| Fluxo unidirecional e MVI | [04-fluxo-unidirecional-e-mvi.md](./04-fluxo-unidirecional-e-mvi.md) | Para telas com dados derivados, assincronia e interdependência; entender o que o fluxo em um só sentido resolve frente à ligação bidirecional |
| Estado de tela, validação, navegação, testabilidade e escolha | [05-estado-validacao-navegacao-testabilidade-e-escolha.md](./05-estado-validacao-navegacao-testabilidade-e-escolha.md) | Para decidir onde cada lógica mora em cada padrão, validar em camadas, tratar navegação e efeitos de disparo único, e escolher o padrão |

## Fora de escopo (ver outros tópicos)

- Componentização, gerência de estado no cliente em profundidade, estratégias de renderização no servidor e no cliente, acessibilidade, internacionalização e a fronteira entre cliente e back-end: [arquitetura-de-clientes](../../arquitetura-de-clientes/).
- Padrão Observer e demais padrões de projeto tomados isoladamente: [design-de-codigo](../../design-de-codigo/).
- Camadas e dependência entre elas: [02-arquitetura-em-camadas](../02-arquitetura-em-camadas.md); portas e adaptadores: [03-arquitetura-hexagonal](../03-arquitetura-hexagonal.md); fatias verticais, que reorganizam a apresentação por funcionalidade: [05-fatias-verticais](../05-fatias-verticais.md).
- Validação e tratamento de erros de modo geral: [erros-e-validacao](../../erros-e-validacao/); estratégia de testes: [testes-e-qualidade](../../testes-e-qualidade/).
