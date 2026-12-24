---
assunto: "construcao-do-zero"
topico: "riscos-e-escopo-minimo"
resumo: "Fase 03 da construção do zero: o foco é listar o que pode matar o projeto, testar primeiro a incerteza mais barata de testar e cortar o escopo até a menor versão que ainda prova a hipótese, com o que ficou fora registrado e com gatilho."
quando_ler: "com problema e cenários de qualidade escritos, antes de decidir arquitetura, ao receber pedido de primeira versão ou quando o escopo inicial não cabe no prazo"
relacionados: [construcao-do-zero/02-requisitos-e-atributos-de-qualidade, construcao-do-zero/04-arquitetura-e-registro-de-decisoes, construcao-do-zero/12-evolucao, planejamento-e-requisitos/05-riscos-premissas-e-incertezas, planejamento-e-requisitos/15-mvp-produto-minimo-viavel, planejamento-e-requisitos/18-priorizacao-de-escopo, planejamento-e-requisitos/13-historias-de-usuario-e-fatiamento, planejamento-e-requisitos/17-estimativa, decisoes-e-documentacao/17-construir-comprar-ou-adotar, seguranca-por-design/02-modelagem-de-ameacas]
---
# Fase 03: riscos e escopo mínimo

## Conceitos

**Foco desta fase.** Duas listas e um corte. A lista de riscos diz o que pode fazer o projeto falhar, escrito como cenário de falha testável. A lista de premissas diz no que o plano acredita sem ter verificado. O corte define a menor versão que testa a hipótese mais arriscada com usuários reais, e registra tudo o que ficou de fora com o gatilho que traz de volta.

**Por que vem aqui.** Antes desta fase não há contra o que medir risco (faltam os cenários da fase 02). Depois dela, a arquitetura da fase 04 gasta esforço só onde há risco e só para o escopo que sobrou. Inverter a ordem produz arquitetura para funcionalidades que serão cortadas.

**Tipos de risco e onde cada um é tratado.**

| Tipo | Pergunta | Tratamento típico |
|---|---|---|
| De valor ou mercado | Alguém vai usar ou pagar? | É a hipótese do produto mínimo; testada no lançamento (fase 11) |
| Técnico | Conseguimos atender ao cenário de qualidade? | Experimento curto e descartável nesta fase, ou decisão com evidência na fase 04 |
| De integração | O terceiro se comporta como o contrato diz? | Entra no esqueleto da fase 07, com contrato real |
| De segurança | O que um adversário pode fazer? | Primeira passada de ameaças agora; aprofundada na fase 08 |
| De pessoas e prazo | O time sabe e consegue fazer no prazo? | Reduzir escopo, comprar o genérico, escolher o que o time domina |

**O que sai pronto.**

| Artefato | Forma mínima |
|---|---|
| Registro de riscos | Cinco a dez cenários de falha, cada um com dono, indicador, tratamento e a fase em que será tratado |
| Registro de premissas | Premissa, evidência atual, dono e data de validação |
| Resultado dos experimentos | Pergunta, prazo, resposta e o que mudou no plano; o código do experimento é descartado |
| Hipótese do produto mínimo | Forma falseável, com critério numérico de sucesso e de fracasso definido antes de construir |
| Escopo mínimo | Lista fechada de operações do fluxo central |
| Lista de adiados | Cada item com motivo e gatilho |
| Inegociáveis | O que não entra na barganha: segurança, integridade de dados e de dinheiro, conformidade, fluxo central |
| Prazo como faixa | Estimativa com nível de confiança, separada do compromisso |

**Apetite antes de estimativa.** Fixar quanto tempo o problema merece e deixar o escopo variar dentro desse tempo. Estimativa parte de um desenho e termina em um número; apetite parte de um número e termina em um desenho. Com prazo fixo, o que flexiona é o escopo, nunca os inegociáveis.

**Fios que continuam aqui.** Segurança: a primeira passada do modelo de ameaças acontece nesta fase, em uma sessão curta sobre o fluxo central (o que estamos construindo, o que pode dar errado, o que faremos); o resultado entra no registro de riscos. Testes: todo risco escrito como cenário de falha já aponta o teste que prova a mitigação. Operação: falta de experiência de operação do time é risco de primeira classe e pesa na escolha de plataforma da fase 04.

**Iteração.** O registro de riscos é revisto a cada fase encerrada: risco tratado sai, risco novo entra. O corte de escopo é refeito quando um experimento responde "não" ou quando a faixa de prazo estoura o apetite.

