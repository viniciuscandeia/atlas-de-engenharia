---
assunto: "construcao-do-zero"
resumo: "Roteiro de como construir um sistema do zero, em ordem: doze fases com o foco de cada momento, o que sai pronto, o critério para avançar, o que adiar e com qual gatilho, e os links para os tópicos donos do conteúdo técnico nos demais assuntos."
quando_ler: "Ao começar um sistema novo, ao decidir o que fazer primeiro e o que deixar para depois, ao conferir se dá para avançar de etapa, ao assumir um projeto já começado e precisar saber o que falta, ou quando a dúvida for de ordem e de foco e não de técnica."
---

# Construção do zero: índice para agentes

Este assunto é dono da **ordem** e do **foco por fase**. O conteúdo técnico (como modelar, como testar, como autenticar) pertence aos outros assuntos e é só apontado daqui. Leia a sequência e as regras-núcleo; abra o arquivo da fase em que o projeto está; siga os links da tabela "Onde está o conhecimento" de cada fase só quando precisar da técnica.

Todo arquivo de fase tem a mesma forma: foco, por que vem ali, o que sai pronto, o que adiar e o gatilho, rigor conforme o porte, critério para avançar (no checklist "Ao revisar"), antipadrões e a continuação de um mesmo exemplo.

## A sequência em uma tela

| Fase | Preocupação principal | Sai pronto | Critério para avançar |
|---|---|---|---|
| **Entender** | | | |
| [01](01-entender-o-problema-e-o-dominio.md) Problema e domínio | Qual é o problema, de quem, e com que palavras | Problema declarado, glossário, subdomínios classificados, contextos candidatos | Alguém do domínio leu e confirmou o problema e os termos |
| [02](02-requisitos-e-atributos-de-qualidade.md) Requisitos e qualidade | O que o sistema precisa fazer e quão bem, com número | Fluxo central, conta de carga, 3 a 5 cenários de qualidade com medida, restrições | Todo cenário tem medida e forma de verificar; limiares aceitos pelo dono do produto |
| [03](03-riscos-e-escopo-minimo.md) Riscos e escopo mínimo | O que pode fazer falhar e qual é a menor versão que testa a hipótese | Riscos com tratamento e fase, hipótese com critério numérico, escopo mínimo, adiados com gatilho | Todo risco alto tem tratamento designado; escopo cabe no apetite |
| **Decidir** | | | |
| [04](04-arquitetura-e-registro-de-decisoes.md) Arquitetura e decisões | As poucas decisões estruturais caras de reverter | Dois diagramas, módulos e donos dos dados, registros de decisão, adiados técnicos com número | Toda decisão de mão única registrada com alternativa e gatilho; fases 05 a 07 desbloqueadas |
| [05](05-decisoes-de-dados.md) Decisões de dados | O que, depois de gravado, só muda com migração | Modelo do fluxo central, invariantes com mecanismo, isolamento, identificadores, dinheiro, tempo, inventário de dados sensíveis | Cada invariante tem mecanismo e teste nomeado; as quatro decisões registradas |
| [06](06-contratos.md) Contratos | As convenções de fronteira que quebram consumidores se mudarem | Convenções registradas, descrição formal das operações do escopo mínimo, códigos de erro, fronteira com terceiros | Toda operação do escopo mínimo descrita; política de evolução escrita |
| **Construir** | | | |
| [07](07-esqueleto-ambulante-com-pipeline.md) Esqueleto com pipeline | Provar que as decisões funcionam juntas no ambiente real | Uma operação de ponta a ponta em produção, pipeline sem passo manual, autenticação real, migração, telemetria mínima | Um envio à linha principal chega a produção sozinho; teste de ponta a ponta verde no ambiente |
| [08](08-linha-de-base-de-seguranca-e-identidade.md) Linha de base de segurança | O que alguém conseguiria fazer se entrasse dado real amanhã | Ameaças com tratamento e dono, autorização em ponto único, prova de isolamento por operação, verificações no pipeline, auditoria | Ameaças sobre dinheiro, dado pessoal e isolamento tratadas; pipeline barra segredo e operação sem teste de acesso cruzado |
| [09](09-primeira-fatia-vertical-com-testes.md) Primeira fatia com testes | Entregar valor real e fixar o molde das fatias | Fatia do fluxo central em produção, exemplos de aceite automatizados, definição de pronto, fila de fatias | Fatia implantada, demonstrada a alguém do domínio e cumprindo a definição de pronto |
| **Operar** | | | |
| [10](10-prontidao-para-operar.md) Prontidão para operar | Saber que está ruim, quem age, como voltar, como recuperar | Objetivo de nível de serviço e orçamento de erro, alertas com runbook, restauração e reversão ensaiadas, plantão, limite de custo | Restauração e reversão executadas e medidas; todo alerta disparado de propósito uma vez |
| [11](11-lancamento.md) Lançamento | Expor a usuários reais limitando o estrago de cada erro | Plano de ondas, critérios de avançar e recuar, dados iniciais conferidos, suporte, medição da hipótese | Cada onda cumpriu o critério na janela inteira; todo o público do piloto dentro |
| [12](12-evolucao.md) Evolução | O que os dados mandam mudar | Decisão sobre a hipótese, gatilhos conferidos, dívidas registradas, próximas fatias | Não termina: ciclo com cadência fixa |

