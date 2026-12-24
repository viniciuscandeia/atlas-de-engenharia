---
assunto: "construcao-do-zero"
topico: "primeira-fatia-vertical-com-testes"
resumo: "Fase 09 da construção do zero: o foco é entregar sobre o esqueleto a primeira fatia vertical do fluxo central, com critérios de aceite por exemplos, regra de negócio coberta nos níveis baixos de teste e definição de pronto que todas as fatias seguintes repetem."
quando_ler: "com esqueleto, pipeline e linha de base de segurança de pé, ao começar a primeira funcionalidade real e ao fixar o modo de trabalho das fatias seguintes"
relacionados: [construcao-do-zero/07-esqueleto-ambulante-com-pipeline, construcao-do-zero/08-linha-de-base-de-seguranca-e-identidade, construcao-do-zero/10-prontidao-para-operar, planejamento-e-requisitos/13-historias-de-usuario-e-fatiamento, planejamento-e-requisitos/14-criterios-de-aceite-e-bdd, testes-e-qualidade/03-estrategia-de-testes-piramide-e-trofeu, testes-e-qualidade/08-tdd, testes-e-qualidade/09-testes-de-integracao, design-de-codigo/26-calibragem-do-design-ao-contexto, erros-e-validacao/12-fundamentos-de-validacao-e-camadas, concorrencia-e-estado/14-maquinas-de-estado-explicitas, produto-ux-e-processo/25-definicao-de-pronto-e-politicas-explicitas]
---
# Fase 09: primeira fatia vertical com testes

## Conceitos

**Foco desta fase.** Entregar o primeiro pedaço de valor real: um trecho do fluxo central que atravessa interface, regra, dados e integração, utilizável e demonstrável, construído com testes. A fase tem um segundo produto, tão importante quanto o primeiro: o molde. A forma como esta fatia é especificada, testada, revisada e implantada vira o padrão de todas as seguintes.

**Por que vem aqui.** Antes do esqueleto, uma fatia não teria onde rodar nem como ser implantada. Antes da linha de base de segurança, a regra de negócio seria escrita sobre autorização improvisada. Depois desta fase, a fase 10 tem comportamento real para instrumentar e operar.

**Fatia vertical, não camada.** Cada fatia entrega um cenário estreito de ponta a ponta. "Todo o banco, depois toda a regra, depois toda a interface" adia a integração e o aprendizado para o fim. A primeira fatia é escolhida por três critérios, nesta ordem: está no fluxo central, exercita o subdomínio núcleo ou a regra mais arriscada, e é a menor que ainda se demonstra a um usuário.

**Testes começaram na fase 07; aqui ganham forma.** O esqueleto deixou um teste de ponta a ponta e verificações de qualidade. Esta fase define a distribuição: muita regra de negócio em teste de unidade rápido, fronteiras com banco e terceiros em teste de integração com dependência real, e poucos testes de ponta a ponta para jornadas críticas. Regra de ouro da distribuição: quando um teste de nível alto falha e nenhum de nível baixo falhou, falta um teste embaixo.

**O que sai pronto.**

| Artefato | Forma mínima |
|---|---|
| Fatia em produção | Operações da fatia implantadas pelo pipeline, atrás de chave de funcionalidade se ainda não liberadas |
| Critérios de aceite | Exemplos concretos, descobertos em conversa com quem conhece o domínio, antes de implementar |
| Testes por nível | Regras em unidade; fronteiras em integração; no máximo uma jornada nova de ponta a ponta |
| Tratamento de erro e validação | Entrada validada na fronteira; erros do contrato da fase 06 de fato emitidos |
| Estados explícitos | Ciclo de vida das entidades do fluxo com transições permitidas declaradas |
| Definição de pronto | Lista curta e verificável que toda fatia cumpre |
| Fila de fatias | As próximas fatias do escopo mínimo, ordenadas |

**Fios que continuam aqui.** Segurança: a fatia herda os critérios de aceite da fase 08 (nega por padrão, teste de acesso cruzado, sem dado pessoal em log, evento de auditoria). Operação: cada fatia acrescenta a instrumentação do que faz de relevante para o negócio; a fase 10 não instrumenta retroativamente.

