---
assunto: produto-ux-e-processo
topico: metas-e-alinhamento-por-resultados
resumo: "Como direcionar times por resultado mensurável (objetivos e resultados-chave) em vez de lista de entregas: redação, cadência, alinhamento sem cascata de tarefas, autonomia, trabalho técnico e sinais de teatro."
quando_ler: "ao definir ou revisar metas de um time ou produto, ao transformar um roadmap de entregas em metas de resultado, ou ao diagnosticar um sistema de metas que não muda o comportamento do time"
relacionados: [produto-ux-e-processo/10-metricas-de-produto-e-arvore-de-metricas, produto-ux-e-processo/12-metricas-de-produto-e-decisoes-tecnicas, produto-ux-e-processo/02-descoberta-continua-e-mapeamento-de-oportunidades, produto-ux-e-processo/23-cadencias-e-ritos-do-time, produto-ux-e-processo/24-gestao-e-refinamento-de-backlog, produto-ux-e-processo/27-antipadroes-e-criterios-de-escolha-em-produto-e-processo, sociotecnico]
---
# Metas e alinhamento por resultados

## Conceitos

**Meta por resultado** declara a mudança que se quer observar no mundo (usuários, clientes, operação, negócio) e deixa ao time a escolha de como provocá-la. Contrasta com **meta por entrega**, que declara o que será construído e quando. A primeira é um problema a resolver; a segunda é uma solução já decidida.

**Vocabulário mínimo** (modelo lógico de saídas e efeitos):

| Termo | Definição | Exemplo neutro |
|---|---|---|
| Atividade | Trabalho executado | Fazer pesquisa, escrever código |
| Entrega (output) | Artefato produzido | Funcionalidade publicada, relatório emitido |
| Resultado (outcome) | Mudança de comportamento de usuário, cliente ou funcionário que gera valor para o negócio | Mais usuários concluem o cadastro sem suporte |
| Impacto | Efeito amplo no negócio ou na sociedade, para o qual vários resultados contribuem | Receita recorrente maior, menor custo de atendimento |

Resultado é o elo causal entre entrega e impacto. O time controla a entrega, influencia o resultado e apenas contribui para o impacto. Por isso a meta de um time costuma ficar na camada de resultado.

**Objetivos e resultados-chave (OKR).** Método de definição de metas com duas partes:

- **Objetivo**: o que se quer alcançar. Qualitativo, significativo, concreto, orientado à ação, idealmente inspirador. Pode durar mais de um ciclo.
- **Resultado-chave (KR)**: como saber que o objetivo foi alcançado. Mensurável, verificável sem ambiguidade, com prazo e agressivo mas realista. Em geral 3 a 5 por objetivo (alguns guias recomendam cerca de 3). Muda a cada ciclo.

Leitura em uma frase: "Alcançar O, medido por KR1, KR2 e KR3."

**Tipos de OKR**:

- **Comprometido**: espera-se nota cheia; falhar exige explicação e replanejamento.
- **Aspiracional**: meta de alcance (stretch); nota em torno de 0,6 a 0,7 já é bom resultado.
- **De aprendizado**: o resultado mais valioso do ciclo é descobrir o que funciona; o KR mede a validação de hipóteses, não o ganho final.

**OKR não é KPI.** Indicador de saúde (KPI) monitora o que deve permanecer estável; KR mede mudança desejada. Trabalho de manutenção ("business as usual") importante mas sem mudança pretendida não entra como OKR; fica em indicadores de saúde. Ver [métricas de produto e árvore de métricas](./10-metricas-de-produto-e-arvore-de-metricas.md).

**Meta como técnica de empoderamento.** Na leitura dominante entre praticantes de produto, o valor central do método é dar ao time um problema e margem para resolvê-lo. Sem times multifuncionais com autonomia real, o método tende a virar rótulo sobre uma lista de entregas. Meta orientada a resultado exige gestão mais ativa (contexto, estratégia, coaching), não menos.

