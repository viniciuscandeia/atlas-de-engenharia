---
assunto: observabilidade-e-operacao
topico: fundamentos-de-observabilidade-e-operabilidade
resumo: "Vocabulário e modelo mental de monitoramento, observabilidade e operabilidade: o que cada sinal responde, como especificar operabilidade como requisito e como os demais tópicos do assunto se encaixam."
quando_ler: "ao iniciar o projeto de um sistema novo, ao definir requisitos de operação, ou antes de escolher sinais, alertas ou práticas de plantão"
relacionados: [observabilidade-e-operacao/02-instrumentacao-de-aplicacoes, observabilidade-e-operacao/03-logs-estruturados, observabilidade-e-operacao/04-metricas-tipos-modelo-e-cardinalidade, observabilidade-e-operacao/06-tracing-distribuido, observabilidade-e-operacao/11-indicadores-de-nivel-de-servico, observabilidade-e-operacao/13-principios-de-alertas, observabilidade-e-operacao/24-revisao-de-prontidao-para-producao, observabilidade-e-operacao/25-metricas-operacionais-e-antipadroes]
---
# Fundamentos de observabilidade e operabilidade

## Conceitos

**Monitoramento.** Coleta, processamento e exibição contínuos de dados quantitativos sobre o sistema (contagem de requisições, erros, latências), usados para detectar e comparar. Responde a perguntas **escolhidas antes** do problema existir: "a taxa de erro passou de X?", "a fila passou de Y?". Produz dashboards, alertas e análise de tendência de longo prazo.

**Observabilidade.** Propriedade do sistema que permite investigar seu comportamento **a partir do lado de fora**, fazendo perguntas novas **sem precisar alterar o código** nem implantar nova instrumentação. A noção vem da teoria de controle: um sistema é observável se seu estado interno pode ser inferido de suas saídas. Em software, as "saídas" são a telemetria emitida.

**Relação entre os dois.** Monitoramento é uma atividade (olhar o que já se sabe olhar); observabilidade é uma propriedade (o sistema comporta perguntas inéditas). Monitoramento é construído sobre os dados que a observabilidade exige, e continua necessário: detecção barata e confiável de falhas conhecidas não é substituída por exploração. Observabilidade é o que se usa depois que o alerta dispara e a causa não é óbvia.

**Incógnitas.**

| Tipo | Significado | Ferramenta típica |
|---|---|---|
| Conhecido conhecido | Falha prevista, com sintoma e causa conhecidos | Automação, runbook |
| Incógnita conhecida | Sei que posso falhar de certa forma e sei o que medir | Alerta e dashboard (monitoramento) |
| Incógnita desconhecida | Falha que ninguém previu; não se sabe que métrica olhar | Exploração de dados ricos (observabilidade) |

Quanto mais componentes, dependências e combinações de dados de produto, maior a fração de incidentes que cai em incógnitas desconhecidas. Painéis prontos só cobrem o que alguém previu.

**Telemetria.** Dados que o sistema emite sobre si mesmo. Instrumentar é adicionar ao código a emissão desses dados; um sistema está bem instrumentado quando um problema novo pode ser diagnosticado sem instrumentar de novo.

**Sinais e a pergunta que cada um responde melhor.**

| Sinal | O que é | Pergunta que responde melhor | Onde falha |
|---|---|---|---|
| Métrica | Valor numérico agregado ao longo do tempo (contador, medidor, histograma) | "Está ruim? Quanto? Desde quando? Está piorando?" Barata, comprime bem, base de alertas e tendências | Descarta o contexto por requisição; dimensões de alta cardinalidade explodem o custo; não explica "por que" nem "quem" |
| Log / evento | Registro discreto de algo que aconteceu, com contexto | "O que aconteceu nesta ocorrência específica?" Detalhe e auditoria | Caro em volume (pode exceder o tráfego que descreve); texto livre é difícil de consultar; sem estrutura não agrega |
| Trace | Registro do caminho de uma única requisição por vários componentes, em spans com relação pai-filho | "Onde, nesta requisição, o tempo foi gasto ou a falha ocorreu?" Causalidade entre componentes | Sobrecarga e custo exigem amostragem; só cobre trabalho ligado a uma requisição; exige propagação de contexto em toda a cadeia |
| Perfil | Amostra contínua de consumo de recurso (CPU, memória, bloqueios) por trecho de código | "Que código consome o recurso?" Causa em nível de código | Não liga a requisições nem a usuários; não substitui os demais sinais |
| Evento largo e estruturado | Um registro por unidade de trabalho com muitos atributos de alta cardinalidade | "Que combinação de atributos distingue as requisições ruins das boas?" Perguntas inéditas por fatiamento | Exige disciplina de instrumentação e armazenamento adequado a consultas arbitrárias; custo cresce com volume |

