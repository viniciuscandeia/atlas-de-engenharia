---
assunto: "construcao-do-zero"
topico: "evolucao"
resumo: "Fase 12 da construção do zero: o foco é decidir com dados de uso (perseverar, pivotar ou parar), reabrir decisões adiadas só quando o gatilho medido dispara, pagar dívida de forma deliberada e manter o sistema mutável, voltando às fases anteriores sempre que a mudança pedir."
quando_ler: "a partir do primeiro dia com usuários reais, ao avaliar o resultado do piloto, ao priorizar o que vem depois do escopo mínimo e sempre que alguém propuser cache, fila, novo serviço ou reescrita"
relacionados: [construcao-do-zero/03-riscos-e-escopo-minimo, construcao-do-zero/04-arquitetura-e-registro-de-decisoes, construcao-do-zero/11-lancamento, planejamento-e-requisitos/15-mvp-produto-minimo-viavel, planejamento-e-requisitos/19-roadmap-incremental, decisoes-e-documentacao/08-arquitetura-evolutiva, decisoes-e-documentacao/09-fitness-functions, decisoes-e-documentacao/12-gestao-de-debito-tecnico, arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos, integracao-e-legado/15-strangler-fig, observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes, escalabilidade-e-performance/24-capacity-planning]
---
# Fase 12: evolução

## Conceitos

**Foco desta fase.** Depois do lançamento a pergunta deixa de ser "o que construir primeiro" e passa a ser "o que os dados mandam mudar". A fase tem três trabalhos: fechar o experimento do lançamento com uma decisão explícita, manter um ciclo regular que confere gatilhos e dívidas, e executar cada mudança relevante voltando à fase dona dela.

**Não é uma fase que termina.** É o regime permanente do produto. As onze fases anteriores não desaparecem: toda mudança grande as percorre de novo, em miniatura. Novo tipo de usuário volta à fase 01; novo atributo de qualidade, à 02; nova decisão estrutural, à 04; novo componente, ao esqueleto da 07; nova superfície exposta, à 08.

**Três fontes de mudança, três respostas.**

| Fonte | Sinal | Resposta |
|---|---|---|
| Resultado da hipótese | Critério de sucesso do piloto cumprido, ambíguo ou não cumprido | Perseverar, estender com investigação, pivotar ou parar |
| Gatilho de decisão adiada | O número registrado nas fases 03 a 10 foi atingido em produção | Reabrir a decisão com registro novo e implementar a peça adiada |
| Atrito acumulado | Mudança que ficou difícil duas vezes, incidente repetido, dívida registrada vencendo | Refatorar ou pagar a dívida, junto com o trabalho que a toca |

**O que sai pronto (a cada ciclo).**

| Artefato | Forma mínima |
|---|---|
| Decisão sobre a hipótese | Perseverar, pivotar ou parar, com os números e a régua original |
| Conferência de gatilhos | Cada adiado com seu valor atual medido; os disparados viram trabalho |
| Registro de dívida | Cada atalho consciente com custo, risco e condição de pagamento |
| Próximas fatias | Ordenadas por resultado esperado, não por lista de pedidos |
| Registros de decisão atualizados | Decisão que mudou ganha registro novo que substitui o anterior |
| Aprendizado de incidentes | Ações de cada análise pós-incidente com dono e prazo |
| Verificações automáticas | As restrições arquiteturais que importam, rodando no pipeline |

**Fios que continuam aqui.** Segurança: modelo de ameaças revisto a cada mudança de exposição; dependências atualizadas em ritmo regular. Testes: a suíte é o que torna a mudança barata; fatia nova cumpre a mesma definição de pronto da fase 09. Operação: objetivos de nível de serviço recalibrados com dados reais; orçamento de erro decide entre fatia nova e estabilização.

**Onde está o conhecimento.**

