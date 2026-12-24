---
assunto: arquitetura-e-estilos
resumo: Estilos arquiteturais (camadas, hexagonal, clean/onion, fatias verticais, monolito modular, serviços, microsserviços, eventos, CQRS, event sourcing, pipeline, microkernel, sem servidor, espaço) e padrões de apresentação, com critérios de escolha, combinação e evolução.
quando_ler: ao escolher o estilo de um sistema novo, ao definir fronteiras internas de um sistema, ao decidir dividir ou não um monolito em serviços, ao projetar interação e dados entre serviços, ao estruturar a camada de apresentação ou ao diagnosticar um sistema cuja arquitetura trava a mudança.
---

# Arquitetura e estilos: índice para agentes

Leia primeiro as regras-núcleo. Abra o tópico indicado só quando a tarefa tocar o tema. Cada tópico traz regras numeradas, tabela de decisões, checklist e antipadrões. Tópicos com subpasta (06, 14, 16) têm um `INDICE.md` próprio: leia-o e abra só o subtópico necessário.

## Regras-núcleo

1. DEVE descrever a arquitetura como componentes, conectores e restrições, e registrar para cada restrição a propriedade que ela compra e o custo que cobra, antes de escolher um estilo pelo nome. Estilo é um conjunto de restrições, não um rótulo. Ver [01](01-fundamentos-de-estilos-arquiteturais.md).
2. DEVE classificar o sistema nos eixos particionamento (técnico ou por domínio), topologia (monolítica ou distribuída), comunicação e propriedade dos dados antes de comparar estilos, porque os estilos diferem nesses eixos e a tabela de características de um estilo é só tendência. Ver [01](01-fundamentos-de-estilos-arquiteturais.md), [21](21-selecao-combinacao-e-evolucao-de-estilos.md).
3. DEVE começar por monolito modular quando o domínio é incerto e distribuir só com evidência medida (escala heterogênea, contenção entre equipes, isolamento de falha, tecnologias distintas), porque toda chamada entre processos paga as falácias da computação distribuída e fronteira errada custa caro. Ver [07](07-monolito-modular.md), [21](21-selecao-combinacao-e-evolucao-de-estilos.md).
4. DEVE manter as dependências em uma só direção e impor a regra por verificação automática no build, porque linguagens não têm construto de camada e a regra apodrece sem teste. Ver [02](02-arquitetura-em-camadas.md), [03](03-arquitetura-hexagonal.md), [07](07-monolito-modular.md).
5. DEVE manter o núcleo do domínio sem importar adaptador, driver, protocolo ou framework: portas definidas pelas necessidades do núcleo, adaptadores só traduzem, montagem só na raiz de composição, transação na fronteira do caso de uso. Ver [03](03-arquitetura-hexagonal.md), [04](04-arquiteturas-clean-e-onion.md).
6. DEVERIA cortar o nível superior por capacidade de negócio (fatia vertical ou módulo) e manter camadas dentro de cada corte; regra de negócio usada por mais de uma fatia vai para o domínio, e duplicar é preferível a extrair antes de três usos reais. Ver [05](05-fatias-verticais.md), [02](02-arquitetura-em-camadas.md).
7. DEVE dar a cada dado um único dono de escrita, com esquema próprio por módulo ou serviço e credencial própria por serviço, e acessar dado alheio só por API, evento, cópia somente leitura ou relatório; EVITAR banco de integração, porque banco compartilhado destrói a autonomia. Módulos de um monolito de banco único podem dividir uma transação, como exceção registrada. Ver [11](11-dados-em-arquiteturas-de-servicos.md), [07](07-monolito-modular.md).
8. DEVE tratar implantação independente como critério de aceitação de cada serviço, e fundir ou redesenhar serviços que mudam juntos, compartilham modelo ou exigem transação atômica entre si; EVITAR serviço por entidade, por camada e nanosserviços, porque isso produz monolito distribuído. Ver [09](09-microsservicos.md), [10](10-granularidade-de-servicos-e-monolito-distribuido.md).
9. DEVE decidir comunicação (síncrona ou assíncrona), forma da mensagem (comando ou evento) e coordenação (orquestração ou coreografia) por fluxo de negócio; calcular disponibilidade (produto) e latência (soma) de cada cadeia síncrona crítica; orquestrar dentro do contexto dono do processo e coreografar entre contextos. Ver [12](12-interacao-entre-servicos-orquestracao-e-coreografia.md).
10. DEVE declarar objetivo mensurável antes de decompor um monolito, medir acoplamento, extrair primeiro a capacidade de borda e fechar cada passo por completo (construir, redirecionar todos os consumidores, remover o caminho antigo); parar em estágio intermediário é resultado legítimo. Ver [13](13-decomposicao-de-monolito-em-servicos.md).
11. DEVE separar evento (fato passado para destinatários desconhecidos) de comando (pedido a um destinatário), tratar evento externo como contrato com dono, esquema e versão, e dar visibilidade ao fluxo (correlação, catálogo, mapa, detecção de processo parado); EVITAR eventos genéricos de alteração e cadeias invisíveis. Ver [14](14-arquitetura-orientada-a-eventos/INDICE.md).
12. DEVERIA aplicar CQRS e event sourcing por contexto delimitado e só onde existe o problema específico, no menor nível do espectro; nenhum dos dois exige o outro, nem mensageria, nem dois bancos. Cada fluxo que lê logo após escrever precisa de técnica explícita para o atraso. Ver [15](15-cqrs.md), [16](16-event-sourcing/INDICE.md).
13. DEVE manter a apresentação dependente do domínio, nunca o inverso, e a lógica de tela fora dos objetos de interface: estado de tela como valor único com variantes exclusivas, validação de formato na apresentação e invariantes no domínio. Ver [06](06-padroes-de-apresentacao/INDICE.md).
14. DEVE usar estilos de parte (pipeline, microkernel, sem servidor, espaço) só onde o problema específico existe: filtros independentes com formato único de dado; núcleo mínimo com contrato de extensão versionado; função sem estado com concorrência limitada ao recurso de capacidade fixa; estimativa de colisões antes de replicar dados em memória. Ver [17](17-estilo-pipeline.md), [18](18-microkernel-e-plug-ins.md), [19](19-arquitetura-sem-servidor.md), [20](20-arquitetura-baseada-em-espaco.md).
15. DEVE registrar a decisão de estilo com gatilhos mensuráveis de revisão (acoplamento de mudança, contenção, escala heterogênea, latência em cadeia, esforço de plataforma) e tratar a consolidação de serviços finos como saída legítima, porque a escolha envelhece com o contexto. Ver [21](21-selecao-combinacao-e-evolucao-de-estilos.md), [10](10-granularidade-de-servicos-e-monolito-distribuido.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Fundamentos de estilos arquiteturais](01-fundamentos-de-estilos-arquiteturais.md) | Componentes, conectores, restrições, eixos de comparação, quantum, conascência, falácias da distribuição | Antes de comparar ou nomear qualquer estilo |
| 02 | [Arquitetura em camadas](02-arquitetura-em-camadas.md) | Camada x tier, camadas abertas e fechadas, sumidouro, modelo anêmico, limites do corte técnico | Estilo inicial, regras de dependência entre camadas |
| 03 | [Arquitetura hexagonal](03-arquitetura-hexagonal.md) | Portas e adaptadores, lados dirigente e dirigido, mapeamento, raiz de composição, migração gradual | Isolar domínio de infraestrutura, testar o núcleo |
| 04 | [Arquiteturas clean e onion](04-arquiteturas-clean-e-onion.md) | Regra de dependência, anéis, dados nas fronteiras, núcleo funcional, versão reduzida, críticas | Decidir quanto da estrutura completa adotar |
| 05 | [Fatias verticais](05-fatias-verticais.md) | Organizar por funcionalidade, compartilhar x duplicar, regra dos três usos, quando a fatia vira módulo | Camadas viraram obstáculo, mudança toca todas as camadas |
| 06 | [Padrões de apresentação](06-padroes-de-apresentacao/INDICE.md) | MVC, MVP, MVVM, fluxo unidirecional e MVI; estado de tela, validação, navegação, testabilidade | Projetar ou revisar a camada de tela |
| 07 | [Monolito modular](07-monolito-modular.md) | Módulos por negócio, interface pública, dados com dono, eventos em processo, enforcement, limites | Sistema novo, ou monolito que precisa de fronteiras |
| 08 | [Arquitetura baseada em serviços e SOA](08-arquitetura-baseada-em-servicos-e-soa.md) | Poucos serviços grandes com banco compartilhado particionado; SOA clássica, barramento e por que falhou | Passo intermediário entre monolito e microsserviços |
| 09 | [Microsserviços](09-microsservicos.md) | Propriedades definidoras, ganhos, custos, pré-requisitos, BFF, código compartilhado, retornos ao monolito | Antes de adotar ou ao avaliar o estilo |
| 10 | [Granularidade e monolito distribuído](10-granularidade-de-servicos-e-monolito-distribuido.md) | Desintegradores e integradores, critérios de corte, quatro acoplamentos, saídas, medição | Definir tamanho de serviço, diagnosticar acoplamento |
| 11 | [Dados em arquiteturas de serviços](11-dados-em-arquiteturas-de-servicos.md) | Dono único, isolamento, propriedade de tabela, acesso a dado alheio, relatórios, dados de referência | Separar dados ou consumir dado de outro serviço |
| 12 | [Interação entre serviços](12-interacao-entre-servicos-orquestracao-e-coreografia.md) | Síncrono x assíncrono, comando x evento, orquestração x coreografia, estado do fluxo, erros | Projetar fluxo que cruza serviços |
| 13 | [Decomposição de monolito em serviços](13-decomposicao-de-monolito-em-servicos.md) | Quando decompor, decomponibilidade, ordem de extração, divisão do banco, convivência, pontos de parada | Planejar ou executar extração de serviços |
| 14 | [Arquitetura orientada a eventos](14-arquitetura-orientada-a-eventos/INDICE.md) | Evento x comando, padrões de uso, topologias, consistência eventual, antipadrões, quando adotar | Adotar eventos ou depurar sistema orientado a eventos |
| 15 | [CQRS](15-cqrs.md) | Espectro de adoção, comandos por tarefa, projeções, atraso entre escrita e leitura, reconstrução | Modelos de leitura e escrita divergentes |
| 16 | [Event sourcing](16-event-sourcing/INDICE.md) | Eventos como fonte de verdade, versão esperada, snapshots, projeções, evolução, dados pessoais | Decidir ou operar persistência por eventos |
| 17 | [Estilo pipeline](17-estilo-pipeline.md) | Dutos e filtros, formato de dado, erro no meio do fluxo, contrapressão, interceptadores | Processamento em etapas de dados ou requisições |
| 18 | [Microkernel e plug-ins](18-microkernel-e-plug-ins.md) | Núcleo mínimo, pontos de extensão, registro, isolamento, versionamento, terceiros | Produto com variações por cliente ou extensões |
| 19 | [Arquitetura sem servidor](19-arquitetura-sem-servidor.md) | Funções e serviços gerenciados, estado externo, partida a frio, concorrência, dependência do provedor | Carga em picos, orientada a eventos |
| 20 | [Arquitetura baseada em espaço](20-arquitetura-baseada-em-espaco.md) | Grade de dados em memória, topologias, bomba de dados, colisões, aquecimento, quando é raro | Pico de concorrência que o banco não suporta |
| 21 | [Seleção, combinação e evolução de estilos](21-selecao-combinacao-e-evolucao-de-estilos.md) | Eixos de escolha, comparação lado a lado, fatores de contexto, combinações, gatilhos de evolução | Decidir o estilo e registrar a decisão |