## Não é cascata

As fases são focos sucessivos, não portões estanques. Três propriedades impedem que a sequência vire cascata:

1. **Cada fase é curta e termina por critério, não por completude.** No exemplo, as seis primeiras fases somam 9 dias de 30.
2. **Código de produção no ar acontece na fase 07, não no fim.** Tudo o que vem depois é feito sobre um sistema que já roda em produção.
3. **Segurança, testes e operação são fios contínuos.** Começam nas primeiras fases e só são aprofundados nas fases que levam seu nome.

| Fase | Segurança | Testes | Operação |
|---|---|---|---|
| 01 | Dados sensíveis e obrigações legais anotados | Termos do glossário viram vocabulário dos testes | Quem vai operar e com que experiência |
| 02 | Isolamento e privacidade como cenário com medida | Todo cenário nasce com a forma de verificar | Disponibilidade, latência e custo com número |
| 03 | Primeira passada de ameaças; segurança é inegociável no corte de escopo | Todo risco aponta o teste que prova a mitigação | Falta de experiência de operação é risco registrado |
| 04 | Autenticação adotada, não construída; fronteiras de confiança no diagrama | Estrutura escolhida para ser testável | Plataforma escolhida pelo que o time opera |
| 05 | Isolamento entre clientes; classificação e retenção | Cada invariante nomeia seu teste | Migração versionada; objetivos de recuperação com número |
| 06 | Identidade vem de fonte autenticada; autorização por objeto no contrato | Descrição formal vira fonte de testes | Correlação e código de erro estável |
| 07 | **Autenticação real, teste de acesso cruzado, segredos fora do repositório** | **Primeiro teste de ponta a ponta e de cenário de qualidade no pipeline** | **Implantação automática em produção, log estruturado, métrica, verificação de saúde** |
| 08 | Aprofunda: modelo de ameaças, autorização, verificações, auditoria | Todo controle tem teste | Rotação de segredo ensaiada; acesso a produção limitado |
| 09 | Cada fatia herda os critérios de aceite de segurança | Aprofunda: distribuição por nível, definição de pronto | Cada fatia instrumenta seus eventos de negócio |
| 10 | Alertas de segurança no canal de plantão | Restauração, reversão e alertas testados de verdade | Aprofunda: objetivo, alertas, runbooks, plantão |
| 11 | Ameaças aceitas "até o lançamento" reavaliadas | Suíte completa antes de cada onda | Plantão ativo desde a primeira onda |
| 12 | Ameaças revistas a cada mudança de exposição | A suíte é o que mantém a mudança barata | Objetivos recalibrados; incidentes analisados |

## O que corre em paralelo e onde se volta

**Em paralelo.**

- Fases 01 e 02: entrevistas e levantamento de fluxo alimentam as duas; a 02 só fecha depois da 01.
- Fases 05 e 06: pessoas diferentes podem conduzi-las, desde que identificadores, dinheiro e tempo (05) fechem antes de o contrato ser publicado (06).
- Fase 08 e a preparação da fase 09 (exemplos de aceite com o domínio).
- Fase 10 e as fatias restantes do escopo mínimo: parte do time cuida da prontidão, o resto termina as operações.
- Fase 12 corre para sempre, junto com novas passagens pelas outras.

**Onde se volta.**