| Tema | Tópico dono |
|---|---|
| Hipótese, critério de sucesso e decisão de perseverar ou pivotar | [MVP: produto mínimo viável](../planejamento-e-requisitos/15-mvp-produto-minimo-viavel.md) |
| Planejar por resultados e horizontes, não por datas de funcionalidade | [roadmap incremental](../planejamento-e-requisitos/19-roadmap-incremental.md) |
| Ordenar o que vem depois do escopo mínimo | [priorização de escopo](../planejamento-e-requisitos/18-priorizacao-de-escopo.md) |
| Métricas que dizem se o produto entrega valor | [métricas de produto e árvore de métricas](../produto-ux-e-processo/10-metricas-de-produto-e-arvore-de-metricas.md) |
| Mudança guiada e incremental como princípio de arquitetura | [arquitetura evolutiva](../decisoes-e-documentacao/08-arquitetura-evolutiva.md) |
| Verificar restrições arquiteturais de forma automática | [fitness functions](../decisoes-e-documentacao/09-fitness-functions.md) |
| Detectar a distância entre a arquitetura decidida e a real | [conformidade e erosão arquitetural](../decisoes-e-documentacao/10-conformidade-e-erosao-arquitetural.md) |
| Tipos de dívida e o que conta como dívida | [débito técnico: conceito e taxonomia](../decisoes-e-documentacao/11-debito-tecnico-conceito-e-taxonomia.md) |
| Registrar, priorizar e pagar dívida | [gestão de débito técnico](../decisoes-e-documentacao/12-gestao-de-debito-tecnico.md) |
| Manter dependências atualizadas | [ciclo de vida e atualização de dependências](../decisoes-e-documentacao/15-ciclo-de-vida-e-atualizacao-de-dependencias.md) |
| Quando e como mudar de estilo arquitetural | [seleção, combinação e evolução de estilos](../arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos.md) |
| Quando extrair um serviço e de que tamanho | [granularidade de serviços e monolito distribuído](../arquitetura-e-estilos/10-granularidade-de-servicos-e-monolito-distribuido.md) |
| Substituir por partes em vez de reescrever | [strangler fig](../integracao-e-legado/15-strangler-fig.md) |
| Prever capacidade a partir de carga medida | [capacity planning](../escalabilidade-e-performance/24-capacity-planning.md) |
| O que é cache, quando compensa e o que custa | [fundamentos e camadas de cache](../escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache.md) |
| Aprender com incidentes sem buscar culpado | [postmortem e aprendizado com incidentes](../observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes.md) |
| Medir e melhorar o fluxo de entrega | [métricas e melhoria do fluxo de entrega](../entrega-continua/15-metricas-e-melhoria-do-fluxo-de-entrega.md) |
| Custo por unidade de negócio | [economia unitária](../custo-e-eficiencia/04-economia-unitaria.md) |
| Melhorar o processo do time em ciclos | [retrospectivas e melhoria contínua](../produto-ux-e-processo/26-retrospectivas-e-melhoria-continua.md) |

## Regras