**Onde está o conhecimento.**

| Tema | Tópico dono |
|---|---|
| Risco como cenário de falha, premissas, spike, pre-mortem, critério de parada | [riscos, premissas e incertezas](../planejamento-e-requisitos/05-riscos-premissas-e-incertezas.md) |
| MVP como experimento, tipos, qualidade inegociável | [MVP](../planejamento-e-requisitos/15-mvp-produto-minimo-viavel.md) |
| Ordenar e cortar sob capacidade limitada, custo do atraso | [priorização de escopo](../planejamento-e-requisitos/18-priorizacao-de-escopo.md) |
| Fatia vertical e mapa de histórias | [histórias de usuário e fatiamento](../planejamento-e-requisitos/13-historias-de-usuario-e-fatiamento.md) |
| Faixas com confiança; estimativa, meta e compromisso | [estimativa](../planejamento-e-requisitos/17-estimativa.md) |
| Protótipo e simulação barata para testar valor antes de construir | [prototipação e validação de hipóteses](../produto-ux-e-processo/07-prototipacao-e-validacao-de-hipoteses.md) |
| Desenvolver, contratar pronto ou adotar | [construir, comprar ou adotar](../decisoes-e-documentacao/17-construir-comprar-ou-adotar.md) |
| Processo leve de ameaças: quatro perguntas, tratamento e dono | [modelagem de ameaças](../seguranca-por-design/02-modelagem-de-ameacas.md) |

## Regras

1. **DEVE** escrever cada risco como cenário de falha testável, com dono, indicador e tratamento. Porque: "risco de desempenho" não diz quando o risco foi mitigado. Ver [riscos, premissas e incertezas](../planejamento-e-requisitos/05-riscos-premissas-e-incertezas.md).
2. **DEVE** ordenar os riscos por impacto e incerteza e atacar primeiro o de maior produto, pelo meio mais barato que dê resposta: conversa, conta, protótipo descartável ou experimento com prazo. Porque: a hipótese mais arriscada invalida todas as outras se for falsa.
3. **DEVE** dar a todo experimento técnico uma pergunta, um prazo e descarte do código ao final. Porque: experimento sem pergunta vira início acidental do produto.
4. **DEVE** declarar a hipótese do produto mínimo em forma falseável e fixar o critério numérico de sucesso e de fracasso antes de construir. Porque: critério definido depois da medição é racionalização. Ver [MVP](../planejamento-e-requisitos/15-mvp-produto-minimo-viavel.md).
5. **DEVE** cortar o escopo pela pergunta "isto é necessário para testar a hipótese?" e manter a versão cortada utilizável de ponta a ponta. Porque: uma parte bem acabada de um fluxo incompleto não entrega valor nem aprendizado.
6. **DEVE** manter fora da barganha segurança e privacidade, integridade de dados e de dinheiro, conformidade legal e a correção do fluxo central. Porque: defeito nessas áreas contamina a medição e causa dano que o estágio do produto não desfaz.
7. **DEVE** registrar cada item adiado com motivo e gatilho observável. Porque: corte sem registro vira disputa recorrente e dívida invisível.
8. **DEVE** marcar o que é genérico para comprar ou adotar, deixando a decisão formal para a fase 04. Porque: construir o genérico consome o prazo do diferencial. Ver [construir, comprar ou adotar](../decisoes-e-documentacao/17-construir-comprar-ou-adotar.md).
9. **DEVE** fazer a primeira passada do modelo de ameaças sobre o fluxo central e lançar o resultado no registro de riscos. Porque: ameaça descoberta depois da arquitetura custa uma arquitetura. Ver [modelagem de ameaças](../seguranca-por-design/02-modelagem-de-ameacas.md).
10. **DEVE** comunicar o prazo como faixa com confiança e parar o projeto antecipado quando o risco técnico cair abaixo dos riscos não técnicos. Porque: esforço de projeto sem proporção ao risco é desperdício. Ver [estimativa](../planejamento-e-requisitos/17-estimativa.md).
11. **DEVERIA** escolher o tipo de produto mínimo mais barato que ainda mede comportamento real; software só quando página, processo manual ou simulação não respondem. Porque: o objetivo é aprendizado máximo com esforço mínimo.
12. **EVITAR** produto mínimo de muitos meses antes do primeiro contato com usuário. Porque: reproduz a entrega única no final que a técnica existe para eliminar.
13. **EVITAR** promover código de experimento a produto. Porque: experimento não foi escrito para durar; o que permanece nasce na fase 07 como código de produção.