Detalhes de cada sinal ficam nos tópicos próprios: [logs e eventos](./03-logs-estruturados.md), [métricas](./04-metricas-tipos-modelo-e-cardinalidade.md), [tracing](./06-tracing-distribuido.md).

**Cardinalidade e dimensionalidade.** Cardinalidade é o número de valores distintos que um atributo pode assumir (identificador de usuário, versão de build); dimensionalidade é quantos atributos descrevem um evento. Isolar uma falha específica exige fatiar por muitos atributos de alta cardinalidade. É a propriedade que separa observar de monitorar.

**Caixa-preta e caixa-branca.**

- **Caixa-preta:** testa o comportamento visível externamente, como o usuário o vê. Reporta problemas **ativos e visíveis agora**; bom para acionar pessoas porque só dispara quando há impacto. Fraco para prever falhas iminentes e para explicar causa. Ver [monitoramento sintético](./15-monitoramento-sintetico-e-de-caixa-preta.md).
- **Caixa-branca:** usa dados das entranhas do sistema (métricas internas, logs, pontos de inspeção). Detecta problemas cedo, inclusive os mascarados por tentativas repetidas, e é essencial para depurar.
- Usa-se muito caixa-branca e de forma modesta, porém crítica, caixa-preta.

**Sintoma versus causa.** Monitoramento deve responder o que está quebrado (sintoma, visto pelo usuário) e por quê (causa provável). Em sistemas em camadas, a causa de uma equipe é o sintoma de outra. Alertas para humanos devem focar sintomas; sinais de causa servem para diagnóstico e só acionam pessoas quando indicam problema definitivo e iminente.

**Os quatro sinais de ouro** (linha de base de monitoramento de qualquer serviço que atende requisições): **latência** (separando sucesso de erro), **tráfego**, **erros** (explícitos, implícitos e por política) e **saturação** (do recurso mais restrito, com meta abaixo de 100%). Ver [seleção de sinais](./05-selecao-de-sinais-de-monitoramento.md).

**Operabilidade.** Qualidade de um sistema de ser executado, observado, diagnosticado, alterado e recuperado por pessoas no dia a dia, a um custo sustentável. É um **requisito não funcional** de primeira classe, com critérios de aceite como qualquer outro, e não uma atividade posterior de "ligar o monitoramento". O sistema deve emitir a informação necessária para ser operado, e a operação é parte do projeto, não uma função isolada do desenvolvimento.

**Operadores produzem e protegem.** Quem opera tem dois papéis simultâneos: manter a produção e evitar a falha. Operadores adaptam o sistema continuamente, e a segurança é produzida pelo trabalho cotidiano, não comprada nem atribuída a um componente. Em falhas de sistemas complexos há múltiplos fatores concorrentes; a busca de uma única "causa raiz" distorce o aprendizado, e a retrospectiva torna os sinais de alerta mais óbvios do que eram para quem decidia na hora.

**Ciclo operacional.**

```
detectar -> diagnosticar -> mitigar -> aprender
   ^                                      |
   +---- melhorias no sistema e na operação ----+
```

| Fase | Pergunta | Insumo principal | Tópicos |
|---|---|---|---|
| Detectar | "Há impacto no usuário agora?" | Indicadores de nível de serviço, alertas por sintoma, sondas externas | [11](./11-indicadores-de-nivel-de-servico.md), [13](./13-principios-de-alertas.md), [14](./14-alertas-baseados-em-slo-e-taxa-de-queima.md), [15](./15-monitoramento-sintetico-e-de-caixa-preta.md) |
| Diagnosticar | "Onde e por que?" | Sinais correlacionados e consultáveis de forma inédita | [06](./06-tracing-distribuido.md), [07](./07-propagacao-de-contexto-e-correlacao-de-sinais.md), [20](./20-debugging-em-producao.md) |
| Mitigar | "Como reduzo o impacto agora?" | Runbooks, automação, papéis de incidente, intervenção segura | [18](./18-gestao-de-incidentes.md), [19](./19-runbooks-e-automacao-operacional.md), [23](./23-intervencoes-manuais-seguras-em-producao.md) |
| Aprender | "O que muda para não repetir?" | Análise sem culpa, itens de ação, redução de trabalho repetitivo | [21](./21-postmortem-e-aprendizado-com-incidentes.md), [22](./22-toil.md) |