1. **DEVE** fechar o experimento do lançamento na data marcada, com a régua escrita na fase 03, e registrar a decisão: perseverar, pivotar ou parar. Porque: experimento sem decisão vira manutenção de algo que ninguém sabe se funciona. Ver [MVP](../planejamento-e-requisitos/15-mvp-produto-minimo-viavel.md).
2. **DEVE** conferir em cadência fixa o valor medido de cada gatilho de decisão adiada. Porque: gatilho que ninguém olha equivale a adiar para sempre ou a reagir só no incidente.
3. **DEVE** introduzir cache, fila, réplica, serviço novo ou outra peça estrutural somente quando o gatilho medido disparar, com registro de decisão novo. Porque: a peça tem custo permanente e a medição é a única prova de que o custo se paga.
4. **DEVE** medir antes de otimizar e confirmar depois que o número melhorou. Porque: otimização sem medição costuma atacar o lugar errado e sempre acrescenta complexidade.
5. **DEVE** registrar cada atalho consciente como dívida, com custo, risco e condição de pagamento, e revisar o registro em cadência fixa. Porque: dívida invisível só aparece como lentidão inexplicada. Ver [gestão de débito técnico](../decisoes-e-documentacao/12-gestao-de-debito-tecnico.md).
6. **DEVE** mudar o sistema por substituição incremental, em passos implantáveis, mantendo-o em produção o tempo todo. Porque: reescrita total para a entrega de valor por meses e descarta correções já aprendidas. Ver [strangler fig](../integracao-e-legado/15-strangler-fig.md).
7. **DEVE** voltar à fase dona quando a mudança introduz novo ator, novo dado sensível, novo atributo de qualidade, nova decisão de mão única ou novo componente. Porque: o custo de pular o foco daquela fase é o mesmo que seria no início.
8. **DEVE** substituir, nunca editar, o registro de uma decisão que mudou, apontando o gatilho que a reabriu. Porque: o histórico explica por que o sistema tem a forma que tem.
9. **DEVE** analisar todo incidente com impacto em usuário sem buscar culpado e dar dono e prazo a cada ação. Porque: incidente não analisado se repete. Ver [postmortem](../observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes.md).
10. **DEVE** usar o orçamento de erro para decidir entre fatia nova e estabilização, conforme a política da fase 10. Porque: é o acordo que tira a decisão da opinião.
11. **DEVERIA** automatizar no pipeline as restrições arquiteturais que mais importam (dependências entre módulos, limites de latência, isolamento). Porque: arquitetura não verificada se desfaz uma exceção por vez. Ver [fitness functions](../decisoes-e-documentacao/09-fitness-functions.md).
12. **DEVERIA** refatorar junto com o trabalho que toca o código, em passos pequenos cobertos por teste. Porque: refatoração em projeto separado compete com entrega e perde.
13. **DEVERIA** priorizar o que vem depois do escopo mínimo por resultado esperado e pelos gatilhos da lista de adiados da fase 03. Porque: lista de pedidos não é estratégia. Ver [roadmap incremental](../planejamento-e-requisitos/19-roadmap-incremental.md).
14. **DEVERIA** refazer a conta de capacidade quando a carga real se aproximar da premissa da fase 02. Porque: as decisões estruturais foram dimensionadas para aquela premissa. Ver [capacity planning](../escalabilidade-e-performance/24-capacity-planning.md).
15. **EVITAR** reescrever do zero como resposta a código difícil. Porque: o código antigo carrega correções de casos reais que a reescrita terá de redescobrir.
16. **EVITAR** dividir em serviços para resolver problema de organização do código. Porque: fronteira mal definida dentro de uma unidade fica pior com rede no meio.
17. **EVITAR** tratar todo pedido de cliente como requisito. Porque: pedido é sintoma; o problema precisa passar pelo foco da fase 01.

## Decisões

**O que fazer agora e o que adiar**

| Se | Faça | Senão |
|---|---|---|
| o critério de sucesso foi cumprido | Perseverar: liberar os adiados de produto conforme seus gatilhos | Ver as duas linhas seguintes |
| o resultado caiu na zona ambígua definida na fase 03 | Estender por prazo fixo e entrevistar quem não adotou | Não estender sem prazo |
| o critério de fracasso foi atingido | Pivotar a hipótese ou parar; voltar à fase 01 | Não seguir construindo sobre hipótese refutada |
| um gatilho técnico disparou | Reabrir a decisão: registro novo, peça atravessa o pipeline como no esqueleto | Manter adiado e registrar o valor medido |
| a mudança ficou difícil pela segunda vez no mesmo lugar | Refatorar antes de fazer a terceira | Fazer a mudança |
| o orçamento de erro acabou | Estabilizar antes de fatia nova | Seguir entregando |
| dois times passaram a se bloquear na mesma unidade | Avaliar extração de módulo com fronteira estável, por substituição incremental | Manter a unidade única |
| a dívida fica no caminho de trabalho planejado | Pagar junto com esse trabalho | Manter registrada com condição de pagamento |

**Adiado nesta fase, com o gatilho que tira do adiamento**

| Adiado | Gatilho |
|---|---|
| Cache | Percentil de latência do cenário violado por dias seguidos, com a consulta já otimizada |
| Mensageria | Chamada síncrona a terceiro acima do orçamento de latência, ou tarefa em segundo plano fora do prazo |
| Réplica de leitura | Utilização sustentada do banco acima do limite registrado |
| Divisão em serviços | Dois times se bloqueando, com fronteira estável e evidência medida |
| Isolamento dedicado para um cliente | Exigência contratual |
| Nova conta de capacidade e teste de carga | Carga real em metade da premissa da fase 02 |
| Reescrita de um módulo | Só por substituição incremental, com custo de mudança medido que a justifique |