## Decisões

**O que fazer agora e o que adiar**

| Se | Faça | Senão |
|---|---|---|
| o maior risco é de valor (ninguém provou que vão usar) | Testar com o produto mínimo mais barato; adiar otimização técnica | Seguir para o risco técnico |
| um cenário de qualidade depende de técnica que o time nunca usou | Experimento descartável com pergunta e prazo, agora | Decidir na fase 04 com o conhecimento existente |
| o risco é de integração com terceiro | Reservar a integração para o esqueleto da fase 07 | Tratar como risco técnico comum |
| o item é desejável mas não testa a hipótese | Adiar com gatilho | Manter no escopo mínimo |
| o item é inegociável (segurança, dinheiro, lei, fluxo central) | Manter, mesmo que custe prazo; cortar outro item | Avaliar pelo critério da hipótese |
| a faixa de prazo não cabe no apetite | Cortar escopo de novo ou trocar o tipo de produto mínimo | Seguir |
| o problema é conhecido e a solução é clara | Dispensar a hipótese de mercado; manter riscos técnicos e corte de escopo | Fase completa |

**Adiado nesta fase, com o gatilho que tira do adiamento**

| Adiado | Gatilho |
|---|---|
| Funcionalidades fora do fluxo central | Pedido repetido por usuários reais depois do lançamento, no número registrado |
| Riscos de escala acima da meta | Carga medida passar de metade do teto do cenário de desempenho |
| Modelo de ameaças completo | Fase 08, antes de dado real entrar no sistema |
| Estimativa detalhada de fatias posteriores | A fatia entrar no horizonte próximo do plano |
| Plano de capacidade e teste de carga | Fase 11, se o tráfego de lançamento não for controlado por convite |

**Rigor conforme o porte**

| Contexto | Rigor |
|---|---|
| Protótipo descartável | Uma pergunta, um prazo, um critério de resposta; sem registro de riscos |
| Produto pequeno (1 a 3 pessoas) | Cinco riscos, hipótese com números, lista de adiados; cerca de 2 dias incluindo um experimento |
| Sistema crítico ou regulado | Análise de modos de falha, pre-mortem com partes interessadas, riscos regulatórios com parecer, prova de conceito para cada risco alto |

## Checklist

**Ao planejar**

- [ ] Os cenários de qualidade da fase 02 estão disponíveis para servir de régua?
- [ ] As perguntas abertas da fase 01 foram trazidas como premissas?
- [ ] O apetite (tempo que o problema merece) foi declarado?

**Ao revisar (critério para avançar)**

- [ ] Cada risco está escrito como cenário de falha, com dono, tratamento e fase em que será tratado?
- [ ] O risco de maior impacto e incerteza tem ação definida e, se técnico, experimento concluído?
- [ ] A hipótese do produto mínimo tem critério numérico de sucesso e de fracasso?
- [ ] O escopo mínimo é uma lista fechada de operações e forma um fluxo utilizável de ponta a ponta?
- [ ] Todo item adiado tem motivo e gatilho?
- [ ] Os inegociáveis estão listados e dentro do escopo?
- [ ] A primeira passada de ameaças foi feita e lançada nos riscos?
- [ ] O prazo está expresso como faixa e cabe no apetite?
- [ ] O código dos experimentos foi descartado e o aprendizado registrado?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Lista de riscos com "desempenho", "segurança", "prazo" | Reescrever cada um como cenário de falha com indicador |
| O risco mais fácil foi testado primeiro | Reordenar por impacto e incerteza |
| "Primeira versão" com todas as funcionalidades pedidas | Aplicar o critério da hipótese; o resto vira adiado com gatilho |
| Escopo cortado removendo autenticação, isolamento ou validação de dinheiro | Restaurar; cortar funcionalidade, não inegociável |
| Critério de sucesso decidido depois de ver os números | Fixar antes; registrar o que será feito em cada resultado |
| Experimento "que ficou bom" virou base do sistema | Descartar; reescrever na fase 07 com teste e pipeline |
| Prazo comunicado como data única | Trocar por faixa com confiança e apetite |
| Nenhuma lista do que ficou fora | Escrever os adiados com gatilho antes de avançar |
| Meses de análise de risco sem código | Aplicar o critério de parada: risco técnico abaixo do não técnico |

## Exemplo agnóstico

Continuação do sistema de locação de equipamentos (ficha no [índice](./INDICE.md)).