**Mapa dos tópicos do assunto.**

| Grupo | Tópicos | Papel |
|---|---|---|
| Emissão | [02](./02-instrumentacao-de-aplicacoes.md), [03](./03-logs-estruturados.md), [04](./04-metricas-tipos-modelo-e-cardinalidade.md), [05](./05-selecao-de-sinais-de-monitoramento.md), [06](./06-tracing-distribuido.md), [07](./07-propagacao-de-contexto-e-correlacao-de-sinais.md), [16](./16-observabilidade-de-dependencias-e-processamento-assincrono.md) | O que o sistema emite |
| Custo e transporte | [08](./08-amostragem-e-controle-de-volume-de-telemetria.md), [09](./09-pipeline-de-telemetria.md) | Quanto custa e por onde a telemetria circula |
| Consumo | [10](./10-dashboards-e-visualizacao-operacional.md), [11](./11-indicadores-de-nivel-de-servico.md), [12](./12-slo-e-error-budget.md), [13](./13-principios-de-alertas.md), [14](./14-alertas-baseados-em-slo-e-taxa-de-queima.md), [15](./15-monitoramento-sintetico-e-de-caixa-preta.md) | Como a telemetria vira decisão e acionamento |
| Resposta | [17](./17-on-call.md), [18](./18-gestao-de-incidentes.md), [19](./19-runbooks-e-automacao-operacional.md), [20](./20-debugging-em-producao.md), [21](./21-postmortem-e-aprendizado-com-incidentes.md), [22](./22-toil.md), [23](./23-intervencoes-manuais-seguras-em-producao.md) | Pessoas e procedimentos |
| Governança | [24](./24-revisao-de-prontidao-para-producao.md), [25](./25-metricas-operacionais-e-antipadroes.md) | Prontidão e saúde da própria operação |

Fora deste assunto: fundamentos de confiabilidade e modos de falha em [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/); requisitos não funcionais em geral em [planejamento-e-requisitos](../planejamento-e-requisitos/).

**Críticas ao modelo dos três pilares.** "Logs, métricas e traces" descreve **tipos de dado**, não o objetivo. Críticas principais:

1. Ter os três não torna o sistema observável: a observabilidade está na capacidade de responder perguntas inéditas, não na posse de ferramentas.
2. Os pilares ficam em silos que não se correlacionam; a investigação exige saltar de um para outro manualmente.
3. Métricas descartam o contexto por requisição; logs sem estrutura não agregam; traces são uma visualização de dados de requisição. Todos ficam mais fortes derivados de um mesmo registro rico (evento largo estruturado).
4. Cada pilar tem fraqueza própria (cardinalidade nas métricas, volume nos logs, sobrecarga nos traces) e deve ser avaliado em conjunto, pelo custo e pela utilidade na detecção e no refinamento da causa.
5. A taxonomia serve de vocabulário compartilhado (agregável, discreto, escopado por requisição), mas não substitui perguntar "que decisão este dado habilita?".

> Nota (posição minoritária): parte dos autores trata o trace como superconjunto dos dados de log e a melhor fonte primária; outra parte propõe o evento largo como fonte única, derivando métricas e traces dele. A posição dominante prática é: combine sinais com correlação por identificador comum, escolha por custo e pergunta, e verifique a capacidade de fatiar por atributos de alta cardinalidade. Uma terceira posição defende que métricas continuam essenciais, por serem baratas e adequadas à detecção; é compatível com a recomendação acima.

## Regras