| Sinal | Volta para |
|---|---|
| Termo ambíguo, ator novo, pedido que não cabe no problema declarado | 01 |
| Atributo de qualidade novo ou limiar que se mostrou errado | 02 |
| Experimento respondeu "não"; prazo estourou o apetite; hipótese refutada no piloto | 03 (e 01, se a hipótese caiu) |
| Esqueleto contradiz uma decisão; gatilho de adiado técnico disparou | 04 |
| Invariante violada em produção; novo dado sensível | 05 |
| Mudança incompatível inevitável; novo consumidor externo | 06 |
| Novo componente, novo terceiro, novo tipo de cliente | 07 (travessia mínima antes de funcionalidade) |
| Nova superfície exposta, novo papel, novo dado pessoal | 08 |
| Cada funcionalidade nova | 09 (o ciclo da fatia) |
| Incidente; alerta que faltou ou sobrou | 10 |
| Abertura para público maior | 11 |

## Regras-núcleo

1. DEVE seguir a ordem das fases como ordem de **foco**: em cada momento existe uma preocupação principal, e o que pertence a fases posteriores é adiado de propósito, com gatilho. Porque: tentar resolver tudo ao mesmo tempo é a forma mais comum de não terminar nada.
2. DEVE encerrar cada fase pelo critério de avanço verificável, não por sensação de completude nem por data. Porque: fase sem critério se expande ou é pulada.
3. DEVE entender o problema, medir a qualidade exigida e cortar o escopo (01 a 03) antes de decidir estrutura. Porque: arquitetura decidida antes dos cenários é preferência, e arquitetura para funcionalidade que será cortada é desperdício. Ver [01](01-entender-o-problema-e-o-dominio.md), [02](02-requisitos-e-atributos-de-qualidade.md), [03](03-riscos-e-escopo-minimo.md).
4. DEVE tomar cedo e registrar só as decisões de mão única (fronteiras e dono dos dados, isolamento entre clientes, identificadores, dinheiro, tempo, convenções de contrato) e adiar todo o resto com gatilho mensurável. Porque: decidir tarde o que é caro de reverter custa migração; decidir cedo o que é barato custa complexidade diária. Ver [04](04-arquitetura-e-registro-de-decisoes.md), [05](05-decisoes-de-dados.md), [06](06-contratos.md).
5. DEVE pôr código de produção no ar, pelo pipeline, antes de construir funcionalidade: uma operação de ponta a ponta, com autenticação real, persistência real e a integração de maior risco. Porque: a maior surpresa tardia é de integração e de ambiente, não de regra de negócio. Ver [07](07-esqueleto-ambulante-com-pipeline.md).
6. DEVE começar segurança, testes e operação nas primeiras fases e tê-los em código no esqueleto; as fases 08, 09 e 10 aprofundam, não iniciam. Porque: nenhum dos três se acrescenta depois sem retrabalho e janela de exposição.
7. DEVE fechar a linha de base de segurança antes de entrar dado real de cliente. Porque: retrofit de autorização e de isolamento em código e dados existentes é o mais caro de todos. Ver [08](08-linha-de-base-de-seguranca-e-identidade.md).
8. DEVE construir em fatias verticais, cada uma implantada em produção com testes e cumprindo a mesma definição de pronto. Porque: fatia horizontal adia integração e aprendizado para o fim. Ver [09](09-primeira-fatia-vertical-com-testes.md).
9. DEVE ensaiar restauração, reversão e alertas antes de haver usuário. Porque: procedimento nunca executado falha na primeira vez, que é durante o incidente. Ver [10](10-prontidao-para-operar.md).
10. DEVE lançar em ondas, com critério de avançar e de recuar escrito antes, e tratar o lançamento como o experimento que testa a hipótese da fase 03. Porque: o tamanho da onda é o tamanho do erro, e régua definida depois do resultado não mede nada. Ver [11](11-lancamento.md).
11. DEVE, depois do lançamento, introduzir peça estrutural nova só com gatilho medido disparado, e mudar por substituição incremental. Porque: medição é a única prova de que o custo permanente se paga. Ver [12](12-evolucao.md).
12. DEVE dosar o rigor de cada fase pelo porte e pelo risco: a ordem não muda, a profundidade sim. Porque: o mesmo ritual aplicado a um protótipo e a um sistema regulado erra nos dois.
13. DEVE voltar à fase dona quando a mudança tocar o que ela decide, em qualquer momento da vida do sistema. Porque: o custo de pular o foco de uma fase é o mesmo no dia 5 e no ano 3.
14. EVITAR tratar as fases como cascata: nenhuma espera a anterior estar "completa", e as seis primeiras cabem em dias, não em meses. Porque: o aprendizado que corrige as fases iniciais só vem com o sistema rodando.
15. EVITAR repetir aqui o conteúdo técnico: quando a dúvida for "como", o dono é o tópico apontado na tabela "Onde está o conhecimento" da fase.

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Entender o problema e o domínio](01-entender-o-problema-e-o-dominio.md) | Problema declarado, quem o sente, glossário, subdomínios, contextos candidatos; nada de código de produto | Ao receber a ideia ou o pedido, antes de listar funcionalidades ou escolher tecnologia |
| 02 | [Requisitos e atributos de qualidade](02-requisitos-e-atributos-de-qualidade.md) | Fluxo central, conta de carga, cenários de qualidade com medida, restrições | Com o problema entendido, antes de qualquer decisão de estrutura |
| 03 | [Riscos e escopo mínimo](03-riscos-e-escopo-minimo.md) | Riscos como cenários de falha, experimentos curtos, hipótese com critério numérico, escopo mínimo, adiados com gatilho | Com cenários escritos, antes de arquitetura e de prometer prazo |
| 04 | [Arquitetura e registro de decisões](04-arquitetura-e-registro-de-decisoes.md) | Decisões estruturais de mão única, módulos e donos de dados, comprar ou construir, registros de decisão | Com escopo e riscos definidos, antes de dados, contratos e repositório |
| 05 | [Decisões de dados](05-decisoes-de-dados.md) | Entidades centrais e invariantes, isolamento entre clientes, identificadores, dinheiro, tempo, dados sensíveis | Com módulos definidos, antes de contratos e da primeira migração |
| 06 | [Contratos](06-contratos.md) | Convenções de fronteira, descrição formal, erro único, repetição segura, política de evolução, terceiros | Com dados decididos, antes do esqueleto |
| 07 | [Esqueleto ambulante com pipeline](07-esqueleto-ambulante-com-pipeline.md) | Primeira operação de ponta a ponta em produção, pipeline, autenticação real, telemetria mínima | Primeiro código do produto, antes de qualquer funcionalidade |
| 08 | [Linha de base de segurança e identidade](08-linha-de-base-de-seguranca-e-identidade.md) | Modelo de ameaças, autorização, prova de isolamento, segredos, verificações no pipeline, auditoria | Com o esqueleto no ar, antes de fatias que gravam dado de cliente |
| 09 | [Primeira fatia vertical com testes](09-primeira-fatia-vertical-com-testes.md) | Primeira fatia do fluxo central, exemplos de aceite, níveis de teste, definição de pronto | Ao começar a primeira funcionalidade real e a cada fatia seguinte |
| 10 | [Prontidão para operar](10-prontidao-para-operar.md) | Objetivo de nível de serviço, alertas, runbooks, restauração e reversão ensaiadas, plantão, custo | Com a primeira fatia em produção, antes de marcar o lançamento |
| 11 | [Lançamento](11-lancamento.md) | Ondas, critérios de avançar e recuar, dados iniciais, suporte, medição da hipótese | Com o escopo mínimo completo e a prontidão revisada |
| 12 | [Evolução](12-evolucao.md) | Decisão sobre a hipótese, gatilhos, dívida, substituição incremental, retorno às fases | Do primeiro dia com usuários em diante |