**Compromissos de alta integridade.** Parte do trabalho é compromisso firme (prazo regulatório, dependência contratual, integração de terceiros). Esse trabalho é legítimo, mas tem processo próprio de assunção e acompanhamento e não deve ser disfarçado de resultado-chave.

## Regras

### Redação

1. **DEVE** escrever o KR como mudança observável de comportamento ou de estado do sistema com valor inicial, valor alvo e prazo ("de X para Y até a data D"). Porque: sem linha de base e alvo não há como verificar nem pontuar.
2. **DEVE** passar cada KR pelo teste "se isto for verdadeiro e nada mais, o objetivo foi alcançado?" e pelo teste "isto pode ser cumprido sem que ninguém se comporte diferente?". Se a resposta ao segundo for sim, é entrega disfarçada. Porque: lançar algo não prova que alguém passou a usar.
3. **DEVE** evitar verbos de atividade no KR (analisar, implementar, lançar, consultar, participar) e descrever o estado final. Porque: verbo de atividade descreve tarefa, não resultado.
4. **DEVE** escrever o objetivo como ponto de chegada, não como manutenção ("continuar a fazer X"). Porque: objetivo de manutenção não orienta escolhas.
5. **DEVERIA** usar a sequência de três perguntas para achar o resultado: (a) que comportamento de usuário ou cliente move o resultado de negócio? (b) como levar mais gente a esse comportamento (funcionalidade, política, comunicação)? (c) como saberemos que estamos certos (teste, métrica)? Porque: separa resultado, solução e evidência.
6. **DEVERIA** preferir indicadores de comportamento observável (conclusão de tarefa, recorrência, abandono) a indicadores de opinião ou de volume de entrega. Porque: comportamento é mais repetível e menos manipulável.
7. **DEVERIA** ter ao menos um KR de valor ao usuário ou cliente quando houver KRs de valor ao negócio. Porque: otimizar só o lado do negócio degrada a relação com o usuário.
8. **DEVERIA** cobrir o objetivo com KRs suficientes para que atingi-los implique atingir o objetivo (sem lacunas escondidas) e sem redundância. Porque: KR faltante revela necessidade de recurso ou atraso tarde demais.
9. **EVITAR** KR que apenas reescreve um item de roadmap com número ("lançar 3 funcionalidades"). Porque: mede entrega; ver [roadmap incremental e priorização de escopo](../planejamento-e-requisitos/).
10. **EVITAR** métrica de vaidade ou métrica que o time não consegue influenciar em um ciclo. Porque: o time perde a ligação entre esforço e número. A escolha e a definição da métrica pertencem ao tópico [métricas de produto e árvore de métricas](./10-metricas-de-produto-e-arvore-de-metricas.md).

### Quantidade e foco

11. **DEVE** limitar a poucos objetivos por time por ciclo (3 a 5 como teto; menos é melhor) e cerca de 3 KRs por objetivo. Porque: excesso dilui foco e vira lista de tarefas.
12. **DEVE** manter as metas públicas e legíveis para todo o produto. Porque: visibilidade sustenta alinhamento e dá base para recusar trabalho de menor valor.
13. **DEVERIA** declarar de antemão se cada objetivo é comprometido, aspiracional ou de aprendizado. Porque: times dependentes precisam saber que nota esperar.

### Alinhamento e autonomia

14. **DEVE** definir primeiro as metas organizacionais e deixar cada time propor as suas, ligadas a ao menos um resultado superior, com negociação nos dois sentidos. Porque: top-down puro vira cascata de tarefas; bottom-up puro dispersa.
15. **DEVE** passar de nível para nível o problema e o contexto, não a solução. Porque: quem recebe solução pronta não precisa de meta, precisa de ordem.
16. **DEVE** atribuir a meta ao time multifuncional que a entrega, não a gestores funcionais nem a indivíduos. Porque: metas por função fragmentam o esforço e geram objetivos concorrentes dentro do mesmo time.
17. **DEVERIA** permitir objetivo compartilhado por mais de um time quando o resultado depende de colaboração. Porque: fronteira organizacional não coincide com fronteira de problema. Ver [estrutura de times](../sociotecnico/).
18. **DEVERIA** declarar o nível de ambição por objetivo para gerir o portfólio de risco (poucos arriscados e muitos seguros). Porque: sem sinal explícito, todos os times escolhem o seguro.
19. **EVITAR** cascata em que cada KR de um nível vira objetivo do nível abaixo. Porque: preserva a lista de tarefas e remove a margem de escolha.