**Iteração.** Esta fase é a que mais se repete: depois da primeira fatia, o ciclo é o mesmo para cada uma das seguintes, antes e depois do lançamento. A cada fatia, revisar o registro de riscos e a lista de adiados: algum gatilho disparou?

**Onde está o conhecimento.**

| Tema | Tópico dono |
|---|---|
| Fatiamento vertical e padrões de divisão | [histórias de usuário e fatiamento](../planejamento-e-requisitos/13-historias-de-usuario-e-fatiamento.md) |
| Critérios de aceite como exemplos concretos | [critérios de aceite e BDD](../planejamento-e-requisitos/14-criterios-de-aceite-e-bdd.md) |
| Definição de pronto e políticas explícitas | [definição de pronto e políticas explícitas](../produto-ux-e-processo/25-definicao-de-pronto-e-politicas-explicitas.md) |
| Escopo e tamanho de teste | [níveis e escopos de teste](../testes-e-qualidade/02-niveis-e-escopos-de-teste.md) |
| Distribuir o esforço de teste por risco e arquitetura | [estratégia de testes: pirâmide e troféu](../testes-e-qualidade/03-estrategia-de-testes-piramide-e-trofeu.md) |
| Ciclo vermelho, verde, refatorar | [TDD](../testes-e-qualidade/08-tdd.md) |
| Testar com banco, fila e serviços vizinhos reais | [testes de integração](../testes-e-qualidade/09-testes-de-integracao.md) |
| Criar e isolar os dados que os testes usam | [dados de teste](../testes-e-qualidade/13-dados-de-teste.md) |
| Revisão por pares como prática de saúde do código | [code review](../testes-e-qualidade/24-code-review.md) |
| Roteiro de transação, modelo de domínio, camada de serviço | [organização da lógica de negócio](../design-de-codigo/11-organizacao-da-logica-de-negocio.md) |
| Dosar técnicas de design conforme o problema | [calibragem do design ao contexto](../design-de-codigo/26-calibragem-do-design-ao-contexto.md) |
| Código organizado por funcionalidade | [fatias verticais](../arquitetura-e-estilos/05-fatias-verticais.md) |
| Níveis de validação e responsabilidade de cada camada | [fundamentos de validação e camadas](../erros-e-validacao/12-fundamentos-de-validacao-e-camadas.md) |
| Verificar a entrada uma vez na fronteira | [validação de forma e parsing na fronteira](../erros-e-validacao/13-validacao-de-forma-e-parsing-na-fronteira.md) |
| Ciclo de vida de entidades com transições explícitas | [máquinas de estado explícitas](../concorrencia-e-estado/14-maquinas-de-estado-explicitas.md) |
| Chaves de funcionalidade e seu ciclo de vida | [feature flags](../entrega-continua/07-feature-flags.md) |

## Regras