## Ordem de leitura por cenário

**Sistema novo (caso padrão).** As doze fases em ordem. Leia este índice inteiro, depois só a fase corrente; a fase seguinte quando o critério de avanço estiver cumprido.

**Protótipo descartável.** O objetivo é responder a uma pergunta, não construir um sistema.

- Ler: 01 (curta) e 03 (a pergunta, o prazo, o critério). Parar aí.
- Pular: 04 a 11. Sem pipeline, sem registros de decisão, sem testes automatizados.
- Inegociável mesmo assim: nenhum dado real, nenhum segredo real, rótulo de descartável visível, data de descarte.
- Se a resposta for "sim, vale construir": recomeçar pela fase 01 como sistema novo. Protótipo não é promovido a produto; o que se aproveita é o aprendizado.

**Produto pequeno, de 1 a 3 pessoas.** Todas as fases, na forma mínima de cada uma (a linha "produto pequeno" da tabela de rigor). É o porte do exemplo: 30 dias úteis.

- Não cortar: critério de avanço de cada fase, os registros das decisões de mão única, pipeline desde a fase 07, restauração ensaiada na fase 10.
- Comprimir: 01 a 03 em uma semana; 04 a 06 em menos de uma semana; uma unidade implantável; plataforma gerenciada; comprar todo subdomínio genérico.
- Armadilha do porte: pular 08 e 10 "porque somos poucos". Time pequeno é quem menos tem margem para incidente.