### Cadência

20. **DEVE** fechar ciclos curtos (em geral um trimestre) com nota e aprendizado, e permitir que o objetivo atravesse ciclos enquanto os KRs são renovados. Porque: ciclo curto força foco e correção; objetivo estável evita recomeço artificial.
21. **DEVE** acompanhar o progresso com frequência semanal ou quinzenal curta (confiança de 1 a 10 por KR, bloqueios, ações) e fazer uma revisão de meio de ciclo. Porque: meta revisada só no fim é descoberta tardia de fracasso. Ver [cadências e ritos do time](./23-cadencias-e-ritos-do-time.md).
22. **DEVE** realizar ao fim do ciclo uma retrospectiva da meta: o que foi aprendido, o que se descarta, o que continua. Porque: o ciclo existe para gerar aprendizado, não só nota.
23. **DEVERIA** permitir recalibrar ou descartar KR no meio do ciclo, com registro da razão. Porque: informação nova invalida metas; manter KR morto distorce o esforço.
24. **DEVERIA** ajustar a frequência de acompanhamento à sazonalidade, à qualidade da comunicação e à precisão de previsão do time. Porque: ritmo único não serve a todos os contextos.

### Pontuação e avaliação

25. **DEVE** separar a nota de OKR da avaliação individual e da remuneração. Porque: ligar as duas induz a metas fáceis (sandbagging), a manipulação do número e a escondida de risco.
26. **DEVE** pontuar com honestidade e consistência (escala de 0,0 a 1,0, binária, ou semáforo); consistência importa mais que precisão. Porque: nota inflada destrói o sinal.
27. **DEVERIA** tratar nota sistematicamente cheia como sinal de meta fácil e nota sistematicamente baixa como sinal de meta mal calibrada ou de falta de capacidade. Porque: a distribuição das notas é dado de calibração.

### Trabalho técnico e de plataforma

28. **DEVE** traduzir trabalho técnico (confiabilidade, desempenho, dívida técnica, migração, plataforma interna) em resultado observável: tempo de entrega, falhas percebidas, esforço de integração, custo por unidade, adoção pelos times clientes. Porque: sem tradução, trabalho técnico some das metas ou entra como tarefa. Ver [métricas de produto e decisões técnicas](./12-metricas-de-produto-e-decisoes-tecnicas.md).
29. **DEVERIA** tratar times de plataforma como times com clientes internos: o resultado é mudança de comportamento dos times clientes (adotam, deixam de abrir chamado, entregam mais rápido). Porque: plataforma medida por entrega vira catálogo ocioso.
30. **DEVERIA** reservar capacidade explícita para manutenção e dívida fora dos OKRs (política de alocação) em vez de forçar cada item em um KR. Porque: nem todo trabalho necessário é mudança mensurável de ciclo.
31. **EVITAR** KR de "reduzir dívida técnica em N pontos" sem efeito observável associado. Porque: é entrega com número.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O time resolve problemas com autonomia sobre a solução | Use metas por resultado como técnica principal | Corrija antes o modelo de time (ver [estrutura de times](../sociotecnico/)); OKR sobre time que só executa lista vira lista com cor nova |
| O trabalho é compromisso firme (prazo externo, contrato) | Trate como compromisso de alta integridade, com acompanhamento próprio e visível | Se for incerto, formule como resultado e deixe a solução aberta |
| Não se sabe que comportamento move o resultado | Objetivo de aprendizado: KRs medem hipóteses validadas, evidência coletada | Se já há evidência, use objetivo comprometido ou aspiracional |
| A meta é um indicador de saúde estável | Mantenha como indicador com limiar de alerta, fora dos OKRs | Se precisa mudar, transforme em KR com linha de base e alvo |
| O resultado depende de vários times | Objetivo compartilhado com KRs por time ou KR comum | Se o acoplamento é pequeno, objetivos separados com interface acordada |
| Time de plataforma ou técnico | KR em termos de comportamento dos clientes internos ou efeito observável | Se não houver efeito mensurável no ciclo, use política de capacidade reservada |
| Organização nova no método | Comece com um ou dois níveis, poucos objetivos, ciclo curto e itere | Evite implantação total em todos os níveis de uma vez |
| Alta pressão para nota alta | Reforce a separação de remuneração e reduza o peso político da nota | Se não for possível separar, trate o sistema como instrumento de gestão tradicional, não como OKR |
| Nota sempre acima de 0,9 em metas aspiracionais | Eleve a ambição ou reescreva como comprometido | Nota baixa recorrente: revise capacidade e calibração |
| Metas por nível: quantos níveis? | Somente os níveis que tomam decisões de alocação diferentes | Menos níveis reduzem cascata |