**Rigor conforme o porte**

| Contexto | Rigor |
|---|---|
| Protótipo descartável | A única evolução legítima é descartar e recomeçar pela fase 01 com o que se aprendeu |
| Produto pequeno (1 a 3 pessoas) | Revisão quinzenal de uma hora: hipótese, gatilhos, dívidas, incidentes; registros de meia página |
| Sistema crítico ou regulado | Gestão formal de mudanças com análise de impacto, reavaliação periódica de arquitetura e de segurança, evidência de conformidade mantida a cada mudança, descontinuação planejada e comunicada |

## Checklist

**Ao planejar**

- [ ] A data e a régua da avaliação do piloto estão marcadas desde a fase 03?
- [ ] Existe uma cadência fixa para conferir gatilhos, dívidas e incidentes?
- [ ] Os eventos que medem a hipótese estão sendo coletados?

**Ao revisar (a cada ciclo)**

- [ ] A decisão sobre a hipótese foi tomada com a régua original e registrada?
- [ ] Cada gatilho da lista de adiados tem valor medido atual?
- [ ] Toda peça estrutural nova entrou por gatilho disparado e com registro de decisão?
- [ ] Toda otimização tem medida de antes e de depois?
- [ ] O registro de dívida está atualizado e alguma dívida foi paga no ciclo?
- [ ] Os incidentes do ciclo têm análise e ações com dono?
- [ ] O objetivo de nível de serviço foi recalibrado com dados reais e o orçamento consultado?
- [ ] Mudanças que tocaram ator, dado sensível, atributo de qualidade ou componente passaram pela fase dona?
- [ ] A carga real foi comparada com a premissa da fase 02?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Piloto que nunca termina nem é avaliado | Aplicar a régua na data e decidir |
| Régua de sucesso trocada depois do resultado | Manter a original; hipótese nova exige experimento novo |
| "Vamos pôr cache" sem latência medida | Medir; só agir com o gatilho disparado |
| Serviços extraídos porque o código "ficou grande" | Corrigir a modularidade dentro da unidade primeiro |
| "Vamos reescrever tudo do jeito certo" | Substituição incremental, com o sistema em produção |
| Lista de adiados que ninguém abre desde o lançamento | Conferência em cadência fixa, com valor medido |
| Atalhos acumulando sem registro | Registrar como dívida com condição de pagamento |
| Mesmo incidente pela terceira vez | Análise pós-incidente com ação e dono |
| Roteiro de produto igual à lista de pedidos do maior cliente | Priorizar por resultado e pela hipótese |
| Registro de decisão editado para "refletir o atual" | Registro novo que substitui o anterior |
| Funcionalidade nova com dado pessoal sem rever ameaças | Voltar à fase 08 antes de construir |

## Exemplo agnóstico

Continuação do sistema de locação de equipamentos (ficha no [índice](./INDICE.md)).