```
fase: 03 (dias 4 e 5 de 30)
apetite: piloto em 6 semanas com 3 pessoas
riscos (5):
  R1 técnico, alto:     duas reservas sobrepostas são aceitas sob concorrência (viola Q1)
                        -> experimento de 1 dia; mitigação provada por teste de concorrência na fase 07
  R2 integração, alto:  pré-autorização de caução no provedor de pagamento falha ou demora
                        -> entra no esqueleto da fase 07, com contrato real em ambiente de teste
  R3 valor, alto:       locadoras não abandonam a planilha
                        -> é a hipótese do produto mínimo; medida no piloto (fases 11 e 12)
  R4 segurança, alto:   atendente de uma locadora vê dados de outra (viola Q2)
                        -> decisão de isolamento na fase 05, teste automatizado nas fases 07 e 08
  R5 pessoas, médio:    time sem experiência de operação
                        -> plataforma gerenciada na fase 04; prontidão na fase 10
experimento_R1 (dia 4):
  pergunta: o banco relacional impede sobreposição de períodos por restrição declarativa, sem lock na aplicação?
  resposta: sim; 100 tentativas paralelas -> 1 sucesso, 99 conflitos; código descartado, resultado registrado
hipotese: locadoras de 1 a 3 lojas trocam a planilha pelo sistema se o fechamento de contrato
          cair de 15 para até 5 minutos e a reserva dupla for a zero
criterio (piloto de 4 semanas com 5 locadoras):
  sucesso:  3 ou mais das 5 registram pelo menos 80% dos contratos no sistema na semana 4 -> perseverar
  fracasso: 1 ou nenhuma -> parar ou pivotar
  entre os dois (2 locadoras): estender 2 semanas e entrevistar as que não aderiram
escopo_minimo (6 operações): consultar disponibilidade, criar reserva, cancelar reserva,
                             abrir contrato, registrar devolução, consultar contrato
inegociaveis: autenticação, isolamento entre locadoras, valor em dinheiro exato, zero reserva dupla
adiados (4), com gatilho:
  relatórios gerenciais          -> 3 locadoras do piloto pedirem o mesmo relatório
  manutenção preventiva          -> perseverar após o piloto e o tema aparecer em entrevista
  aplicativo móvel nativo        -> mais de 30% dos acessos vindos de celular
  cobrança recorrente            -> primeira locadora com contrato de longa duração
compra_ou_adocao (decisão na fase 04): identidade e pagamento são genéricos
prazo: 5 a 7 semanas com 80% de confiança; compromisso de 6 semanas com escopo variável fora dos inegociáveis
```

## Referências

**Livros**

- Ryan Singer, *Shape Up*, cap. 3 ("Set Boundaries") — https://basecamp.com/shapeup/1.2-chapter-03 — embasa: apetite como orçamento de tempo, não estimativa; prazo fixo com escopo variável (capítulo lido na íntegra no site da editora).

**Artigos/papers**

- George Fairbanks, "A Risk-Driven Model for Agile Software Architecture" (Methods & Tools), trecho do cap. 3 de *Just Enough Software Architecture* — https://www.methodsandtools.com/archive/agilearchi.html — embasa: três passos (identificar e priorizar riscos, aplicar técnicas, avaliar a redução), risco como cenário de falha testável, esforço proporcional ao risco.

**Blogs**

- Henrik Kniberg, "Making sense of MVP" — https://blog.crisp.se/2016/01/25/henrikkniberg/making-sense-of-mvp — embasa: entregar cedo a menor coisa utilizável de ponta a ponta; fazer análise antecipada sem confiar demais nela (lidos os primeiros 100 mil caracteres da página; o restante não foi lido).
- Martin Fowler, "Yagni" — https://martinfowler.com/bliki/Yagni.html — embasa: custos de construção, atraso, carga e reparo do que é construído antes da necessidade; a regra não cobre esforço para manter o código fácil de mudar.

**Sites/guias de referência**

- Agile Alliance, glossário, "Minimum Viable Product (MVP)" — https://www.agilealliance.org/glossary/mvp/ — embasa: produto mínimo como meio de aprendizado validado com o menor esforço; armadilhas (menor conjunto de funcionalidades sem teste de viabilidade, qualidade baixa que torna o retorno não confiável).
- George Fairbanks, página do modelo dirigido por risco — https://www.georgefairbanks.com/software-architecture/risk-driven-model/ — embasa: fazer arquitetura até o risco técnico cair abaixo dos riscos não técnicos.