**Sistema crítico ou regulado.** A mesma ordem, com mais profundidade e evidência (a linha "sistema crítico ou regulado" da tabela de rigor).

- Reforçar: 02 (requisitos legais como restrições rastreáveis), 05 (classificação, retenção com base legal, auditoria desde o primeiro esquema), 08 (revisão por especialista, teste de intrusão antes do lançamento), 10 (ensaio de recuperação com evidência, plano de continuidade), 11 (operação em paralelo e conciliação).
- Acrescentar em toda fase: aprovação registrada e rastreabilidade de requisito a decisão a teste.
- O que não muda: esqueleto cedo e fatias verticais. Rigor maior não é argumento para cascata; a evidência exigida se produz melhor em incrementos.

**Assumir um projeto já começado.** Usar os critérios de avanço como auditoria, não como roteiro.

1. Percorrer o checklist "Ao revisar" das fases 01 a 10, na ordem, marcando o que tem evidência.
2. Parar na primeira fase com lacuna que afeta dado, dinheiro ou segurança e fechá-la antes de qualquer funcionalidade nova. Ordem de prioridade das lacunas: 08 (isolamento e autorização), 10 (restauração e reversão), 07 (pipeline), 05 (invariantes no banco).
3. Reconstruir o que não foi escrito: registros de decisão retroativos para as decisões de mão única já tomadas (fase 04), marcados como reconstruídos; glossário (fase 01); cenários de qualidade a partir do comportamento medido (fase 02).
4. Seguir pela fase 12: as lacunas restantes viram dívida registrada com condição de pagamento.
5. Tópicos de apoio fora deste assunto: [código legado e costuras](../design-de-codigo/24-codigo-legado-e-costuras.md), [strangler fig](../integracao-e-legado/15-strangler-fig.md), [onboarding de desenvolvedores](../sociotecnico/16-onboarding-de-desenvolvedores.md).

## Exemplo que atravessa as fases

Todos os arquivos de fase continuam o mesmo exemplo: um sistema de locação de equipamentos para obras, vendido a locadoras pequenas. Cada locadora é um cliente isolado dos demais.

**Ficha.**

| Item | Valor |
|---|---|
| Time | 3 pessoas, sem experiência de operação em produção |
| Prazo | Piloto em 6 semanas (30 dias úteis) |
| Carga | Piloto: 5 locadoras x 40 = 200 contratos por dia. Meta de 12 meses: 50 x 40 = 2.000 por dia, 20.000 requisições por dia, pico de cerca de 1,7 por segundo |
| Cenários de qualidade | Q1 zero reserva dupla sob concorrência; Q2 zero acesso entre locadoras; Q3 criar reserva em até 800 ms no p95; Q4 99,5% de sucesso em 30 dias |
| Restrições | Infraestrutura até R$ 1.500 por mês; documento e telefone do cliente são dados pessoais |
| Hipótese | Locadoras trocam a planilha se o fechamento do contrato cair de 15 para até 5 minutos e a reserva dupla for a zero |
| Critério do piloto | 4 semanas, 5 locadoras: sucesso com 3 ou mais registrando 80% dos contratos no sistema na semana 4; fracasso com 1 ou nenhuma |
| Escopo mínimo | 6 operações: consultar disponibilidade, criar reserva, cancelar reserva, abrir contrato, registrar devolução, consultar contrato |
| Riscos | R1 concorrência, R2 integração de pagamento, R3 valor, R4 vazamento entre locadoras, R5 operação |

**Calendário.**

| Fase | Dias úteis | Duração | Operações em produção ao fim | Registros de decisão acumulados |
|---|---|---|---|---|
| 01 | 1 e 2 | 2 | 0 | 0 |
| 02 | 3 | 1 | 0 | 0 |
| 03 | 4 e 5 | 2 | 0 | 0 |
| 04 | 6 e 7 | 2 | 0 | 3 (ADR-001 a 003) |
| 05 | 8 | 1 | 0 | 6 (ADR-004 a 006) |
| 06 | 9 | 1 | 0 | 7 (ADR-007) |
| 07 | 10 a 14 | 5 | 1 de 6 | 7 |
| 08 | 15 a 17 | 3 | 1 de 6 | 8 (ADR-008) |
| 09 | 18 a 22 | 5 | 4 de 6 | 8 |
| 10 | 23 a 25 | 3 | 6 de 6 | 9 (ADR-009) |
| 11 | 26 a 30 | 5 | 6 de 6, com usuários | 9 |
| 12 | 31 em diante | contínua | | |