## Ordem de leitura sugerida

- Sistema novo: 01, 21, 07, 02, 03, 05; depois 04 se o domínio justificar a estrutura completa.
- Escolher ou revisar o estilo de um sistema existente: 01, 21, 10, 09.
- Camadas viraram obstáculo (toda mudança toca tudo): 02, 05, 07, 03.
- Isolar o domínio de framework e infraestrutura: 03, 04, 02.
- Considerar microsserviços: 21, 09, 10, 08, 07, 11, 12.
- Dividir um monolito: 13, 10, 11, 07, 12; antes, 21 e 07.
- Sistema distribuído lento, frágil ou acoplado (monolito distribuído): 10, 12, 11, 13.
- Dados em arquitetura de serviços: 11, 12, 15, 14.
- Fluxo entre serviços com várias etapas: 12, 14, 15; 16 só se a auditoria ou a reconstrução do estado justificar.
- Adotar eventos: 14, 12, 15; depois 16 se o histórico for a fonte de verdade.
- Camada de tela: 06, depois 02 e 03.
- Produto extensível ou com variação por cliente: 18, 07, 21.
- Pico de carga ou escala elástica: 19, 20, 21; esgote antes cache, réplica e escala simples.
- Processamento em etapas: 17, 14, 19.

## Bibliografia essencial

