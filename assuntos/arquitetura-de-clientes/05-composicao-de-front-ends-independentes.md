---
assunto: arquitetura-de-clientes
topico: composicao-de-front-ends-independentes
resumo: "Como dividir um cliente web em partes construídas e implantadas por times autônomos, escolher a forma de composição (build, servidor, borda, navegador), definir contrato, rota, dependências compartilhadas, comunicação e isolamento, e quando evitar a divisão."
quando_ler: "ao decidir se um front-end deve ser dividido em partes implantáveis por times distintos, ou ao projetar o hospedeiro (shell), o contrato e a composição dessas partes"
relacionados: [arquitetura-de-clientes/01-fundamentos-de-arquitetura-de-clientes, arquitetura-de-clientes/02-componentizacao-e-composicao-de-interface, arquitetura-de-clientes/03-sistemas-de-design-e-bibliotecas-de-componentes, arquitetura-de-clientes/04-modularizacao-da-aplicacao-cliente, arquitetura-de-clientes/08-roteamento-e-navegacao-no-cliente, arquitetura-de-clientes/10-estrategias-de-renderizacao, arquitetura-de-clientes/17-performance-web, arquitetura-de-clientes/24-observabilidade-no-cliente, arquitetura-de-clientes/25-antipadroes-e-criterios-de-escolha-em-clientes]
---
# Composição de front-ends independentes

## Conceitos

**Front-end independente** (micro front-end): parte de um cliente web que um único time constrói, testa e implanta sem coordenar com outros times, e que é composta com outras partes para o usuário ver um só produto. É estilo arquitetural **organizacional tanto quanto técnico**: o problema que resolve é a contenção entre muitos times sobre um mesmo artefato de front-end, não um problema de desempenho nem de reuso de código.

**Termos**

- **Hospedeiro (shell, contêiner):** a aplicação que carrega primeiro e compõe as partes. Cuida do que é transversal: autenticação, layout de moldura, navegação global, roteamento de nível superior, carga das partes.
- **Parte (fragmento, remoto):** unidade implantável independente, dona de uma fatia de negócio (um subdomínio), com estado, rotas e dados próprios.
- **Divisão vertical:** cada parte é uma página ou grupo de páginas de um subdomínio de negócio. Um time é dono da fatia inteira, da interface ao armazenamento.
- **Divisão horizontal:** várias partes aparecem na mesma tela (cabeçalho, recomendações, carrinho), cada uma de um time distinto. Exige mais composição e mais comunicação.
- **Composição:** o mecanismo que junta as partes. Quatro momentos possíveis: build, servidor de origem, borda (rede de distribuição ou proxy), navegador. Podem ser combinados.
- **Contrato:** a interface mínima entre hospedeiro e parte (como é montada, o que recebe, que eventos emite) e entre partes (eventos, parâmetros de URL).

**Modelo mental.** Um front-end dividido é um sistema distribuído cujo ambiente de execução é o navegador do usuário: partes compartilham processo, DOM, memória, armazenamento, CSS global e rede. Diferente de serviços de back-end, o isolamento não vem de graça. Cada fronteira de isolamento (convenção de nomes, DOM encapsulado, iframe, página separada) é uma escolha com custo.

**Quando o problema existe.** Vários times (a medida real é gente tocando o mesmo código, não um número fixo) esperam uns pelos outros para integrar, liberar e atualizar dependências; o front-end monolítico virou gargalo de entrega; há legado a migrar de forma incremental; ou há produtos distintos sob uma mesma marca. Subdomínios de negócio coesos e estáveis tornam a divisão viável.

**Divisão não é reuso.** Parte independente encapsula conhecimento de domínio e estado e expõe API mínima; componente é unidade de reuso e expõe muitas propriedades. Otimizar a parte para reuso reintroduz acoplamento. Partes são de granularidade grossa.

Para granularidade de serviços de back-end, ver [../arquitetura-e-estilos/](../arquitetura-e-estilos/). Para a forma dos times (quem é dono de quê), ver [../sociotecnico/](../sociotecnico/). Para modularizar dentro de **um** artefato, ver [04 Modularização e estrutura da aplicação cliente](./04-modularizacao-da-aplicacao-cliente.md): esse é o caminho alternativo e frequentemente melhor (ver Decisões).

### Formas de composição e custo

