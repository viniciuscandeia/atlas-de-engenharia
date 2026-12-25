---
assunto: arquitetura-de-clientes
topico: interface-dirigida-pelo-servidor
resumo: "Como o servidor descreve estrutura, conteúdo e ações de telas que o cliente interpreta por um catálogo de componentes versionado, com degradação segura em clientes antigos e limites claros de uso."
quando_ler: "ao decidir se telas de um aplicativo móvel ou web devem ser descritas pelo servidor, ao desenhar o esquema de descrição de tela ou ao tratar clientes antigos diante de componentes novos"
relacionados: [arquitetura-de-clientes/02-componentizacao-e-composicao-de-interface, arquitetura-de-clientes/03-sistemas-de-design-e-bibliotecas-de-componentes, arquitetura-de-clientes/08-roteamento-e-navegacao-no-cliente, arquitetura-de-clientes/12-fronteira-entre-cliente-e-back-end, arquitetura-de-clientes/22-distribuicao-de-clientes-moveis, arquitetura-de-clientes/23-convivencia-com-versoes-antigas-em-campo, arquitetura-de-clientes/25-antipadroes-e-criterios-de-escolha-em-clientes]
---
# Interface dirigida pelo servidor

## Conceitos

**Definição.** Na interface dirigida pelo servidor (SDUI), a resposta da API não carrega só dados de domínio: carrega a descrição da tela (estrutura, conteúdo exibível e ações). O cliente contém um motor de renderização genérico e um **catálogo de componentes** nativos; ele traduz cada nó da descrição em um componente do catálogo. É um padrão, não uma biblioteca.

**Problema que resolve.**

- Clientes móveis só mudam via publicação em loja, revisão e atualização pelo usuário. Parte da base fica meses em versões antigas. Descrever a tela no servidor muda texto, ordem, composição e fluxos sem nova versão.
- Lógica de apresentação (qual bloco aparece, em que ordem, qual texto formatado) deixa de ser duplicada em cada plataforma (web, iOS, Android) e passa a existir uma vez.
- Várias equipes de produto podem entregar telas por meio de um contrato estável, sem integrar código no cliente.

**Custo.** Investimento em framework próprio (motor, catálogo, ferramentas de depuração, editor), disciplina de versionamento, paridade entre plataformas, dependência de rede (mitigada por cache), payloads maiores, testes mais difíceis e risco de o esquema virar um "protocolo-deus" que tenta expressar qualquer coisa. Componente novo ainda exige release de cliente.

**Gerações (modelo mental de maturidade).**

1. *Dirigido pelo cliente*: servidor envia dados; cliente decide layout. Toda mudança exige release.
2. *SDUI básico*: uma camada de back-end para front-end converte dados em itens genéricos (rótulo, valor, próximo destino). O cliente ainda conhece a estrutura de cada tela.
3. *Templates*: o servidor escolhe um template nomeado e passa variáveis; ações cobrem comportamento. Problema recorrente: templates "quase servem" e a composição de ações vira lógica difícil de gerir.
4. *Scripted*: a descrição é uma árvore de expressões avaliada por um interpretador pequeno no cliente, com ponte para funções nativas. Máxima flexibilidade e máximo custo; nem toda organização precisa chegar aqui.

**Anatomia de uma descrição de tela.**

- *Tela*: identificador, versão do esquema, regiões (cabeçalho, área rolável, rodapé fixo), mapa de dados e, às vezes, ações de ciclo de vida (ao exibir).
- *Componente*: `id`, `tipo`, `versão` do tipo, propriedades, filhos (aninhamento raso, em geral 1 a 2 níveis), ações, e opcionalmente subárvore de contingência (`fallback`).
- *Dados*: preferencialmente mapa plano indexado por id de componente, para reuso e depuração.
- *Ação*: objeto declarativo (`tipo`, parâmetros): navegar, abrir link externo, fechar, reconfigurar a tela, atualizar propriedade, rolar até componente, disparar evento de telemetria, executar mutação no servidor.
- *Propriedade*: caminho tipado (ex.: contagem de não lidos) que componentes leem e observam sem saber a origem.

