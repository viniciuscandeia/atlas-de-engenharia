---
assunto: arquitetura-de-clientes
resumo: "Como projetar clientes web e móveis que rodam em aparelho, rede e versão fora do controle do time: estrutura, estado, dados, renderização, entrega, desempenho, acessibilidade e evolução em campo."
quando_ler: "ao projetar, revisar ou evoluir qualquer cliente (web, móvel, desktop): escolher renderização e plataforma, organizar módulos e estado, buscar dados, publicar versões e conviver com versões antigas"
---
# Arquitetura de clientes

Leia este índice primeiro. Abra só os tópicos do cenário. Regras em DEVE/DEVERIA/EVITAR; o porquê vem em seguida.

## Regras-núcleo

1. DEVE tratar o cliente como não confiável e reimpor no servidor toda regra de segurança, autorização, preço, limite e integridade. Porque o código do cliente pode ser alterado ou contornado. Ver [01](01-fundamentos-de-arquitetura-de-clientes.md) e [12](12-fronteira-entre-cliente-e-back-end.md).
2. DEVE projetar para o aparelho mediano e a rede ruim, com orçamentos medidos em campo no percentil 75 ou acima. Porque o time testa em hardware melhor que o do usuário. Ver [01](01-fundamentos-de-arquitetura-de-clientes.md), [16](16-build-empacotamento-e-compatibilidade-de-plataformas.md) e [17](17-performance-web.md).
3. DEVE começar pela solução mais simples (documento servido, melhoria progressiva) e subir de complexidade só com requisito nomeado. Porque a decisão cara de reverter é o tipo de cliente, não o componente. Ver [25](25-antipadroes-e-criterios-de-escolha-em-clientes.md) e [01](01-fundamentos-de-arquitetura-de-clientes.md).
4. DEVE escolher a renderização por rota e por trecho, partindo do estático, e nunca pôr dado de usuário em HTML de cache compartilhado. Porque uma estratégia única penaliza as rotas que não a pedem e o cache misturado vaza dados. Ver [10](10-estrategias-de-renderizacao.md) e [11](11-hidratacao-e-interatividade-progressiva.md).
5. DEVE manter funções essenciais (links, formulários) funcionando sem o código do cliente e hidratar só o que é interativo. Porque a hidratação dobra o custo e o JavaScript pode falhar ou demorar. Ver [11](11-hidratacao-e-interatividade-progressiva.md).
6. DEVE manter uma fonte única de verdade por fato, estado mínimo com o resto derivado, e modos exclusivos como união fechada ou máquina de estados. Porque booleanos soltos geram estados impossíveis e inconsistência. Ver [06](06-gerencia-de-estado-no-cliente.md).
7. DEVE tratar dado de servidor como cópia com prazo de validade em camada própria de cache, com chave completa, cancelamento de busca obsoleta e invalidação por família. Porque copiar resposta em estado global gera dado velho e corrida de respostas. Ver [07](07-estado-de-servidor-e-busca-de-dados-no-cliente.md).
8. DEVE modelar cada tela com estados explícitos (carregando, vazio, erro, parcial), contenção de falha por região e nova tentativa só para falha transitória e idempotente. Porque rede lenta e falha são o caso normal. Ver [14](14-estados-de-interface-e-resiliencia-a-rede.md).
9. DEVE separar camadas e módulos por funcionalidade com interface pública mínima e regras de dependência verificadas na integração contínua. Porque convenção sem ferramenta degrada. Ver [04](04-modularizacao-da-aplicacao-cliente.md) e [02](02-componentizacao-e-composicao-de-interface.md).
10. EVITAR dividir em front-ends independentes sem problema organizacional medido; composição em build anula a independência de implantação. Porque o custo de operação e de consistência é alto. Ver [05](05-composicao-de-front-ends-independentes.md).
11. DEVE incluir verificação de versão mínima, interruptor remoto e configuração remota antes do primeiro binário distribuído. Porque versões anteriores ao mecanismo nunca mais são alcançadas. Ver [23](23-convivencia-com-versoes-antigas-em-campo.md) e [22](22-distribuicao-de-clientes-moveis.md).
12. DEVE evoluir contratos de forma aditiva e ler com tolerância (ignorar campo extra, enumeração desconhecida com caso seguro). Porque versões antigas ficam em campo por muito tempo. Ver [12](12-fronteira-entre-cliente-e-back-end.md), [13](13-interface-dirigida-pelo-servidor.md) e [23](23-convivencia-com-versoes-antigas-em-campo.md).
13. DEVE liberar binário móvel de forma gradual, com critérios numéricos de pausa definidos antes; corrigir à frente, pois binário instalado não volta. Porque pausar não desinstala. Ver [22](22-distribuicao-de-clientes-moveis.md).
14. DEVE tratar o processo móvel como descartável: salvar estado ao ir para segundo plano e testar a morte do processo por tela. Porque o sistema encerra o processo sem aviso. Ver [21](21-arquiteturas-de-clientes-moveis.md), [15](15-persistencia-local-no-cliente.md) e [08](08-roteamento-e-navegacao-no-cliente.md).
15. DEVE embutir acessibilidade e internacionalização desde o primeiro componente (semântica nativa, nome acessível, mensagens completas, plural por categoria). Porque retrofit custa mais e a automação cobre pouco. Ver [19](19-acessibilidade.md), [20](20-internacionalizacao-de-texto.md) e [03](03-sistemas-de-design-e-bibliotecas-de-componentes.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|---|---|---|---|
| 01 | [Fundamentos de arquitetura de clientes](01-fundamentos-de-arquitetura-de-clientes.md) | Restrições do ambiente cliente, tipos de cliente, eixos de decisão, atributos de qualidade | Ao iniciar qualquer cliente ou escolher entre documento e aplicação |
| 02 | [Componentização e composição de interface](02-componentizacao-e-composicao-de-interface.md) | Contrato de componente, composição, apresentação x orquestração, controlado x não controlado | Ao desenhar componentes ou decidir extrair, generalizar ou duplicar |
| 03 | [Sistemas de design e bibliotecas de componentes](03-sistemas-de-design-e-bibliotecas-de-componentes.md) | Tokens em camadas, tema e modo, versionamento, governança, adoção | Ao criar ou manter uma biblioteca de componentes compartilhada |
| 04 | [Modularização da aplicação cliente](04-modularizacao-da-aplicacao-cliente.md) | Camadas, módulos por funcionalidade, regras de dependência, injeção, compartilhamento entre plataformas | Ao estruturar ou dividir uma base de código que cresce |
| 05 | [Composição de front-ends independentes](05-composicao-de-front-ends-independentes.md) | Formas de composição, hospedeiro, contrato, antipadrões | Ao avaliar dividir o cliente entre times com implantação independente |
| 06 | [Gerência de estado no cliente](06-gerencia-de-estado-no-cliente.md) | Taxonomia do estado, onde cada tipo vive, derivação, estados impossíveis | Ao escolher onde e como guardar estado ou ao diagnosticar inconsistência |
| 07 | [Estado de servidor e busca de dados](07-estado-de-servidor-e-busca-de-dados-no-cliente.md) | Cache de consulta, revalidação, invalidação, otimismo, cascatas | Ao desenhar leitura e escrita de dados remotos |
| 08 | [Roteamento e navegação](08-roteamento-e-navegacao-no-cliente.md) | Endereço como estado, carga por rota, guardas, foco, pilha e links profundos | Ao desenhar navegação web ou móvel |
| 09 | [Formulários e entrada de dados](09-formularios-e-entrada-de-dados.md) | Máquina de estados, validação, erros do servidor, envio sem duplicidade, rascunho | Ao construir ou revisar formulários |
| 10 | [Estratégias de renderização](10-estrategias-de-renderizacao.md) | CSR, SSR, SSG, regeneração, fluxo, componentes de servidor, borda | Ao escolher como e onde renderizar cada rota |
| 11 | [Hidratação e interatividade progressiva](11-hidratacao-e-interatividade-progressiva.md) | Custo da hidratação, ilhas, retomada, divergência servidor/cliente | Ao ter página renderizada no servidor lenta para interagir |
| 12 | [Fronteira entre cliente e back-end](12-fronteira-entre-cliente-e-back-end.md) | Camada intermediária, camada de acesso, leitor tolerante, onde fica a lógica | Ao definir contrato e responsabilidades entre cliente e servidor |
| 13 | [Interface dirigida pelo servidor](13-interface-dirigida-pelo-servidor.md) | Descrição de tela no servidor, catálogo versionado, contingência, capacidades | Ao avaliar telas definidas pelo servidor em app móvel |
| 14 | [Estados de interface e resiliência à rede](14-estados-de-interface-e-resiliencia-a-rede.md) | Estados de tela, espera, fronteiras de erro, nova tentativa, 401/429/503 | Ao tratar carregamento, vazio, erro e rede ruim |
| 15 | [Persistência local no cliente](15-persistencia-local-no-cliente.md) | Mecanismos, cotas, migração de esquema, cache de recursos, cofre, limpeza | Ao guardar dados no aparelho ou suportar uso offline |
| 16 | [Build, empacotamento e compatibilidade](16-build-empacotamento-e-compatibilidade-de-plataformas.md) | Divisão de código, hash e cache, orçamento, matriz de suporte, defasagem de versão | Ao configurar build e entrega web |
| 17 | [Performance web](17-performance-web.md) | LCP, INP, CLS, caminho crítico, tarefas longas, imagens, fontes, terceiros | Ao otimizar ou orçar desempenho web |
| 18 | [Performance mobile](18-performance-mobile.md) | Partida fria, quadro, memória, rádio e bateria, segundo plano, tamanho | Ao otimizar app móvel |
| 19 | [Acessibilidade](19-acessibilidade.md) | Semântica, nome, teclado e foco, modais, formulários, contraste, testes | Ao construir, revisar ou testar acessibilidade |
| 20 | [Internacionalização de texto](20-internacionalizacao-de-texto.md) | Mensagens completas, plural, gênero, direção, expansão, pseudolocalização | Ao externalizar texto ou suportar novos idiomas |
| 21 | [Arquiteturas de clientes móveis](21-arquiteturas-de-clientes-moveis.md) | Famílias de abordagem, ciclo de vida, segundo plano, push, permissões, telas | Ao escolher a abordagem móvel ou tratar ciclo de vida |
| 22 | [Distribuição de clientes móveis](22-distribuicao-de-clientes-moveis.md) | Lojas, trem de lançamentos, liberação gradual, chaves, atualização pelo ar | Ao planejar publicação e hotfix móvel |
| 23 | [Convivência com versões antigas em campo](23-convivencia-com-versoes-antigas-em-campo.md) | Versão mínima, atualização forçada, interruptor remoto, leitor tolerante, encerramento | Antes do primeiro lançamento e ao evoluir contratos |
| 24 | [Observabilidade no cliente](24-observabilidade-no-cliente.md) | Campo x laboratório, sinais, símbolos, correlação, saúde por versão, privacidade | Ao instrumentar erros, desempenho e liberação |
| 25 | [Antipadrões e critérios de escolha](25-antipadroes-e-criterios-de-escolha-em-clientes.md) | Antipadrões, matrizes de decisão, checklists de revisão | Ao decidir arquitetura ou revisar antes de produção |

## Ordem de leitura sugerida

- Sistema novo (web): 01, 25, 10, 11, 04, 02, 06, 07, 08, 14, 19, 20, 16, 17, 24.
- Sistema novo (móvel): 01, 21, 04, 06, 07, 15, 23, 22, 18, 24, 19, 20.
- Problema de performance web: 24, 17, 16, 10, 11, 07.
- Problema de performance móvel: 24, 18, 21, 15, 07.
- Dados inconsistentes ou telas "piscando": 06, 07, 14, 09.
- Crescimento de times ou da base de código: 04, 02, 03, 05, 25.
- Primeiro lançamento ou versões antigas quebrando: 23, 22, 13, 12, 24.
- Acessibilidade ou novos idiomas: 19, 20, 03, 09.
- Formulários: 09, 14, 19.
- Revisão pré-produção: 25, depois os checklists de cada tópico relevante.

## Bibliografia essencial

Mais citados entre os tópicos. Lista completa em `_pesquisa/fontes/arquitetura-de-clientes.md`.

- web.dev, Rendering on the Web: https://web.dev/articles/rendering-on-the-web
- web.dev, Web Vitals: https://web.dev/articles/vitals
- Keith, Resilient Web Design: https://resilientwebdesign.com/
- Grigorik, High Performance Browser Networking: https://hpbn.co/
- Fowler, Presentation Domain Data Layering: https://martinfowler.com/bliki/PresentationDomainDataLayering.html
- Fowler, Modularizing React Apps: https://martinfowler.com/articles/modularizing-react-apps.html
- Fowler, Micro Frontends: https://martinfowler.com/articles/micro-frontends.html
- Orosz, Building Mobile Apps at Scale: https://www.mobileatscale.com/
- Orosz, 10 engineering challenges of mobile apps: https://blog.pragmaticengineer.com/10-engineering-challenges-due-to-the-nature-of-mobile-applications/
- Frost, Atomic Design: https://atomicdesign.bradfrost.com/chapter-2/
- Pickering, Inclusive Components: https://inclusive-components.design/
- W3C, WCAG 2.2: https://www.w3.org/TR/WCAG22/
- W3C, ARIA Authoring Practices: https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/
- Dodds, Application State Management: https://kentcdodds.com/blog/application-state-management-with-react
- Newman, Backends for Frontends: https://samnewman.io/patterns/architectural/bff/
- Russell, Performance Inequality Gap 2026: https://infrequently.org/2025/11/performance-inequality-gap-2026/
- Moseley e Marks, Out of the Tar Pit: https://curtclifton.net/papers/MoseleyMarks06a.pdf
- Documentação de arquitetura Android: https://developer.android.com/topic/architecture
- RFC 1122, princípio da robustez: https://www.rfc-editor.org/rfc/rfc1122#section-1.2.2
- Unicode, UAX 9 (algoritmo bidirecional): https://unicode.org/reports/tr9/