1. **DEVE** definir operabilidade como requisito não funcional no projeto, com critérios mensuráveis (ver Exemplo agnóstico), antes de implementar. Porque: operabilidade adicionada depois custa retrabalho de código e exige incidente para ser descoberta.
2. **DEVE** distinguir por escrito quais perguntas serão cobertas por monitoramento (conhecidas) e como incógnitas desconhecidas serão investigadas. Porque: sem isso, supõe-se que painéis prontos bastam.
3. **DEVE** acionar pessoas por sintoma visível ao usuário e usar sinais de causa como apoio ao diagnóstico. Porque: sintomas indicam impacto real; causas geram alertas que ninguém consegue agir.
4. **DEVE** garantir que cada alerta que aciona uma pessoa seja urgente, acionável e exija julgamento. Porque: respostas robóticas devem ser automatizadas, e pessoas só respondem com urgência poucas vezes por turno.
5. **DEVE** emitir, por unidade de trabalho, contexto suficiente para fatiar por atributos de alta cardinalidade (identificador de requisição, versão, tenant, rota, resultado). Porque: sem isso, diagnosticar incógnitas desconhecidas é impossível sem nova implantação.
6. **DEVE** propagar um identificador de correlação por todos os sinais e fronteiras do sistema. Porque: sem ele, métrica, log e trace não se conectam. Ver [propagação de contexto](./07-propagacao-de-contexto-e-correlacao-de-sinais.md).
7. **DEVE** medir latência por distribuição (histograma ou percentis altos) e separar sucesso de falha. Porque: a média esconde a cauda, e erros rápidos distorcem a média.
8. **DEVE** tornar o sistema diagnosticável por quem não o escreveu: nomes de sinais legíveis, documentação de cada sinal, versão e configuração em vigor visíveis, mapa de dependências, runbook para cada alerta. Porque: o plantonista nem sempre é o autor.
9. **DEVE** expor a versão implantada e as mudanças recentes (implantações e alterações de configuração) como dado cruzável com os sinais. Porque: a causa mais frequente de mudança de comportamento é uma mudança recente.
10. **DEVE** definir o sistema de monitoramento como simples e rápido o bastante para a equipe inteira compreender do início do problema ao diagnóstico. Porque: regras mágicas e dependências complexas entre alertas quebram quando a infraestrutura muda.
11. **DEVERIA** definir indicadores de nível de serviço pela perspectiva do usuário antes de escolher ferramentas. Ver [SLI](./11-indicadores-de-nivel-de-servico.md) e [SLO](./12-slo-e-error-budget.md). Porque: o objetivo declara o que "estar bom" significa.
12. **DEVERIA** remover regras e sinais que nunca aparecem em alerta nem em painel usados. Porque: cada regra rara é complexidade que fragiliza o monitoramento.
13. **DEVERIA** usar caixa-branca como fonte principal e caixa-preta como verificação de impacto real. Porque: caixa-branca detecta cedo; caixa-preta confirma o que o usuário vê.
14. **DEVERIA** fazer análise de incidentes sem culpa e buscar múltiplos fatores contribuintes. Porque: atribuir a uma causa única ou a uma pessoa gera regras que aumentam complexidade e acoplamento. Ver [postmortem](./21-postmortem-e-aprendizado-com-incidentes.md).
15. **DEVERIA** submeter o sistema a uma revisão de prontidão operacional antes da produção. Ver [revisão de prontidão](./24-revisao-de-prontidao-para-producao.md). Porque: operabilidade precisa ser verificada, não presumida.
16. **EVITAR** definir observabilidade como "ter logs, métricas e traces". Porque: define-se pela capacidade de responder perguntas novas.
17. **EVITAR** painéis e alertas para cada causa possível. Porque: a lista é infinita e envelhece; sintoma e exploração escalam melhor.
18. **EVITAR** tratar operação como função separada que "recebe" o sistema pronto. Porque: quem projeta precisa carregar o custo de operar para decidir bem.
19. **EVITAR** limiares aprendidos ou inferência automática de causalidade como único mecanismo de acionamento. Porque: são opacos para quem está de plantão; usar apenas como apoio, salvo exceções simples (queda brusca de tráfego).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A falha é prevista e o sintoma, conhecido | Indicador, alerta por sintoma e runbook | Garanta dados ricos para exploração |
| Precisa decidir se acionar uma pessoa | Acione se for urgente, acionável, visível ao usuário e inédito | Gere ticket, painel ou automação |
| A resposta é sempre a mesma | Automatize ou elimine a causa | Mantenha julgamento humano e documente |
| Quer detectar impacto no usuário | Sonda de caixa-preta e indicador de sintoma | Use caixa-branca para pré-falha |
| Quer prever esgotamento de recurso | Métrica de saturação com projeção | Alerta de sintoma já cobre o impacto |
| Precisa saber onde uma requisição gastou tempo | Trace com contexto propagado | Evento largo com tempos por etapa |
| Precisa saber que atributo distingue requisições ruins | Evento largo com alta cardinalidade e consulta livre | Corrija a instrumentação antes de continuar |
| Precisa identificar código que consome recurso | Perfil contínuo | Métricas de recurso e trace indicam o componente |
| Precisa de tendência de longo prazo e alerta barato | Métricas agregadas | Evento ou log para detalhe sob demanda |
| Custo de telemetria cresce | Amostre, agregue, reduza retenção por valor do dado | Não corte a dimensão que distingue falhas; ver [custo](./08-amostragem-e-controle-de-volume-de-telemetria.md) |
| Sistema novo vai à produção | Revisão de prontidão com critérios de operabilidade | Registre risco aceito e dono |
| Alertas frequentes e repetitivos | Corrigir as causas ou automatizar; afrouxar meta temporariamente se necessário | Revisar volume de acionamentos com gestão periodicamente |