| Forma | Como funciona | Ganha | Custa |
|---|---|---|---|
| **Build** | Partes publicadas como pacotes versionados e consumidas pelo hospedeiro, que gera um único artefato | Um só pacote final, deduplicação natural, simplicidade | Perde a independência de implantação: toda mudança de parte exige rebuild e novo release do todo ("lockstep"). É um monolito modular, não front-end independente |
| **Servidor de origem** | Um compositor no servidor inclui fragmentos de HTML de cada parte (templates, inclusões, renderização no servidor) e entrega a página pronta | HTML completo sem depender de JavaScript, bom para conteúdo e SEO, carga inicial rápida, falha de uma parte degrada só o fragmento | Exige operar o compositor e a descoberta das partes; cache e invalidação de páginas compostas a cada implantação de parte; interatividade ainda precisa de código no cliente |
| **Borda** | Rede de distribuição ou proxy monta a página por inclusão de fragmentos antes de chegar ao cliente | Escala delegada à borda, bom para conteúdo estático de alto tráfego; serve para roteamento entre legado e partes novas | Implementações diferem entre fornecedores e têm limites; cada carga de página recompõe; pouco indicada para aplicações novas, útil para legado que já usa inclusão |
| **Navegador, por JavaScript** | O hospedeiro descobre as partes (manifesto), carrega seus pacotes em tempo de execução e as monta e desmonta num ponto do DOM | Máxima flexibilidade e independência de implantação; transições sem recarga; padrão para divisão vertical | Mais JavaScript na carga inicial, risco de colisão de globais e CSS, dependências duplicadas, depende de disciplina e de time dono do hospedeiro |
| **Navegador, por elementos customizados** | Cada parte registra um elemento do navegador, com atributos e eventos como contrato | Contrato baseado em padrão do navegador, independente de framework, DOM encapsulado opcional | Contrato próprio de integração ainda precisa ser definido; recursos de renderização no servidor e de acessibilidade em fronteiras encapsuladas exigem cuidado |
| **Navegador, por iframe** | Cada parte vive em documento isolado | Isolamento forte de estilo, globais e falha | Roteamento, histórico, links profundos, foco, acessibilidade, responsividade e redimensionamento difíceis; desempenho pior; comunicação só por mensagens |

Regra prática: **divisão vertical tende a composição no navegador com hospedeiro**; **divisão horizontal** admite as três (navegador, servidor, borda). Conteúdo e SEO puxam para servidor; aplicação interativa de sessão longa puxa para navegador. As quatro decisões a tomar, nesta ordem: **identificar** (como dividir), **compor**, **rotear**, **comunicar**. Valem igualmente para renderização no cliente, no servidor ou na borda (ver [10 Estratégias de renderização](./10-estrategias-de-renderizacao.md)).

## Regras