**Fronteira servidor × cliente.**

| O servidor decide | O cliente decide |
|---|---|
| Quais blocos aparecem, em que ordem, com que texto; valores já formatados quando a requisição traz localidade e fuso | Como cada componente é desenhado (tema, tipografia, espaçamento do sistema de design) |
| Próximo destino e ações disponíveis | Como a transição acontece (animação, pilha de navegação, gesto) |
| Regras de negócio e elegibilidade | Informação que só existe no dispositivo: tema claro/escuro, tamanho de janela, acessibilidade, permissões; localidade e fuso, que ele informa na requisição |
| Experimentos e personalização | Estado transitório de interação (foco, rolagem, digitação, validação local imediata) |
| Contratos de dados por tela | Capacidades que ele anuncia e versões que suporta |

Regra de bolso: lógica de *o quê* e *quando mostrar* vai ao servidor; lógica de *como desenhar e interagir* fica no cliente. Condicionais e funções de transformação crescendo no cliente indicam lógica que pertence ao servidor; um esquema que passa a descrever pixels e gestos indica o contrário.

## Regras

1. **DEVE** partir do desenho da tela (necessidade do cliente) e não do modelo de dados do back-end ao projetar o esquema. Porque: se o cliente precisa descrever passos para transformar dados em visão, essa lógica é duplicada por plataforma.
2. **DEVE** manter catálogo fechado e versionado de componentes, cada nó com `tipo` e `versão`, e tratar o catálogo como o contrato (equivale a um sistema de design compartilhado). Porque: um esquema geral demais que "expressa qualquer coisa" vira linguagem de programação ruim.
3. **DEVE** implementar o comportamento para componente ou ação desconhecidos **antes** de registrar o primeiro componente real. Porque: um cliente antigo sem contingência quebra (exceção ou tela vazia) quando o servidor passa a enviar tipo novo.
4. **DEVE** escolher explicitamente a política por ponto de uso diante de desconhecido: (a) usar subárvore `fallback` enviada pelo servidor; (b) omitir o nó se for decorativo; (c) falhar a tela inteira para uma versão local de contingência se o nó for essencial (ex.: confirmação de compra). Porque: omitir silenciosamente um aviso legal ou botão de confirmar é defeito de negócio.
5. **DEVE** validar a resposta em três estágios no cliente: desserialização tolerante, compilação/validação para um modelo imutável de renderização, e só então renderização. Porque: payload inválido deve ser detectado antes de renderizar parcialmente e deixar a tela em estado incoerente.
6. **DEVE** ter versão de esquema da tela e de cada componente, e política de evolução aditiva: campo novo opcional; campo removido só após o último cliente que o usa sair de suporte; mudança incompatível cria novo tipo/versão. Porque: forçar nova versão do objeto inteiro para adicionar um campo gera explosão de versões.
7. **DEVE** negociar capacidades: o cliente envia, na requisição, versão do esquema e conjunto de tipos/ações que suporta (ou versão de app), e o servidor escolhe a descrição compatível. Porque: o servidor é quem pode evitar enviar o que o cliente não entende; a contingência no cliente é a segunda linha.
8. **DEVE** tornar ações declarativas, tipadas e de lista fechada, com tratamento de ação desconhecida (ignorar com telemetria ou levar a tela de contingência). Porque: ação livre (código arbitrário) abre vetor de segurança e impede revisão de loja ou auditoria.
9. **DEVE** manter na loja o motor, componentes nativos e ações; o servidor só compõe o que já existe. Porque: baixar código executável novo contorna revisão e é restrito pelas políticas das plataformas (atualização de código pelo ar: ver [distribuição de clientes móveis](./22-distribuicao-de-clientes-moveis.md)).
10. **DEVE** resolver no dispositivo o que o servidor não pode saber no momento de montar a tela (tema, tamanho de janela, elegibilidade local). Porque: o servidor produz a descrição antes de conhecer o contexto de exibição.
11. **DEVE** definir um único lado que formata número, moeda e data. Se a requisição traz localidade e fuso, o servidor envia o texto pronto; se não traz, envia o dado neutro (quantia mais código da moeda, instante) e o cliente formata. Nunca os dois. Texto exibível é anulável: campo presente renderiza, ausente não renderiza. Porque: formatar dos dois lados mostra o mesmo valor escrito de duas formas, e formatar no servidor sem conhecer a localidade erra separador e data. Regras de plural, gênero e direção: ver [internacionalização de texto](./20-internacionalizacao-de-texto.md).
12. **DEVE** preservar acessibilidade no catálogo: cada componente nativo expõe rótulos, papéis e ordem de foco a partir de propriedades do esquema (obrigatórias quando semanticamente necessárias). Porque: renderização nativa dá a leitores de tela uma árvore coerente; um esquema sem rótulos produz telas inacessíveis em escala.
13. **DEVERIA** adotar de modo incremental: começar por uma tela ou componente, ou só por telas novas, mantendo as existentes. Porque: ir 100% dirigido de uma vez é o erro de superengenharia mais citado.
14. **DEVERIA** manter cache da última descrição válida (memória e disco) e pré-carregar recursos (fontes, imagens) para abrir sem rede após o primeiro sucesso. Porque: a dependência de rede é o custo principal da técnica.
15. **DEVERIA** oferecer telas configuradas localmente (descrição embutida no app) para protótipo, depuração e telas de contingência. Porque: permite testar componente, ação e propriedade isolados sem servidor.
16. **DEVERIA** ter ferramentas de inspeção: visualizador da descrição bruta, modo "mostrar tipo/versão do componente", registro das decisões de contingência. Porque: a composição só existe em tempo de execução.
17. **DEVERIA** limitar aninhamento e tamanho do payload e usar paginação ou carregamento por região para telas longas. Porque: contêineres aninhados prejudicam rolagem e memória, e payloads de telas complexas crescem.
18. **EVITAR** colocar lógica condicional arbitrária (expressões, loops) no esquema sem decisão consciente de chegar ao nível *scripted*. Porque: o custo de linguagem própria (aprendizado, depuração, segurança) só compensa em organização grande.
19. **EVITAR** SDUI como substituição geral de toda a interface. Porque: a técnica compensa em partes muito dinâmicas e custa em partes de interação rica.
20. **EVITAR** vazar no esquema detalhes de implementação de uma plataforma (nomes de widgets nativos, unidades de pixel). Porque: quebra a consistência entre plataformas, que é um dos objetivos.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Conteúdo e ordem mudam com frequência, há várias equipes e um sistema de design maduro | Adote SDUI para essas áreas (feed, home, ofertas, paywalls, onboarding, campanhas sazonais) | Mantenha telas nativas com dados via API tradicional |
| A organização é pequena ou o catálogo ainda não existe | Pare no nível básico (itens genéricos ou templates) | Só vá a esquema com expressões quando templates virarem gargalo comprovado |
| A tela exige gesto contínuo, animação reativa, edição rica, mapa, câmera, jogo ou digitação com resposta imediata | Componente nativo "opaco" que o servidor apenas parametriza, ou tela totalmente nativa | Não tente descrever a interação no esquema |
| Componente é essencial ao negócio (pagamento, confirmação, aviso legal) | Contingência por tela inteira para versão local ou bloqueio com atualização forçada | Para decorativos, omitir o nó |
| O servidor pode conhecer a versão do cliente | Negociação de capacidades no servidor (descrição compatível por versão) | Se a decisão por versão estiver errada o cliente antigo renderiza errado: some `fallback` no nó |
| Tipo novo deve ser visto por clientes antigos com aparência aceitável | Nó com subárvore `fallback` feita só com componentes antigos | Omitir nó ou mensagem "atualize o app" na região |
| Mudança de campo for aditiva e opcional | Evoluir o mesmo tipo/versão | Mudança incompatível: novo tipo ou nova versão do tipo, servidor serve a antiga enquanto houver clientes |
| Regra é de apresentação do dispositivo (tema, janela, idioma do sistema) | Resolva no cliente | Regra de negócio: servidor |
| Tela precisa funcionar offline | Cache da última descrição e recursos pré-baixados | Estado de erro com nova tentativa |
| A mesma experiência deve ser embutida em web e apps | Descrição única e renderizadores por plataforma, com testes de paridade | Se a paridade custar mais que duplicar, duplique |
| Ação precisa mudar estado de negócio | Ação declarativa que chama operação do servidor com idempotência | Nunca ação que carregue código |