1. **DEVE** escolher como primeira fatia a menor travessia do fluxo central que exercita o núcleo ou a regra mais arriscada e que se demonstra a um usuário. Porque: valida cedo o que mais importa e o que mais pode estar errado. Ver [histórias de usuário e fatiamento](../planejamento-e-requisitos/13-historias-de-usuario-e-fatiamento.md).
2. **DEVE** fatiar na vertical; nunca por camada técnica nem por papel profissional. Porque: fatia horizontal não entrega valor nem aprendizado.
3. **DEVE** escrever os critérios de aceite como exemplos concretos e binários, em conversa entre negócio, desenvolvimento e teste, antes de implementar. Porque: exemplo descoberto depois da implementação só confirma o que foi feito. Ver [critérios de aceite e BDD](../planejamento-e-requisitos/14-criterios-de-aceite-e-bdd.md).
4. **DEVE** cobrir a regra de negócio no menor nível de teste que detecta o defeito e reservar o teste de ponta a ponta para jornadas críticas. Porque: custo, lentidão e fragilidade crescem com o escopo do teste. Ver [estratégia de testes](../testes-e-qualidade/03-estrategia-de-testes-piramide-e-trofeu.md).
5. **DEVE** testar fronteiras com dependência real efêmera (banco do mesmo motor, contrato real do terceiro em ambiente de teste). Porque: dublê não verificado envelhece em silêncio. Ver [testes de integração](../testes-e-qualidade/09-testes-de-integracao.md).
6. **DEVE** ver cada teste falhar pelo motivo esperado antes de fazê-lo passar. Porque: teste que nunca falhou não prova nada. Ver [TDD](../testes-e-qualidade/08-tdd.md).
7. **DEVE** validar toda entrada na fronteira e emitir os erros no formato e com os códigos do contrato da fase 06. Porque: o contrato de erro só existe de verdade quando uma fatia o emite. Ver [fundamentos de validação e camadas](../erros-e-validacao/12-fundamentos-de-validacao-e-camadas.md).
8. **DEVE** modelar o ciclo de vida das entidades do fluxo com estados e transições explícitos, com transição atômica condicionada ao estado atual. Porque: estado implícito em combinações de campos gera transição inválida sob concorrência. Ver [máquinas de estado explícitas](../concorrencia-e-estado/14-maquinas-de-estado-explicitas.md).
9. **DEVE** cumprir os critérios de aceite de segurança herdados da fase 08 em toda operação nova. Porque: a linha de base só vale se cada fatia a mantém.
10. **DEVE** integrar na linha principal ao menos uma vez por dia, com trabalho incompleto oculto por chave de funcionalidade, e implantar a fatia pelo pipeline. Porque: ramo longo adia a dor da integração e a torna maior. Ver [feature flags](../entrega-continua/07-feature-flags.md).
11. **DEVE** escrever a definição de pronto ao fim da primeira fatia e aplicá-la a todas as seguintes. Porque: sem acordo verificável, "pronto" varia por pessoa e por pressão de prazo. Ver [definição de pronto](../produto-ux-e-processo/25-definicao-de-pronto-e-politicas-explicitas.md).
12. **DEVE** demonstrar a fatia a alguém do domínio e registrar o que mudou no entendimento. Porque: a primeira demonstração é o primeiro teste real das fases 01 e 02.
13. **DEVERIA** dosar o design do código pela complexidade da regra: roteiro simples para o trivial, modelo de domínio onde há invariante. Porque: aplicar todo o arsenal a tudo é tão caro quanto não aplicar nada. Ver [calibragem do design ao contexto](../design-de-codigo/26-calibragem-do-design-ao-contexto.md).
14. **DEVERIA** instrumentar na própria fatia os eventos de negócio que ela produz. Porque: instrumentar depois exige reabrir código já entregue.
15. **EVITAR** cobertura como meta e teste que só espelha a implementação. Porque: cobertura mede execução, não verificação.
16. **EVITAR** generalizar a partir de uma única fatia (abstração, configuração, motor genérico). Porque: uma ocorrência não é padrão; esperar a repetição real.
17. **EVITAR** acumular fatias "quase prontas". Porque: trabalho não implantado não gera aprendizado e esconde risco de integração.

## Decisões

**O que fazer agora e o que adiar**

| Se | Faça | Senão |
|---|---|---|
| a regra tem combinações de condições (datas, faixas, estados) | Tabela de casos em teste de unidade, derivada dos exemplos de aceite | Um ou dois testes diretos |
| a regra depende de garantia do banco (unicidade, concorrência) | Teste de integração com banco real | Teste de unidade com a regra isolada |
| a fatia chama terceiro | Teste contra o ambiente de teste do fornecedor ou simulador verificado | Sem teste de integração externo |
| a jornada é crítica e nenhuma existente a cobre | Um teste de ponta a ponta novo | Cobrir nos níveis inferiores |
| a fatia não pode ser mostrada a usuários ainda | Implantar atrás de chave de funcionalidade desligada | Liberar ao implantar |
| o teste de ponta a ponta falhou e nenhum inferior falhou | Escrever o teste inferior que faltava antes de corrigir | Corrigir e seguir |
| a mesma estrutura apareceu pela terceira vez | Extrair a abstração | Manter duplicado |