Livros (a maioria só por página oficial, sumário ou resenha; ver ressalvas em cada tópico):

- Richards e Ford, Fundamentals of Software Architecture. Resumo por capítulo: https://danlebrero.com/2021/11/17/fundamentals-of-software-architecture-summary/ (01, 02, 05, 08, 17, 18, 20)
- Ford, Richards, Sadalage e Dehghani, Software Architecture: The Hard Parts. https://www.thoughtworks.com/en-us/insights/books/software-architecture-hard-parts (10, 11, 12, 13, 21)
- Newman, Monolith to Microservices. https://samnewman.io/books/monolith-to-microservices/ (07, 09, 13)
- Newman, Building Microservices, 2ª ed. https://samnewman.io/books/building_microservices_2nd_edition/ (09, 12); amostra oficial do capítulo de divisão do monolito (1ª ed.): https://www.thoughtworks.com/content/dam/thoughtworks/documents/books/bk_building-microservices-chapter-5_en.pdf (11, 13)
- Hohpe e Woolf, Enterprise Integration Patterns. https://www.enterpriseintegrationpatterns.com/patterns/messaging/Messaging.html (12, 14, 17)
- Fowler, Patterns of Enterprise Application Architecture. https://martinfowler.com/books/eaa.html (02, 06)
- Evans, Domain-Driven Design Reference. https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf (02)
- Hombergs, Get Your Hands Dirty on Clean Architecture. https://leanpub.com/get-your-hands-dirty-on-clean-architecture (03, 04)
- Betts et al., Exploring CQRS and Event Sourcing (livro gratuito). https://learn.microsoft.com/en-us/previous-versions/msp-n-p/jj591573(v=pandp.10) (15, 16)
- Bass, Clements e Kazman, Software Architecture in Practice. https://www.sei.cmu.edu/library/software-architecture-in-practice-third-edition/ (01)
- Khononov, Balancing Coupling in Software Design. https://www.infoq.com/podcasts/balancing-coupling-software-design (10)
- Richardson, Microservices Patterns. https://microservices.io/book (09)