> Nota (posição minoritária): parte das equipes mantém a negociação de versão só no servidor e dispensa lógica de contingência no cliente, o que simplifica o cliente mas deixa o cliente antigo renderizar errado se a decisão por versão do servidor falhar. A posição dominante combina as duas: servidor escolhe descrição compatível e cliente tem contingência.

> Nota (posição minoritária): há quem prefira embutir uma visão web para conteúdo desconhecido. Resolve o conteúdo novo, mas adia custos: carga de rede, variação de layout entre versões do motor web e ponte sem tipos para funções nativas. A posição dominante em apps de uso intensivo é componentes nativos.

## Checklist

**Ao planejar**

- [ ] O benefício concreto (frequência de mudança, equipes, consistência entre plataformas) justifica o framework?
- [ ] O escopo inicial é uma tela ou uma família de componentes, não o aplicativo inteiro?
- [ ] Existe sistema de design com catálogo definido e dono do catálogo?
- [ ] Esquema parte do desenho da tela, com nós `tipo` + `versão` e versão de esquema na raiz?
- [ ] Contingência para tipo, ação e condição desconhecidos definida e implementada antes dos componentes reais?
- [ ] Política por componente: omitir, usar `fallback`, ou cair para tela local?
- [ ] Cliente anuncia versão/capacidades; servidor escolhe descrição compatível?
- [ ] Ações têm lista fechada, tipada e com parâmetros validados?
- [ ] Definido o que o cliente resolve (tema, janela, permissões), o que o servidor resolve e qual lado formata moeda e data?
- [ ] Plano de cache, recursos pré-baixados e comportamento sem rede?
- [ ] Telemetria de exibição, ação, contingência acionada e erro de validação por tipo/versão?
- [ ] Estratégia de testes definida (ver Exemplo) e ferramenta de inspeção prevista?
- [ ] Política de suporte a versões antigas do cliente e data de retirada de tipos antigos?
- [ ] Interações ricas identificadas e mantidas como componentes nativos parametrizados?