> Nota (posição minoritária): um praticante de produto de grande influência passou a não recomendar OKR a muitas empresas, porque o método costuma ser aplicado a times de entrega por funcionalidade e a gestores funcionais, onde pouco muda. A posição dominante é que o método funciona, mas só com times multifuncionais empoderados e liderança ativa; as duas leituras concordam no diagnóstico dos pré-requisitos.
>
> Nota (posição minoritária): parte dos guias admite cascata parcial (objetivos de topo para baixo) e tipos de OKR "de cima para baixo" como válidos; a literatura de produto trata o aninhamento rígido como principal fonte de tarefas disfarçadas. Adote ligação obrigatória a um resultado superior, sem derivação mecânica.
>
> Nota (limite do método): foco exclusivo em resultado mensurável pode estimular visão de curto prazo, atribuição difícil de efeito a um único time e miopia sobre partes interessadas fora do cliente. Mitigue com KRs de saúde, objetivos de aprendizado e leitura qualitativa.

## Checklist

**Ao planejar**

- [ ] Cada objetivo descreve ponto de chegada, não manutenção nem tarefa.
- [ ] Cada KR tem linha de base, alvo e data, e descreve mudança observável.
- [ ] Nenhum KR é cumprido apenas por entregar algo.
- [ ] Há no máximo 3 a 5 objetivos por time e cerca de 3 KRs por objetivo.
- [ ] Cada objetivo está marcado como comprometido, aspiracional ou de aprendizado.
- [ ] Cada meta de time liga a ao menos um resultado superior sem copiá-lo.
- [ ] Objetivos pertencem ao time multifuncional, não a funções ou pessoas.
- [ ] Trabalho técnico está expresso como efeito observável ou como capacidade reservada.
- [ ] Compromissos firmes estão separados e visíveis como tal.
- [ ] A nota não alimenta avaliação individual nem remuneração.
- [ ] Datas de acompanhamento, meio de ciclo e fechamento estão agendadas.

**Ao revisar**