Artigos e papers:

- Fielding, Architectural Styles and the Design of Network-based Software Architectures, caps. 1 e 3. https://www.ics.uci.edu/~fielding/pubs/dissertation/software_arch.htm (01)
- Garlan e Shaw, An Introduction to Software Architecture. https://www.cs.cmu.edu/afs/cs/project/able/ftp/intro_softarch/intro_softarch.pdf (01, 17)
- Parnas, On the Criteria To Be Used in Decomposing Systems into Modules. https://wstomv.win.tue.nl/edu/2ip30/references/criteria_for_modularization.pdf (07, 10)
- Foote e Yoder, Big Ball of Mud. http://www.laputan.org/mud/ (01)
- Krasner e Pope, A Cookbook for Using the Model-View-Controller User Interface Paradigm. https://ics.uci.edu/~dfredmil/ics227-SQ04/papers/KrasnerPope88.pdf (06)
- Helland, Data on the Outside versus Data on the Inside. https://www.cidrdb.org/cidr2005/papers/P12.pdf (11)
- Belle et al., estudo do padrão em camadas. https://arxiv.org/pdf/2112.01644 (02)
- Hellerstein et al., Serverless Computing: One Step Forward, Two Steps Back. https://ar5iv.labs.arxiv.org/html/1812.03651 (19)
- Overeem et al., desafios de event sourcing. https://ar5iv.labs.arxiv.org/html/2104.01146 (16)

Artigos de referência de engenharia:

- Cockburn, Hexagonal Architecture. https://alistair.cockburn.us/hexagonal-architecture/ (03)
- Martin, The Clean Architecture. https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html (04)
- Fowler, Microservices (com Lewis). https://martinfowler.com/articles/microservices.html (08, 09, 10)
- Fowler, Monolith First. https://martinfowler.com/bliki/MonolithFirst.html (01, 07, 09, 13, 21)
- Fowler, What do you mean by "Event-Driven"? https://martinfowler.com/articles/201701-event-driven.html (12, 14, 16)
- Fowler, CQRS. https://martinfowler.com/bliki/CQRS.html (15)
- Fowler, Event Sourcing. https://martinfowler.com/eaaDev/EventSourcing.html (16)
- Fowler, GUI Architectures. https://martinfowler.com/eaaDev/uiArchs.html (06)
- Richardson, catálogo de padrões. https://microservices.io/patterns/index.html (09, 11, 12, 13)
- Bogard, Vertical Slice Architecture. https://www.jimmybogard.com/vertical-slice-architecture/ (05, 15)
- Microsoft, guia de estilos de arquitetura. https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/ (21)
- Roberts, Serverless Architectures (publicado no site de Fowler). https://martinfowler.com/articles/serverless.html (19)

Fontes completas por tópico: `_pesquisa/fontes/arquitetura-e-estilos.md`.