**Ao revisar**

- [ ] Nenhum `switch` sobre tipo desconhecido lança exceção; há caminho de contingência.
- [ ] Todo componente novo tem versão, regra de contingência e rótulos de acessibilidade.
- [ ] Mudança no esquema é aditiva ou cria nova versão; nenhum campo removido com clientes ativos.
- [ ] Payload de teste dourado (golden) para cada tipo/versão suportada, incluindo caso de tipo desconhecido.
- [ ] Ações não executam código arbitrário; parâmetros são validados.
- [ ] Telas essenciais (pagamento, aviso legal) não são omitidas silenciosamente.
- [ ] Texto exibível é nulo-seguro: ausência não gera "null" na tela.
- [ ] Aninhamento e tamanho do payload dentro do limite combinado.
- [ ] Tema e janela resolvidos no cliente; moeda e data formatadas em um lado só.
- [ ] Paridade entre plataformas verificada com os mesmos payloads.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Cliente lança exceção ao ver tipo de componente não registrado | Registrar contingência universal antes de qualquer componente; telemetria do desconhecido |
| Esquema com campos como `if`, `loop`, estilos livres, pixels e nomes de widgets nativos | Reduzir ao catálogo; mover lógica ao servidor ou assumir deliberadamente o nível scripted |
| Servidor envia dados brutos e o cliente decide layout com cadeias de condicionais | Mover a decisão ao servidor; enviar texto e estrutura prontos |
| "Protocolo-deus": todos os produtos adicionam propriedades ao mesmo componente | Dono do catálogo, revisão de componente novo, preferir composição a flags |
| Adicionar um campo exige duplicar o objeto inteiro em nova versão | Campos opcionais aditivos; versionar só em quebra real |
| Nó omitido silenciosamente em cliente antigo e a tela fica sem o botão de confirmar | Política "essencial": contingência de tela inteira ou atualização forçada |
| Servidor decide por versão do cliente e erra, cliente antigo renderiza lixo | Adicionar `fallback` no nó e validação no cliente |
| Tela com interação rica descrita por esquema (arrastar, desenhar, digitar com resposta imediata) | Componente nativo opaco parametrizado pelo servidor |
| Aplicativo inteiro movido de uma vez para SDUI | Adoção incremental por tela e medir |
| Condição desconhecida num nó remove só parte das regras de uma tela e deixa o desenho incoerente | Descartar o conjunto inteiro de regras condicionais ou cair para a tela padrão |
| Só há teste manual no app com servidor de verdade | Payloads dourados, testes de renderização por tipo, testes de contrato do esquema |
| Depurar exige "adivinhar" o que o servidor mandou | Inspetor de payload, id e versão visíveis em modo de depuração, logs de contingência |
| Ação carrega script ou URL de código a executar | Lista fechada de ações tipadas no cliente |
| Mesmo esquema sem dono, sem política de retirada de versões | Calendário de suporte e métrica de uso por versão de cliente |