1. **DEVE** justificar a divisão por um problema organizacional medido (contenção de integração e de liberação entre times, migração incremental de legado, produtos distintos sob uma marca), antes de escolher tecnologia. Porque: o estilo troca simplicidade técnica por autonomia; sem o problema, só o custo permanece.
2. **DEVE** dividir por subdomínio de negócio (fronteira de contexto), não por camada técnica nem por tipo de componente. Porque: times horizontais ("time de estilos", "time de formulários") recriam o gargalo e as dependências cruzadas.
3. **DEVERIA** preferir divisão vertical (uma parte por página ou grupo de páginas) e começar por ela, com a fronteira derivada do comportamento real de navegação do usuário. Porque: reduz o número de pontos de composição e de comunicação entre partes.
4. **DEVE** manter implantação independente: cada parte tem repositório (ou diretório com pipeline) próprio, build próprio e publicação própria. Porque: sem isso o ganho principal desaparece.
5. **DEVE** descartar composição em tempo de build quando o objetivo é implantação independente. Porque: força versão e release em bloco.
6. **DEVE** manter o hospedeiro mínimo e sem conhecimento de domínio: autenticação, moldura, roteamento de nível superior, carga e montagem. Porque: se a entrega de uma funcionalidade exige mudar o hospedeiro, o conhecimento de negócio vazou e a fronteira está errada.
7. **DEVE** dar a cada hospedeiro-parte um contrato de uma ou duas superfícies (ex.: operação de montar com ponto do DOM e configuração inicial; operação de desmontar), versionado e documentado. Porque: contrato largo vira acoplamento.
8. **DEVE** tratar o DOM de uma parte como privado: nenhuma parte altera o DOM, os estilos globais, o armazenamento ou os eventos de outra. Porque: é o equivalente de um serviço não acessar o banco de outro.
9. **DEVE** isolar estilos por mecanismo explícito (prefixo de time, escopo por módulo, DOM encapsulado ou documento isolado) e não depender de CSS global do hospedeiro. Porque: seletores concorrentes entre times produzem regressões visuais silenciosas.
10. **DEVE** prefixar por time tudo o que é global compartilhado: classes, eventos, chaves de armazenamento local, cookies, nomes de elementos. Porque: evita colisão e mostra dono.
11. **DEVERIA** minimizar comunicação entre partes; quando necessária, usar na ordem: URL (parâmetros e caminho), propriedades e callbacks do hospedeiro, eventos nativos do navegador com esquema versionado. Porque: cada canal é um contrato; estado compartilhado global é o acoplamento mais forte.
12. **EVITAR** estado compartilhado entre partes (armazenamento global comum, objeto de estado único). Porque: reconstitui o monolito e força releases coordenados. Cada parte tem seu estado; o que for realmente comum (identidade do usuário, tema) é entregue pelo hospedeiro como dado imutável de entrada.
13. **DEVE** compartilhar apenas o que é inevitável e estável, em instância única, com política explícita: o framework de interface e poucas bibliotecas grandes, quando as partes usam a mesma. Todo item compartilhado é um ponto de acoplamento de versão. Porque: duplicar peso é caro, mas compartilhar demais recria atualizações em bloco.
14. **DEVE** definir faixa de versão aceita para cada dependência compartilhada e comportamento de falha (usar cópia própria, recusar carregar) quando a faixa não é satisfeita. Porque: resolução silenciosa de versão produz falhas só em produção.
15. **DEVE** distribuir o sistema de design como pacote versionado com versionamento semântico, caminho de atualização e um responsável custodiante; componentes de interface genéricos entram, lógica de negócio não. Ver [03 Sistemas de design e bibliotecas de componentes](./03-sistemas-de-design-e-bibliotecas-de-componentes.md). Porque: consistência visual e de acessibilidade entre times só vem de uma fonte única.
16. **DEVERIA** "colher" componentes: times criam localmente e extraem para a biblioteca comum depois que a API se provou. Porque: biblioteca grande e especulativa criada de antemão vira gargalo.
17. **DEVE** garantir que a falha ou lentidão de uma parte não derrube a página: limite de erro por ponto de montagem, tempo máximo de carga, conteúdo alternativo (fallback) por parte. Porque: a partição só é vantagem se a falha também é particionada.
18. **DEVE** reservar espaço para partes carregadas de forma assíncrona (esqueleto com dimensões fixas). Porque: evita deslocamento de layout visível ao usuário.
19. **DEVE** manter um serviço ou arquivo de descoberta (manifesto: nome, URL, versão, fallback) que o hospedeiro consulta, em vez de endereços fixos no código do hospedeiro. Porque: permite implantação progressiva, liberação para fatia de usuários e retorno imediato sem rebuild do hospedeiro.
20. **DEVE** implantar de forma incremental e frequente, com liberação progressiva e reversão rápida por parte. Porque: implantação em bloco anula a autonomia.
21. **DEVERIA** dar a cada parte uma camada de back-end própria (ou um agregador por parte) e posse de ponta a ponta (interface, API, dados, infraestrutura) quando funcionalidades exigem mudança de back-end com frequência. Se uma API estável única serve, o agregador por parte é desnecessário. Ver [12 Fronteira entre cliente e back-end](./12-fronteira-entre-cliente-e-back-end.md).
22. **DEVE** tratar autenticação como responsabilidade do hospedeiro e do intermediário dele no servidor: a sessão é um cookie opaco inacessível ao código da página, as partes chamam APIs de mesma origem e recebem do hospedeiro só a identidade para exibição, nunca a credencial. Sem componente servidor, vale a exceção de [autenticação por tipo de cliente](../identidade-e-acesso/12-autenticacao-por-tipo-de-cliente.md) (regra 11): token só em memória e de vida curta, com as chamadas feitas por uma função do hospedeiro, sem que a parte o guarde. Porque: evita fluxos de login divergentes, e um token entregue a cada parte pode ser lido por um script injetado em qualquer uma.
23. **DEVE** testar cada parte isoladamente de forma completa e limitar testes de ponta a ponta à montagem da página e a jornadas entre partes; usar testes de contrato dirigidos pelo consumidor para os contratos. Porque: ambientes integrados completos são lentos e instáveis.
24. **DEVE** garantir que a parte rode sozinha em desenvolvimento e também seja exercitada regularmente dentro do hospedeiro em ambiente semelhante à produção. Porque: o modo isolado esconde estilos e globais que o hospedeiro injeta.
25. **DEVE** ligar observabilidade desde a primeira implantação: erros, rastros e métricas de carregamento e estabilidade por parte. Ver [24 Observabilidade no cliente](./24-observabilidade-no-cliente.md). Porque: sem isso, falhas de composição são invisíveis.
26. **DEVERIA** impor orçamento de peso por parte e regra automática de dependência (a parte só importa o sistema de design e o pacote compartilhado aprovado). Porque: governança manual não escala entre times.
27. **EVITAR** liberdade irrestrita de tecnologia por parte ("anarquia de micro front-ends"). Porque: multiplica peso, formação e custo de manutenção. Permitir variações como exceção justificada (migração, experimento), não como regra.
28. **EVITAR** fragmentação excessiva: dezenas de partes em execução ao mesmo tempo na mesma página indicam monolito distribuído. Porque: cada parte soma latência, risco de falha e custo operacional.
29. **EVITAR** feature flags que cruzam todas as partes. Porque: exigem a coordenação que a divisão quis eliminar.
30. **DEVERIA** migrar legado de forma incremental, uma URL ou categoria por vez, com roteamento na borda ou no hospedeiro entre o antigo e o novo, e reversão por roteamento. Porque: troca total é arriscada e adiada.
31. **DEVE** controlar que código o hospedeiro pode executar: lista fechada de origens na política de conteúdo, manifesto com escrita restrita e trilha de auditoria e, em pacote versionado e imutável, resumo criptográfico no manifesto, verificado na carga. Porque: toda parte roda com a sessão do usuário, então quem altera o manifesto executa código no produto inteiro. Ver [segurança no navegador](../seguranca-por-design/05-seguranca-no-navegador.md) e [cadeia de suprimentos](../seguranca-por-design/13-seguranca-da-cadeia-de-suprimentos.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Um só time, ou poucos times que já se coordenam sem atrito | Mantenha um único artefato com módulos e fronteiras verificadas ([04](./04-modularizacao-da-aplicacao-cliente.md)) | Avalie divisão em partes |
| Contenção de liberação entre 3 ou mais times sobre o mesmo front-end, subdomínios estáveis, e plataforma de entrega automatizada | Divida em partes verticais com hospedeiro mínimo | Monolito modular com propriedade de código por pasta e testes de arquitetura |
| Gargalo é build lento ou tamanho do repositório, não coordenação | Otimize build, cache e estrutura de módulos | Considere divisão |
| Migração gradual de legado | Divisão vertical por URL, roteamento na borda, partes novas ao lado do legado | Reescrita total (evitar) |
| Divisão vertical, aplicação interativa de sessão longa | Composição no navegador com hospedeiro e manifesto de descoberta | Composição no servidor |
| Conteúdo, SEO, primeiro carregamento crítico, ou clientes sem JavaScript confiável | Composição no servidor, com hidratação onde houver interatividade ([11](./11-hidratacao-e-interatividade-progressiva.md)) | Composição no navegador |
| Legado já usa inclusão de fragmentos, ou conteúdo estático de alto tráfego | Composição na borda | Servidor ou navegador |
| Várias partes na mesma tela (divisão horizontal) | Elementos customizados com atributos e eventos como contrato; servidor para o que for conteúdo | Reavaliar: talvez a fronteira devesse ser vertical |
| Isolamento forte necessário (terceiros não confiáveis, partes legadas com CSS e globais hostis) e UX permite | Documento isolado (iframe) com contrato de mensagens | Isolamento por convenção e DOM encapsulado |
| Mesmo framework em todas as partes e atualização coordenada aceitável | Instância única compartilhada do framework, com faixa de versão | Bundle próprio por parte, aceitando peso |
| Frameworks diferentes entre partes | Cada parte empacota o seu e isola o DOM; sistema de design em elementos customizados | Padronize o framework (preferível) |
| Duas partes precisam do mesmo dado do usuário | Hospedeiro entrega dado de identidade; ou cada parte consulta a API | Estado compartilhado (evitar) |
| Ação em uma parte precisa notificar outra | Evento nativo com esquema versionado, ou parâmetro de URL | Chamada direta entre partes (evitar) |
| Mesma lógica de negócio necessária em duas partes | Duplique ou mova para serviço de back-end | Biblioteca compartilhada de domínio (evitar) |
| Partes mudam em conjunto toda semana, ou toda funcionalidade mexe no hospedeiro | Fronteira errada: una as partes ou redesenhe a divisão | Continue |

> Nota (posição minoritária): parte da prática defende composição por iframe como padrão pela segurança do isolamento, e outra parte defende elementos customizados como único contrato "puro" por seguir padrão do navegador. A posição dominante nas fontes é composição no navegador por JavaScript com hospedeiro para divisão vertical, e composição no servidor quando conteúdo e carga inicial dominam. Uma fonte (radar de tecnologia de 2020) também registrou que elementos customizados ainda não funcionavam bem nesse contexto; isso é afirmação datada, reavalie.

> Nota (posição minoritária): há quem trate o compartilhamento em tempo de execução de dependências como obrigatório para desempenho; outros afirmam que ele recria acoplamento de versão e que partes por página já ganham em divisão natural de código, com carga inicial menor mas navegação repetida possivelmente mais lenta. Meça o desempenho real em vez de supor.

## Checklist

**Ao planejar**

- [ ] O problema organizacional está descrito com evidência (esperas entre times, tempo de integração, frequência de liberações bloqueadas).
- [ ] Alternativa de monolito modular foi comparada e descartada com motivo registrado.
- [ ] Fronteiras seguem subdomínios de negócio e comportamento real de navegação, com dono nomeado por parte.
- [ ] Divisão escolhida (vertical ou horizontal) e forma de composição definidas, com motivo.
- [ ] Existe time responsável pelo hospedeiro e pela plataforma de entrega (descoberta, implantação progressiva, reversão).
- [ ] Contrato hospedeiro-parte escrito (montar, desmontar, configuração inicial, eventos) e versionado.
- [ ] Origens permitidas, controle de escrita do manifesto e verificação de integridade dos pacotes definidos.
- [ ] Política de dependências compartilhadas: o que é compartilhado, faixa de versão, comportamento de falha.
- [ ] Sistema de design distribuído como pacote versionado, com custodiante e processo de contribuição.
- [ ] Estratégia de isolamento de estilo e de globais (prefixos, escopo, DOM encapsulado ou documento isolado).
- [ ] Autenticação, roteamento de nível superior e erros definidos como responsabilidade do hospedeiro.
- [ ] Orçamento de peso e métricas de carregamento definidas por parte.
- [ ] Estratégia de teste: isolado por parte, contrato, e poucos testes de ponta a ponta.
- [ ] Observabilidade por parte prevista desde a primeira implantação.
- [ ] Primeira parte escolhida para chegar a produção em semanas, não em trimestres.

**Ao revisar**

- [ ] Alguma funcionalidade exigiu mudança no hospedeiro? (se sim, vazamento de domínio)
- [ ] Há estado, armazenamento ou eventos compartilhados sem dono e sem esquema?
- [ ] Alguma parte altera DOM, estilo ou armazenamento de outra?
- [ ] Todas as partes usam prefixos e o sistema de design na versão suportada?
- [ ] Falha simulada de uma parte (indisponível, lenta, com erro) mantém a página utilizável?
- [ ] Há esqueleto com dimensões reservadas nas partes assíncronas?
- [ ] Peso total da página e duplicação de dependências foram medidos com dados reais.
- [ ] Número de partes simultâneas por página e por jornada é razoável.
- [ ] Implantação de uma parte não exige reimplantar outra, e a reversão foi exercitada.
- [ ] Acessibilidade, foco, histórico e links profundos funcionam atravessando fronteiras entre partes.
- [ ] Experiência de desenvolvimento local da parte inclui execução dentro do hospedeiro.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Divisão adotada por moda, com um ou dois times | Reverter ao monolito modular; revisitar quando houver contenção real |
| Toda funcionalidade exige mudar o hospedeiro | Mover o conhecimento de domínio para a parte; reduzir o contrato do hospedeiro |
| Dezenas de partes na mesma página, latência e falhas em cascata | Fundir partes por subdomínio; passar a divisão vertical |
| Parte tratada como componente reutilizável com muitas propriedades | Reduzir a API a uma ou duas superfícies; extrair o reuso para a biblioteca de interface |
| Cada time escolhe framework e ferramentas livremente | Estabelecer conjunto padrão; exceções justificadas e temporárias |
| Biblioteca de domínio compartilhada alterada por todos | Duplicar a lógica ou movê-la para um serviço de back-end |
| Estado global compartilhado entre partes | Estado local por parte; dados comuns entregues pelo hospedeiro; URL e eventos para o resto |
| Versões divergentes do framework carregadas várias vezes | Política de versão compartilhada, orçamento de peso, alerta de desvio |
| Atualização de uma dependência compartilhada exige releases coordenados | Reduzir o conjunto compartilhado; adotar faixas de versão e cópia própria como reserva |
| Estilos de um time quebram a tela de outro | Escopo explícito por parte; prefixos; proibir seletores globais |
| Mesmo botão com aparências diferentes entre partes | Sistema de design versionado, custodiante e verificação automática de uso |
| Feature flag global entre partes | Flags por parte; contrato explícito para comportamento comum |
| Endereços das partes fixos no hospedeiro | Manifesto de descoberta com versão e fallback |
| Implantação em bloco de todas as partes | Pipeline por parte, liberação progressiva, reversão por parte |
| Página em branco quando uma parte falha | Limite de erro por ponto de montagem e conteúdo alternativo |
| Saltos visuais na carga das partes | Reservar dimensões e usar esqueleto |
| Ninguém dono do hospedeiro ou do sistema de design | Time de plataforma e custodiante nomeados |
| Planejar tudo antes de entregar a primeira parte | Primeira parte em produção rápido; capacidades adicionadas por necessidade |
| Lançamento sem logs, rastros e métricas por parte | Instrumentar antes do primeiro tráfego |

## Exemplo agnóstico

Contrato mínimo hospedeiro-parte, manifesto de descoberta e comunicação por evento e URL, em pseudocódigo.

```text
// Manifesto servido pela descoberta (JSON neutro); escrita restrita e auditada
{
  "catalogo": { "url": "https://static.exemplo/catalogo/v12/entrada.js", "resumo": "sha384-…",
                "versao": "12.3.1", "prefixo": "cat", "rota": "/catalogo", "alturaMinima": 640 },
  "pedidos":  { "url": "https://static.exemplo/pedidos/v7/entrada.js",   "resumo": "sha384-…",
                "versao": "7.0.4",  "prefixo": "ped", "rota": "/pedidos",  "alturaMinima": 480 }
}

// Contrato que toda parte cumpre (duas superfícies)
interface Parte {
  // config leva identidade para exibição, nunca credencial
  montar(ponto: ElementoDOM, config: { usuario: Identidade, tema: Tema, rotaBase: string }): void
  desmontar(ponto: ElementoDOM): void
}

// Hospedeiro (nenhuma regra de negócio)
funcao iniciar():
  manifesto = buscar("/descoberta/manifesto", limite = 3s)   // sem endereços fixos no código
  se falhou: mostrar(telaIndisponivel, acao = iniciar); retornar
  para cada rota em tabelaDeRotasDeNivelSuperior:  // "/catalogo/*" -> "catalogo"
    registrar(rota.padrao, () => carregarEMontar(rota.parte, manifesto[rota.parte]))

funcao carregarEMontar(nome, entrada):
  navegacao = idDaNavegacaoAtual()
  ponto = elementoReservado(altura = entrada?.alturaMinima, esqueleto = verdadeiro)
  try:
    exigir entrada existe e origem(entrada.url) em ORIGENS_PERMITIDAS   // a política de conteúdo repete a lista
    parte = importarComTempoMaximo(entrada.url, integridade = entrada.resumo, 3s)
    se navegacao != idDaNavegacaoAtual(): retornar  // o usuário já saiu desta rota
    verificarFaixaDeVersaoDasCompartilhadas(parte)  // falha -> usa cópia própria
    parte.montar(ponto, { usuario: sessao.identidade, tema: tema, rotaBase: entrada.rota })
  catch erro:
    registrarErro(nome, erro)                       // observabilidade por parte
    se navegacao == idDaNavegacaoAtual():
      ponto.mostrar(FALLBACK[nome], acao = tentar de novo)   // a página continua utilizável

// Comunicação entre partes: sem chamada direta, sem estado compartilhado
// Parte catálogo emite (nome com prefixo do time, esquema versionado):
emitirEvento("cat:item-adicionado:v1", { itemId: "123", quantidade: 1 })
// Parte carrinho escuta e valida o esquema; ignora versão desconhecida:
escutarEvento("cat:item-adicionado:v1", dados => se valido(dados) entao atualizar(dados))

// Navegação entre partes: por URL
navegarPara("/pedidos/987?origem=catalogo")
```

Verificação de arquitetura (regra automática): a parte `catalogo` só pode importar o pacote do sistema de design e o pacote compartilhado aprovado; qualquer outro import entre partes falha o build.

## Referências

**Livros**

- Michael Geers, *Micro Frontends in Action*, Manning, 2020, cap. 1, 5, 7, 8, 9, 11, 12, 13 e 14 — https://manning.com/books/micro-frontends-in-action — embasa: página oficial abriu apenas a descrição; os títulos de capítulo (composição no cliente, roteamento, renderização universal, comparação de técnicas, desempenho, sistema de design, equipes e fronteiras, migração) vieram de listagem de busca. (não aberto: texto dos capítulos, citado por conhecimento consolidado; as regras de composição, isolamento, vertical x horizontal e resiliência estão confirmadas por micro-frontends.org e martinfowler.com)
- Luca Mezzalira, *Building Micro-Frontends*, O'Reilly, cap. 3 e 4 (framework de decisões: identificar, compor, rotear, comunicar) — https://www.oreilly.com/library/view/building-micro-frontends/9781492082989/ch03.html — embasa: estrutura das decisões e recomendação de composição no cliente para divisão vertical. (não aberto: texto dos capítulos, bloqueado com 403; o conteúdo foi confirmado por resumos de buscas e pelas entrevistas e artigos abaixo, abertos)

**Artigos/papers**

- Cam Jackson, "Micro Frontends", martinfowler.com — https://martinfowler.com/articles/micro-frontends.html — embasa: definição, benefícios, cinco abordagens de integração, estilo, biblioteca de componentes, comunicação, BFF, testes, custos e quando adotar.
- Nabson Silva, Eriky Rodrigues, Tayana Conte, "A Catalog of Micro Frontends Anti-patterns", arXiv:2411.19472 — https://arxiv.org/abs/2411.19472 — embasa: existência de catálogo de 12 antipadrões validado por pesquisa com profissionais (apenas o resumo foi aberto; o PDF não foi lido).
- AWS Prescriptive Guidance, "Composing pages and views with micro-frontends" — https://docs.aws.amazon.com/prescriptive-guidance/latest/micro-frontends-aws/composition-approaches.html — embasa: composição no cliente, na borda e no servidor, manifesto de descoberta, requisitos de cada forma e cache.

**Blogs**

- InfoQ, "Micro-Frontends: Practices, Anti-Patterns, and Adoption Guidance" (Mezzalira) — https://www.infoq.com/news/2025/04/microfrontend-best-practices — embasa: heurísticas de design, hospedeiro mínimo, descoberta e implantação, antipadrões (anarquia, fragmentação excessiva, vazamento de domínio).
- InfoQ, "Microfrontends: Heuristics, Patterns, and Antipatterns" (podcast com Mezzalira) — https://www.infoq.com/podcasts/microfrontends-heuristics-patterns-antipatterns — embasa: quando não usar, divisão por comportamento real, roteamento na borda, migração, equipe de plataforma, orçamento de peso.
- ThoughtWorks Technology Radar, "Micro frontends" — https://www.thoughtworks.com/radar/techniques/micro-frontends — embasa: histórico de anéis (Assess 2016, Adopt 2019) e a nota sobre elementos customizados.

**Sites/guias de referência**

- micro-frontends.org — https://micro-frontends.org/ — embasa: princípios (agnóstico de tecnologia, isolar código, prefixos, recursos nativos, site resiliente), divisão vertical, integração por elementos customizados e no servidor, comunicação por atributos e eventos.
- webpack, "Module Federation" — https://webpack.js.org/concepts/module-federation/ — embasa: modelo de hospedeiro e remoto em tempo de execução, escopo de compartilhamento por versão, riscos (colisão de nomes únicos, consumo antecipado, provedor ignorado sem aviso).
- single-spa, "Microfrontends concept" — http://single-spa.js.org/docs/microfrontends-concept/ — embasa: ciclo de montar e desmontar por função de atividade, compartilhar uma instância dos frameworks grandes, DOM como recurso não compartilhado, pipelines independentes.