- [ ] Todos sabem dizer o objetivo e os KRs do time sem consultar documento.
- [ ] O acompanhamento registra confiança, bloqueios e decisões, não lista de tarefas concluídas.
- [ ] As decisões de priorização do ciclo citam o KR que justificam.
- [ ] Metas descartadas ou recalibradas têm razão registrada.
- [ ] A distribuição de notas foi lida como dado de calibração.
- [ ] A retrospectiva do ciclo produziu ao menos uma mudança na forma de definir metas.
- [ ] Teste de comportamento: houve mudança observada no comportamento alvo, ou só entrega?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| KR é "lançar X até a data D" | Reescrever para a mudança que X deveria causar; X vira hipótese de solução |
| Metas são a lista de projetos do trimestre | Reescrever a partir do problema; remover o que não responde a um resultado |
| Meta com verbo de atividade (analisar, consultar, implementar) | Trocar por estado final verificável |
| Mais de 5 objetivos por time ou 10 KRs no total | Cortar com ordenação por valor e esforço; mover o resto para política de capacidade |
| Todo nível repete o KR do nível acima | Cada nível define o seu resultado com autonomia; o vínculo é de contribuição |
| Nota sempre 1,0 (sandbagging) | Elevar ambição; separar o que é comprometido do que é aspiracional |
| Nota usada em avaliação de desempenho ou bônus | Descolar; tratar nota como dado de aprendizado |
| Metas por função ou por pessoa dentro do mesmo time | Um conjunto de objetivos por time multifuncional |
| KR cuja medição ninguém consegue fazer ou cujo número é calculado só no fim | Definir fonte e frequência de medição antes de aprovar o KR |
| Revisão apenas no início e no fim do ciclo | Acompanhamento curto semanal e revisão de meio de ciclo |
| Metas escritas e nunca consultadas em decisões | Exigir citação do KR nas decisões de priorização; descartar metas sem uso |
| Trabalho de manutenção forçado como OKR, ou ausente de qualquer plano | Indicador de saúde mais capacidade reservada |
| Nenhuma meta falha nunca, nenhuma é descartada | Sinal de teatro: reabrir o critério de ambição e a honestidade da nota |
| Objetivo é o nome de um produto ou de uma equipe | Reescrever como mudança desejada |
| KR é métrica de vaidade (visitas, instalações) sem ligação a valor | Trocar por comportamento ligado a valor ou por KR de aprendizado |
| Metas definidas só por líderes e comunicadas aos times | Ciclo de proposta: time propõe, líderes calibram, ambos fecham |

## Exemplo agnóstico

Pseudocódigo de um registro de meta com validações de redação e um exemplo transformado de entrega para resultado.

```
objetivo = {
  id: "O1",
  texto: "Novos clientes chegam ao primeiro valor sem precisar de ajuda humana",
  tipo: "comprometido",              // comprometido | aspiracional | aprendizado
  dono: "time_onboarding",
  liga_a: "R-superior-retencao",
  ciclo: "T2",
  resultados_chave: [
    { id: "KR1", metrica: "pct_contas_que_concluem_configuracao_em_7_dias",
      base: 0.42, alvo: 0.65, prazo: "fim_T2", fonte: "evento_configuracao_concluida" },
    { id: "KR2", metrica: "chamados_de_ajuda_por_100_contas_novas",
      base: 18, alvo: 9, prazo: "fim_T2", fonte: "fila_de_atendimento" },
    { id: "KR3", metrica: "pct_contas_ativas_na_semana_4",
      base: 0.31, alvo: 0.40, prazo: "fim_T2", fonte: "coorte_de_ativacao" }
  ]
}

validar(objetivo):
  erro se qtd(resultados_chave) < 2 ou > 5
  para cada kr:
    erro se kr.base ou kr.alvo ou kr.prazo ausente
    erro se kr.metrica comeca com verbo de atividade ("lancar", "implementar", "analisar")
    erro se nao existe kr.fonte medivel no ciclo
  aviso se objetivo.tipo == "comprometido" e algum kr exige crescimento maior que 2x
  aviso se existem mais de 5 objetivos ativos no time
  erro se objetivo.liga_a ausente
```

Transformação de entrega para resultado:

```
ANTES (entrega)     KR: "Lançar assistente de configuração até 30/06"
DEPOIS (resultado)  KR: "Subir de 42% para 65% as contas que concluem a configuração em 7 dias"
                    Hipótese de solução (fora da meta): assistente guiado, revisável a cada semana
                    Teste de comportamento: o KR sobe apenas se as pessoas passam a concluir a configuração
```

Trabalho de plataforma:

```
ANTES   KR: "Migrar 100% dos serviços para o novo pipeline"
DEPOIS  KR: "Reduzir de 5 dias para 1 dia o tempo entre pedido aceito e publicação nos times clientes"
        KR: "Zero chamados ao time de plataforma para publicar serviço novo (hoje 14/mês)"
```

Ritmo do ciclo (semanal e meio de ciclo):