> Nota (posição minoritária): há quem sustente que observabilidade é só propriedade de controle (inferência de estado a partir das saídas) e que o termo não deveria cobrir práticas de operação. Adotamos o uso dominante de engenharia: propriedade do sistema mais as práticas para exercê-la.

## Checklist

**Ao planejar**

- [ ] Operabilidade está no documento de requisitos, com critérios de aceite mensuráveis.
- [ ] Indicadores de nível de serviço definidos pela perspectiva do usuário.
- [ ] Lista de perguntas conhecidas (monitoramento) e plano para perguntas inéditas (exploração).
- [ ] Cada unidade de trabalho emite identificador de correlação e atributos de alta cardinalidade.
- [ ] Versão implantada e mudanças recentes consultáveis junto aos sinais.
- [ ] Dono, escala de plantão e caminho de escalonamento definidos.
- [ ] Orçamento de telemetria (volume, retenção, custo) estimado.
- [ ] Cada alerta planejado tem ação, dono e runbook.
- [ ] Revisão de prontidão agendada antes da produção.

**Ao revisar**

- [ ] Um engenheiro que não escreveu o serviço consegue explicar um incidente simulado usando só a telemetria.
- [ ] Há perguntas inéditas respondidas sem implantar código novo (teste prático).
- [ ] Todo alerta que aciona pessoa é urgente, acionável e por sintoma.
- [ ] Latência é medida por distribuição e separa sucesso de erro.
- [ ] Sinais e regras sem uso foram removidos.
- [ ] Sinais de caixa-preta cobrem os fluxos críticos do usuário.
- [ ] Análise de incidentes anteriores gerou itens de ação concluídos.
- [ ] Volume de acionamentos por turno é sustentável e revisado.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Temos observabilidade: temos logs, métricas e traces" | Teste a capacidade: responder pergunta inédita sem nova implantação; corrija dados e consulta |
| Incidente só é compreendido depois de implantar log novo | Instrumente contexto por unidade de trabalho; evento largo estruturado |
| Painel por componente e ninguém sabe qual abrir | Parta do sintoma; painel de serviço com sinais de ouro e caminho para detalhe |
| Alerta por causa (CPU alta) acionando pessoa sem impacto | Rebaixe a ticket ou painel; alerte por sintoma |
| Pessoas acionadas e ignoram "porque sempre dispara" | Remova, ajuste ou automatize; todo alerta deve ser acionável |
| Média de latência verde, usuários reclamando | Percentis altos e histograma; tempo de erro separado |
| Logs em texto livre sem campos fixos | Estruturar e padronizar campos; ver [logs estruturados](./03-logs-estruturados.md) |
| Métricas com identificador de usuário como atributo e custo explodindo | Mover alta cardinalidade para evento; manter métricas agregadas |
| Sinais sem identificador comum, correlação manual | Propagar contexto; ver [propagação](./07-propagacao-de-contexto-e-correlacao-de-sinais.md) |
| Só o autor consegue diagnosticar | Documentar sinais, dependências e runbooks; revisão de prontidão |
| Operabilidade tratada após a entrega | Requisitos e critérios de aceite no projeto |
| Postmortem conclui "erro humano" | Buscar fatores sistêmicos; mudar o sistema, não só regra e treinamento |
| Regras de alerta condicionais complexas (alerta X só se Y não falha) | Simplificar; regras simples e representativas de falha clara |
| Equipe dedicada de operação isolada recebe o sistema pronto | Quem constrói participa da operação e responde por operabilidade |

## Exemplo agnóstico

Requisito de operabilidade com critérios verificáveis (esquema neutro):