Soma das durações: 2 + 1 + 2 + 2 + 1 + 1 + 5 + 3 + 5 + 3 + 5 = 30 dias úteis. As seis primeiras fases ocupam 9 dias; no dia 14 já existe código em produção.

**Registros de decisão do exemplo.** ADR-001 unidade implantável única e modular; ADR-002 banco relacional único gerenciado; ADR-003 identidade e pagamento por provedores adotados; ADR-004 isolamento por coluna de locadora com política por linha; ADR-005 identificadores opacos ordenáveis por tempo; ADR-006 dinheiro em centavos inteiros e tempo em duas formas; ADR-007 convenções de contrato; ADR-008 autorização por papéis; ADR-009 política de orçamento de erro.

## Bibliografia essencial

Livros:

- Evans, Domain-Driven Design Reference (versão de referência do autor). https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf (01)
- Singer, Shape Up, cap. 3. https://basecamp.com/shapeup/1.2-chapter-03 (01, 03)
- Cervantes e Kazman, Designing Software Architectures (trecho). https://www.informit.com/articles/article.aspx?p=2738304&seqNum=4 (02)
- Ford, Parsons e Kua, Building Evolutionary Architectures (só o site do livro). https://evolutionaryarchitecture.com/ (04, 12)
- Kleppmann, Designing Data-Intensive Applications (só a página do livro). https://dataintensive.net/ (05)
- Fowler, Patterns of Enterprise Application Architecture, padrão Money (resumo do catálogo). https://martinfowler.com/eaaCatalog/money.html (05)
- Lauret, The Design of Web APIs (só a página da editora). https://www.manning.com/books/the-design-of-web-apis-second-edition (06)
- Freeman e Pryce, Growing Object-Oriented Software, Guided by Tests (só o sumário). https://growing-object-oriented-software.com/toc.html (07, 09)
- Humble e Farley, Continuous Delivery (site do livro). https://continuousdelivery.com/foundations/ (07)
- Adkins e outros, Building Secure and Reliable Systems (só o sumário). https://google.github.io/building-secure-and-reliable-systems/raw/toc.html (08)
- Google, Site Reliability Engineering, cap. 6, 27, 32 e apêndice E. https://sre.google/sre-book/reliable-product-launches/ (10, 11)
- Google, The Site Reliability Workbook, cap. 2. https://sre.google/workbook/implementing-slos/ (02, 10)

Artigos e papers:

- Fairbanks, A Risk-Driven Model for Agile Software Architecture. https://www.methodsandtools.com/archive/agilearchi.html (03, 04)
- Fowler, Is Design Dead? https://martinfowler.com/articles/designDead.html (04, 12)
- Sadalage e Fowler, Evolutionary Database Design. https://martinfowler.com/articles/evodb.html (05)
- Fowler, Continuous Integration. https://martinfowler.com/articles/continuousIntegration.html (07)
- Mohan e Gumbley, Threat Modeling Guide for Software Teams. https://martinfowler.com/articles/agile-threat-modelling.html (08)
- Vocke, The Practical Test Pyramid. https://martinfowler.com/articles/practical-test-pyramid.html (09)
- Hodgson, Feature Toggles. https://martinfowler.com/articles/feature-toggles.html (11)
- SEI, Quality Attribute Workshops (página do relatório). https://www.sei.cmu.edu/library/quality-attribute-workshops-qaws-third-edition/ (02)

Sites e documentação:

- GOV.UK Service Manual, fases de entrega (descoberta, beta, ao vivo). https://www.gov.uk/service-manual/agile-delivery (01, 11, 12)
- ADR GitHub Organization. https://adr.github.io/ (04)
- The Twelve-Factor App. https://12factor.net/ (07)
- DORA, Capabilities. https://dora.dev/capabilities/ (07, 09)
- Threat Modeling Manifesto. https://www.threatmodelingmanifesto.org/ (08)
- OWASP ASVS. https://asvs.owasp.org/ (08)
- NIST SP 800-218 (SSDF). https://csrc.nist.gov/pubs/sp/800/218/final (08)
- IETF, RFC 9457 e RFC 9562. https://www.rfc-editor.org/rfc/rfc9457 (05, 06)

Fontes completas por tópico: `_pesquisa/fontes/construcao-do-zero.md`.