**Adiado nesta fase, com o gatilho que tira do adiamento**

| Adiado | Gatilho |
|---|---|
| Testes de contrato dirigidos pelo consumidor | Existir consumidor que evolui em repositório ou time separado |
| Teste de carga | Fase 11, se o lançamento não for controlado; ou cenário de desempenho próximo do limite |
| Teste de mutação e de propriedade | Módulo crítico com defeito escapado apesar de cobertura alta |
| Otimização de consultas e índices | Consulta real com plano medido fora do cenário de latência |
| Paralelismo e seleção de testes | Pipeline acima do orçamento de tempo |
| Refatoração estrutural ampla | Terceira ocorrência do mesmo padrão, ou mudança que ficou difícil duas vezes |
| Fatias fora do escopo mínimo | Gatilhos da lista de adiados da fase 03 |

**Rigor conforme o porte**

| Contexto | Rigor |
|---|---|
| Protótipo descartável | Sem testes automatizados; demonstração manual responde à pergunta |
| Produto pequeno (1 a 3 pessoas) | Exemplos de aceite por fatia, regra em unidade, fronteira em integração, uma ou duas jornadas de ponta a ponta, definição de pronto de uma página; cerca de 1 semana para a primeira fatia |
| Sistema crítico ou regulado | Rastreabilidade de requisito a teste, revisão independente, testes de cenários de falha e de segurança por fatia, evidência de teste guardada |

## Checklist

**Ao planejar**

- [ ] A fatia está no fluxo central e é a menor que se demonstra?
- [ ] Os exemplos de aceite foram escritos com alguém do domínio antes de codificar?
- [ ] As operações da fatia já estão na descrição formal do contrato?
- [ ] Os critérios de segurança herdados da fase 08 estão na lista da fatia?

**Ao revisar (critério para avançar)**

- [ ] A fatia está implantada em produção pelo pipeline, liberada ou atrás de chave?
- [ ] Todo exemplo de aceite tem teste automatizado que passa?
- [ ] A regra de negócio está coberta em teste de unidade e as fronteiras em teste de integração com dependência real?
- [ ] Há no máximo uma jornada nova de ponta a ponta e a suíte segue dentro do orçamento de tempo?
- [ ] Erros e validações respondem no formato e com os códigos do contrato?
- [ ] Toda operação nova nega por padrão, tem teste de acesso cruzado e gera auditoria quando altera estado?
- [ ] Os estados e as transições das entidades tocadas estão explícitos e testados?
- [ ] A definição de pronto está escrita e a fatia a cumpre?
- [ ] A fatia foi demonstrada a alguém do domínio?
- [ ] As próximas fatias do escopo mínimo estão ordenadas?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Esta semana fazemos o banco, na próxima a regra, depois a tela" | Refatiar na vertical: um cenário estreito de ponta a ponta |
| Testes escritos depois, "quando sobrar tempo" | Teste junto com o código; faz parte da definição de pronto |
| Quase tudo testado pela interface, de ponta a ponta | Descer os casos para unidade e integração; manter poucas jornadas |
| Banco substituído por dublê em todos os testes | Integração com banco real efêmero para o que depende dele |
| Regra de cálculo testada só com o caso feliz | Tabela de casos com limites e exceções vindos dos exemplos |
| Erros devolvidos como texto livre, fora do contrato | Emitir o envelope e os códigos definidos na fase 06 |
| Entidade com vários campos booleanos em vez de estado | Estado explícito com transições permitidas |
| Fatia pronta há dias em um ramo, sem integrar | Integrar diariamente atrás de chave de funcionalidade |
| "Framework interno" criado na primeira fatia | Remover; esperar a repetição real |
| "Pronto" sem implantação nem demonstração | Aplicar a definição de pronto |

## Exemplo agnóstico

Continuação do sistema de locação de equipamentos (ficha no [índice](./INDICE.md)).