## Exemplo agnóstico

Requisição com capacidades e resposta de tela (pseudo-esquema):

```
GET /telas/inicio
Cabeçalhos:
  esquema-suportado: 3
  tipos-suportados: [titulo:1, lista:1, lista:2, cartao:1, carrossel:1, carrossel:2, botao:1]
  acoes-suportadas: [navegar, abrir_link, fechar, telemetria]
  localidade: pt-BR
  fuso: America/Sao_Paulo

200:
{
  "tela": "inicio", "esquema": 3,
  "regioes": {
    "cabecalho": ["c1"],
    "corpo": ["c2"],
    "rodape_fixo": ["c4"]
  },
  "dados": {
    "c1": { "tipo": "titulo", "versao": 1, "texto": "Olá, Ana" },
    "c2": {
      "tipo": "carrossel", "versao": 2,
      "itens": ["c5", "c6"],
      "fallback": { "tipo": "lista", "versao": 1, "itens": ["c5", "c6"] },
      "essencial": false
    },
    "c5": { "tipo": "cartao", "versao": 1, "texto": "Plano mensal", "preco": "R$ 1.234,50" },
    "c6": { "tipo": "cartao", "versao": 1, "texto": "Plano anual",  "preco": "R$ 12.345,00" },
    "c4": {
      "tipo": "botao", "versao": 1, "texto": "Confirmar",
      "acao": { "tipo": "navegar", "destino": "confirmacao", "parametros": {"id": "123"} },
      "essencial": true
    }
  }
}
```

Cliente (pseudocódigo):

```
função renderizar(resposta):
  se resposta.esquema > ESQUEMA_MAXIMO: devolver telaLocalDeContingencia(resposta.tela)
  modelo = compilar(resposta)               // estágio 2: nada foi desenhado ainda
  se modelo.invalido: telemetria("tela_invalida", modelo.motivo); devolver telaLocalDeContingencia(resposta.tela)
  para cada nó em modelo.nos: catalogo.buscar(nó.tipo, nó.versao).desenhar(nó)   // todos conhecidos
  resolver localmente: tema, janela; preço e data já vieram na localidade da requisição

função compilar(resposta):
  validar ids e referências; ciclo ou referência sem dado -> invalido
  para cada nó, a partir das regiões:
     se catalogo.tem(nó.tipo, nó.versao): manter
     senão se nó.fallback existe: compilar o fallback no lugar do nó (profundidade máxima 3)
     senão se nó.essencial: devolver invalido("essencial_desconhecido", nó.tipo)
     senão: telemetria("no_omitido", nó.tipo, nó.versao); omitir

função executar(acao):
  se acao.tipo não em ACOES_CONHECIDAS: telemetria("acao_desconhecida"); ignorar ou telaDeContingencia
  validar(acao.parametros)
  despachar(acao)
```

Servidor, escolha por capacidade:

```
função montar(tela, capacidades):
  descricao = construirComponentes(tela)
  para cada nó em descricao:
     se nó.tipo:versao não em capacidades.tipos:
         nó = primeiro suportado entre nó.fallback e equivalenteAntigo(nó)
         se nenhum: se nó.essencial: devolver telaParaVersaoAntiga(tela)   // só tipos do primeiro catálogo
                    senão: remover nó
  devolver descricao
```

Estratégia de testes:

- Teste de contrato do esquema: validador compartilhado por servidor e clientes, com payloads dourados por tipo e versão.
- Teste de renderização por componente (instantâneo visual por tipo/versão/tema/tamanho de fonte) no catálogo isolado, sem servidor.
- Teste de degradação: cada payload dourado de versão N executado contra clientes N-1, N-2; tipo desconhecido, ação desconhecida, condição desconhecida, payload inválido.
- Teste de paridade entre plataformas com os mesmos payloads.
- Teste de ponta a ponta limitado a poucos fluxos críticos; telas configuradas localmente servem de base para depuração e prototipação.
- Em produção: telemetria por tipo/versão, taxa de contingência, erros de validação, tempo até renderizar.

## Referências

**Livros**

- Gergely Orosz, *Building Mobile Apps at Scale: 39 Engineering Challenges*, capítulos sobre arquitetura de aplicativo e lançamento/atualização de apps em escala — https://www.google.com/books/feeds/volumes?q=Building+Mobile+Apps+at+Scale+Orosz — embasa: existência, escopo (apps com milhões de usuários e grandes equipes) e motivação de atualização lenta em loja (a página aberta traz só metadados; não aberto: citado por conhecimento consolidado, capítulos sobre arquitetura de app; a regra vem confirmada pelas outras fontes abertas).

**Artigos/papers**

- Rafael Ring, "Mobile Server-Driven UI at Scale" (apresentação com resumo e transcrição), InfoQ — https://www.infoq.com/presentations/mobile-server-driven-ui-scale — embasa: gerações de SDUI, esquema como árvore de expressões, cache offline, custos (rede, linguagem própria, payload) e conselho de não ir ao nível máximo sem necessidade.
- "A Deep Dive into Airbnb's Server-Driven UI System" (Airbnb Tech Blog) — tentativa de abrir https://medium.com/airbnb-engineering/a-deep-dive-into-airbnbs-server-driven-ui-system-842244c5f5 retornou HTTP 403; não aberto, não usado como base de regra.

**Blogs**

- Yelp Engineering, "Building a server-driven foundation for mobile app development" — https://engineeringblog.yelp.com/2021/11/building-a-server-driven-foundation-for-mobile-app-development.html — embasa: tela, componentes, ações e propriedades genéricos; regiões da tela; mapa plano de dados; versionamento por componente; custo de versionar objetos inteiros; telas locais para depuração; preocupações de rolagem e memória; nem toda tela se beneficia.
- RevenueCat Engineering, "Server-driven Android SDK" — https://www.revenuecat.com/blog/engineering/server-driven-android-sdk — embasa: pipeline em três estágios (desserialização tolerante, compilação/validação, renderização), subárvore `fallback`, tratamento de condição desconhecida, configuração inválida cai para tela padrão, resolução no dispositivo de tema/localidade/janela, custo de paridade entre plataformas e componente novo depender de release.
- Careem Engineering, "How server-driven UI is revolutionizing mobile app experiences" — https://engineering.careem.com/posts/app-engine-server-driven-ui — embasa: cliente como renderizador fino, ferramenta de autoria para operações de produto e mudanças em horas em vez de semanas (o post não discute custos nem versionamento).

**Sites/guias de referência**

- Apollo GraphQL, documentação "Server-driven UI: basics" — https://www.apollographql.com/docs/graphos/schema-design/guides/sdui/basics — embasa: princípios (partir do desenho de UI, mover lógica de cliente para servidor, texto pronto e anulável, adoção incremental), custo de adoção e necessidade de sistema de design.
- Thoughtworks, Technology Radar, "Server-driven UI" — https://www.thoughtworks.com/en-us/radar/techniques/server-driven-ui — embasa: aplicar em partes muito dinâmicas, não como substituição geral; risco de "protocolo-deus" e investimento em framework próprio.