```
fase: 12 (a partir do dia 31)
ciclo: revisão quinzenal de 1 hora (hipótese, gatilhos, dívidas, incidentes)

avaliacao_do_piloto (dia útil 50, fim das 4 semanas iniciadas no dia 30; régua da fase 03):
  locadoras com 80% ou mais dos contratos no sistema na semana 4: 4 de 5   (sucesso: 3 ou mais; fracasso: 1 ou menos)
  tempo de fechamento do contrato: mediana de 15 min -> 4 min              (meta: 5 min ou menos)
  reservas duplas no período: 0                                            (antes: cerca de 3 por semana por loja)
  -> decisão registrada: perseverar
  a 5ª locadora não adotou: entrevista mostrou que 60% dos contratos dela são fechados no pátio, pelo celular

gatilhos_conferidos (valor medido na semana 4):
  cache de disponibilidade   p95 de consultar disponibilidade: 310 ms    (gatilho: acima de 800 ms por 3 dias)   -> segue adiado
  broker de mensagens        p95 da pré-autorização de caução: 340 ms    (gatilho: acima de 500 ms)             -> segue adiado
  réplica de leitura         utilização do banco: 12%                    (gatilho: acima de 70% por 1 semana)   -> segue adiado
  aplicativo móvel nativo    acessos por celular: 34%                    (gatilho: acima de 30%)                -> DISPAROU
  relatórios gerenciais      2 locadoras pediram o mesmo relatório       (gatilho: 3 locadoras)                 -> segue adiado
  manutenção preventiva      tema não apareceu nas entrevistas           (gatilho: perseverar e aparecer)       -> segue adiado
  cobrança recorrente        nenhum contrato de longa duração            (gatilho: o primeiro)                  -> segue adiado
  conta de capacidade        5 locadoras ativas                          (gatilho: rever com 25)                -> segue adiado
  custo de infraestrutura    R$ 640 por mês                              (alerta em R$ 1.200)                   -> dentro do teto

gatilho_disparado -> volta às fases donas, em miniatura:
  fase 01  observar o fechamento no pátio antes de decidir a solução
  fase 03  hipótese: interface adaptada a telas pequenas resolve sem aplicativo nativo; experimento de 2 semanas com a 5ª locadora
  fase 04  se o experimento falhar: registro de decisão novo para cliente móvel; novo componente passa pelo esqueleto (fase 07)

dividas_registradas (3):
  D1 carga inicial por roteiro manual            pagar quando a carga consumir mais de 1 dia por semana do time
  D2 pré-autorização síncrona dentro da reserva  pagar se o gatilho do broker disparar
  D3 relatório mensal por consulta manual        pagar quando o gatilho de relatórios disparar

operacao: 1 incidente no piloto (provedor de pagamento fora por 25 minutos; degradação funcionou; 38 falhas de 250 do orçamento)
  análise feita; ação: mensagem de erro passa a dizer ao atendente quando tentar de novo
slo: mantido em 99,5%; consumo do orçamento na janela de 30 dias que contém o incidente: 61 de 250 falhas
```

Conta: 38 falhas do incidente + 23 de outras causas = 61 falhas, cerca de 24% do orçamento de 250.

## Referências

**Livros**

- Neal Ford, Rebecca Parsons e Patrick Kua, *Building Evolutionary Architectures* — https://evolutionaryarchitecture.com/ — embasa: mudança incremental guiada, com funções de aptidão verificando de forma automática as características que importam, em várias dimensões (aberto só o site de apresentação do livro; texto do livro não aberto).

**Artigos/papers**

- Martin Fowler, "Is Design Dead?" — https://martinfowler.com/articles/designDead.html — embasa: design evolutivo viável quando sustentado por testes, integração contínua e refatoração; decisões difíceis de reverter merecem mais cuidado; simplicidade primeiro.

**Blogs**

- Joel Spolsky, "Things You Should Never Do, Part I" (2000) — https://www.joelonsoftware.com/2000/04/06/things-you-should-never-do-part-i/ — embasa: reescrever do zero descarta o conhecimento embutido em correções de anos e entrega o mercado ao concorrente enquanto dura.
- Martin Fowler, "StranglerFigApplication" — https://martinfowler.com/bliki/StranglerFigApplication.html — embasa: substituir um sistema aos poucos, em torno do existente, em vez de reescrita com virada única.
- Martin Fowler, "TechnicalDebtQuadrant" — https://martinfowler.com/bliki/TechnicalDebtQuadrant.html — embasa: dívida deliberada ou inadvertida, prudente ou imprudente; a dívida prudente e deliberada é uma decisão consciente com pagamento previsto.
- Martin Fowler, "Yagni" — https://martinfowler.com/bliki/Yagni.html — embasa: custos de construir, de atrasar, de carregar e de reparar uma capacidade presumida; a regra só vale com o código fácil de mudar.

**Sites/guias de referência**

- Wikipedia, "Lehman's laws of software evolution" — https://en.wikipedia.org/wiki/Lehman%27s_laws_of_software_evolution — embasa: sistema em uso precisa ser adaptado continuamente ou perde utilidade; a complexidade cresce com a evolução se não houver trabalho para contê-la (fonte terciária; os artigos originais de Lehman não foram abertos).
- GOV.UK Service Manual, "How the live phase works" — https://www.gov.uk/service-manual/agile-delivery/how-the-live-phase-works — embasa: depois de aberto, o serviço segue sendo melhorado com base em uso, pesquisa e dados, com time mantido para isso.