```
fase: 09 (dias 18 a 22 de 30)
primeira_fatia: fechar um contrato -> abrir_contrato, registrar_devolucao, consultar_contrato
  por que esta: está no fluxo central, contém a regra de diárias (dinheiro) e fecha o ciclo da reserva criada no esqueleto
operacoes_implementadas: 1 (esqueleto) + 3 (esta fatia) = 4 de 6

exemplos_de_aceite (escritos com um dono de locadora no dia 18 do projeto); datas de março, diária de 12.000 centavos:
  retirada dia 10, devolução dia 13          -> 3 diárias -> 36.000
  retirada dia 10, devolução dia 14 (atraso) -> 4 diárias -> 48.000
  retirada e devolução no mesmo dia          -> 1 diária mínima -> 12.000
  devolução antes da retirada                -> entrada_invalida
  abrir contrato de reserva cancelada        -> entrada_invalida
  abrir contrato duas vezes da mesma reserva -> o segundo pedido devolve o contrato já aberto; nunca existem dois (I2)

estados:
  reserva:  ativa -> convertida (contrato aberto) | cancelada
  contrato: aberto -> encerrado (devolução registrada)
  transição condicionada ao estado atual, na mesma transação da escrita

testes_acrescentados:
  unidade:     cálculo de diárias em tabela de 8 casos (limites de datas, mínimo, atraso); transições de estado
  integração:  abrir contrato e registrar devolução com banco real; unicidade de contrato por reserva (I2);
               captura da cobrança na PortaDePagamento contra o ambiente de teste do provedor;
               provedor sem resposta -> contrato encerra e a cobrança fica pendente
  ponta a ponta: 1 nova jornada (reservar -> abrir contrato -> devolver -> consultar cobrança); total: 2
  segurança (herdados da fase 08): acesso cruzado nas 3 operações novas; auditoria de contrato aberto e encerrado
pipeline: 8 minutos (orçamento: 10)

definicao_de_pronto (vale para toda fatia):
  exemplos de aceite automatizados e verdes; contrato atualizado só por adição; erros no envelope padrão;
  nega por padrão + teste de acesso cruzado; evento de auditoria e evento de negócio emitidos;
  implantada em produção pelo pipeline; demonstrada a alguém do domínio

demonstracao (dia 22): o dono de locadora pediu que atraso fosse cobrado como diária cheia -> já era o comportamento; registrado no glossário
fila_de_fatias: 2) consultar_disponibilidade  3) cancelar_reserva   (dias 23 a 25, em paralelo à fase 10)
```

## Referências

**Livros**

- Steve Freeman e Nat Pryce, *Growing Object-Oriented Software, Guided by Tests*, parte II ("The Process of Test-Driven Development") — https://growing-object-oriented-software.com/toc.html — embasa: crescer o sistema funcionalidade a funcionalidade a partir do esqueleto, guiado por testes (aberto só o sumário oficial; texto dos capítulos não aberto, citado por conhecimento consolidado).

**Artigos/papers**

- Ham Vocke, "The Practical Test Pyramid" (martinfowler.com, 2018) — https://martinfowler.com/articles/practical-test-pyramid.html — embasa: as duas regras (falha em nível alto sem falha embaixo pede teste embaixo; empurrar os testes para o nível mais baixo possível), papel de unidade, integração, contrato e ponta a ponta, poucas jornadas no topo.

**Blogs**

- Martin Fowler, "SelfTestingCode" — https://martinfowler.com/bliki/SelfTestingCode.html — embasa: testes automatizados junto com o código como detector de defeitos que dá confiança para mudar e refatorar, e como condição da entrega contínua.
- Jeff Patton, página sobre o backlog como mapa de histórias — https://www.jpattonassociates.com/the-new-backlog/ — embasa: fatias de release cortadas na horizontal do mapa, cada uma com funcionalidade de ponta a ponta; o esqueleto é a primeira.

**Sites/guias de referência**

- DORA, "Capabilities" — https://dora.dev/capabilities/ — embasa: automação de testes, trabalho em lotes pequenos e desenvolvimento na linha principal catalogados como capacidades associadas ao desempenho de entrega (aberta a página de catálogo, não os artigos de cada capacidade).