```yaml
requisito: operabilidade do servico "pedidos"
objetivos:
  - indicador: disponibilidade_percebida   # sucesso / total, visto pelo usuario
    meta: 99.9% em 30 dias
  - indicador: latencia_sucesso            # proporcao, nao percentil: soma entre instancias
    bom: duracao <= 800 ms
    meta: 99% em 30 dias
telemetria_obrigatoria:
  por_requisicao:                 # um evento estruturado por unidade de trabalho
    campos: [id_rastro, rota, versao, tenant, resultado, duracao_ms,
             duracao_por_dependencia_ms, id_usuario_opaco]
  metricas_agregadas: [trafego, erros, latencia_histograma, saturacao_por_recurso]
  propagacao: id_rastro presente em todos os sinais e chamadas
  mudancas: implantacoes e alteracoes de configuracao registradas como eventos
diagnostico_por_terceiros:
  teste: "engenheiro de outro time explica incidente simulado em 30 min
          usando apenas a telemetria e o runbook"
  inclui: [catalogo de sinais, mapa de dependencias, runbook por alerta]
acionamento:
  pessoas: apenas sintoma (disponibilidade_percebida, latencia_sucesso)
  demais: ticket ou painel
operacao:
  dono: time-pedidos
  plantao: definido; escalonamento documentado
  limite_sustentavel: no maximo N acionamentos por turno
aprovacao_producao: revisao de prontidao concluida e itens abertos com dono
```

Pergunta inédita, sem código novo (pseudocódigo):

```
-- "que requisições estão lentas e o que têm em comum?"
selecionar atributos mais frequentes em
  eventos onde rota = "/pedido" e duracao_ms > 800
  comparados a eventos onde duracao_ms <= 800
agrupar por [versao, tenant, duracao_por_dependencia_ms.maior_etapa]
-- resultado aponta: versao = "v42" e dependencia "estoque" dominam a cauda
```

## Referências

**Livros**

- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. 6 "Monitoring Distributed Systems" (Rob Ewaschuk) — https://sre.google/sre-book/monitoring-distributed-systems/ — embasa: definições de monitoramento, caixa-preta e caixa-branca, sintoma versus causa, quatro sinais de ouro, o que acionar, simplicidade e monitoramento de longo prazo.
- Majors, Fong-Jones, Miranda, *Observability Engineering*, cap. 1 — (não aberto: citado por conhecimento consolidado; acesso à página da editora retornou 403) — embasa: definição por teoria de controle e perguntas inéditas; confirmado por charity.wtf abaixo.
- Skelton, Moore, Thatcher, *Team Guide to Software Operability* — (não aberto: citado por conhecimento consolidado; página consultada retornou 404) — embasa: operabilidade como qualidade projetada com participação de quem constrói; consistente com o pilar de excelência operacional abaixo.

**Artigos/papers**

- Richard Cook, *How Complex Systems Fail* — https://how.complexsystems.fail/ — embasa: múltiplos fatores em falhas, limites da causa raiz única, vieses de retrospectiva, operadores como produtores e protetores, segurança como propriedade do sistema.
- Ver também, para o debate Sigelman, Sridharan e Majors sobre limites dos três pilares: InfoQ, *Rethinking Observability* — https://www.infoq.com/news/2019/02/rethinking-observability — embasa: fraquezas de cada pilar, trace como superconjunto dos dados de log, detecção versus refinamento.

**Blogs**

- Charity Majors, *Observability is a Many-Splendored Definition* — https://charity.wtf/p/observability-is-a-many-splendored-thing — embasa: origem em teoria de controle, incógnitas desconhecidas, cardinalidade e dimensionalidade, crítica aos três pilares, evento largo estruturado.
- Peter Bourgon, *Metrics, tracing, and logging* — https://peter.bourgon.org/blog/2017/02/21/metrics-tracing-and-logging.html — embasa: três preocupações sobrepostas (agregável, discreto, escopado por requisição) e custo relativo de cada uma.

**Sites/guias de referência**

- OpenTelemetry, *Observability primer* — https://opentelemetry.io/docs/concepts/observability-primer/ — embasa: definições de observabilidade, telemetria, confiabilidade, SLI, SLO, trace, span, incógnitas desconhecidas, instrumentação.
- AWS Well-Architected, pilar *Operational excellence* — https://docs.aws.amazon.com/wellarchitected/latest/operational-excellence-pillar/welcome.html — embasa: preparar, operar e evoluir; carga de operação como parte do projeto; operações como código; aprender com eventos.