```
semana_n:  para cada kr: confianca = 1..10; se confianca <= 4 registrar bloqueio e acao
meio_ciclo: se kr.progresso < 30% e confianca <= 4: decidir entre reforco, recalibragem ou descarte
fim_ciclo: nota = avaliar(kr) (0.0..1.0), aprender = registrar(o_que_funcionou, o_que_nao)
           nova_meta = derivar_de(aprendizado); nota nao entra em avaliacao individual
```

## Referências

**Livros**

- Josh Seiden, *Outcomes Over Output*, capítulos 1 a 5 (definição de resultado, metas e progresso, estrutura de trabalho, avaliação por resultado, transformação organizacional) — https://www.shortform.com/summary/outcomes-over-output-summary-joshua-seiden — embasa: definição de resultado como mudança de comportamento que gera valor, distinção entre atividade, entrega, resultado e impacto, planos como hipóteses.
- Josh Seiden, *Outcomes Over Output*, trechos selecionados — https://www.goodreads.com/work/quotes/69909429 — embasa: três perguntas para achar resultados e a crítica à confusão entre atividade e progresso.
- John Doerr, *Measure What Matters*, caps. sobre OKRs, CFRs e separação de remuneração (não aberto: citado por conhecimento consolidado; confirmado por https://www.whatmatters.com/faqs/okr-meaning-definition-example e por https://rework.withgoogle.com/en/guides/set-goals-with-okrs) — embasa: estrutura objetivo e resultados-chave, ciclo trimestral, descolamento da remuneração.
- Christina Wodtke, *Radical Focus* (não aberto: citado por conhecimento consolidado; a página do autor em https://cwodtke.com/ confirma a existência da segunda edição e do foco em OKR) — embasa: ritmo semanal de confiança por KR e trabalho de "business as usual" fora dos OKRs.
- Marty Cagan e Chris Jones, *Empowered* (não aberto: citado por conhecimento consolidado; confirmado por https://www.svpg.com/team-objectives-overview/) — embasa: metas de time como técnica de empoderamento e papel da liderança.

**Artigos/papers**

- Google re:Work, *Guide: Set goals with OKRs* — https://rework.withgoogle.com/en/guides/set-goals-with-okrs — embasa: quantidade de objetivos e KRs, redação de KR como resultado e não atividade, nota 0,0 a 1,0 com alvo de 0,6 a 0,7, ritmo trimestral com revisão de meio de ciclo, alinhamento misto, lista de armadilhas.
- Marty Cagan, *Team Objectives Overview*, Silicon Valley Product Group — https://www.svpg.com/team-objectives-overview/ — embasa: objetivos de time (não de gestor funcional ou indivíduo), liderança ativa, compromissos de alta integridade, portfólio de risco, posição minoritária sobre quando OKR não funciona.
- Martin Fowler, *Outcome Over Output* — https://www.martinfowler.com/bliki/OutcomeOverOutput.html — embasa: diferença entre entrega e resultado, limites de atribuição, não avaliar sucesso por entrega.

**Blogs**

- Intercom, *Josh Seiden on why product teams should focus on outcome vs output* — https://www.intercom.com/blog/podcasts/josh-seiden-on-why-product-teams-should-focus-on-outcome-vs-output — embasa: definição estreita de resultado, modelo lógico, pergunta "o que as pessoas farão diferente", erro de dar solução em vez de problema.
- Christina Wodtke — https://cwodtke.com/ — embasa: existência do tema "trabalho de rotina" como problema recorrente na implantação de OKR e do curso e segunda edição de *Radical Focus*.

**Sites/guias de referência**

- whatmatters.com, *OKR meaning, definition and examples* — https://www.whatmatters.com/faqs/okr-meaning-definition-example — embasa: definição, formato, tipos (comprometido, aspiracional, aprendizado), métodos de nota, diferença para KPI, descolamento da remuneração, armadilhas (BAU, sandbagging, KR vago).
- Google re:Work — https://rework.withgoogle.com/en/guides/set-goals-with-okrs — embasa: ver Artigos.
