---
assunto: sociotecnico
topico: ownership-de-codigo-e-servicos
resumo: "Modelos de ownership (forte, fraco, coletivo), responsabilidade de ponta a ponta por serviços e dados, registro de donos, órfãos, transferência entre times e evidência sobre ownership e defeitos."
quando_ler: "ao atribuir donos a serviços, módulos, dados ou bibliotecas, ao tratar sistema sem dono ou compartilhado, ou ao transferir um sistema entre times"
relacionados: [sociotecnico/01-fundamentos-de-sistemas-sociotecnicos, sociotecnico/02-lei-de-conway, sociotecnico/03-alinhamento-entre-times-e-arquitetura, sociotecnico/04-carga-cognitiva-de-times, sociotecnico/05-topologias-de-times, sociotecnico/07-coordenacao-e-dependencias-entre-times, sociotecnico/08-plataforma-interna-como-produto, sociotecnico/09-evolucao-da-estrutura-de-times, sociotecnico/17-distribuicao-de-conhecimento-em-times, sociotecnico/22-antipadroes-e-criterios-de-escolha-sociotecnicos, decisoes-e-documentacao, observabilidade-e-operacao, ciclo-de-vida-dos-dados]
---
# Ownership de código, serviços e dados

## Conceitos

**Ownership** é a atribuição explícita e verificável de responsabilidade por um artefato (módulo, serviço, esquema de dados, biblioteca, pipeline) a uma pessoa ou, preferencialmente, a um time. Dono é quem decide sobre mudanças, responde por defeitos, mantém conhecimento e é o ponto de contato quando algo falha. Ownership não é posse exclusiva de acesso: é responsabilidade com autoridade correspondente.

**Três modelos de ownership de código** (classificação dominante):

| Modelo | Quem altera | Papel do dono |
|---|---|---|
| Forte | Só o dono. Outros pedem a mudança ou enviam proposta | Executa ou aprova toda mudança |
| Fraco | Qualquer um, mas o dono supervisiona | Revisa e é consultado em mudanças relevantes |
| Coletivo | Qualquer um do time, sem dono individual | O time inteiro é o dono (ownership do time, não ausência de dono) |

Em organizações com muitos times, a forma operacional comum é o **ownership por time com mudança por qualquer um via revisão do dono**: alterações entre fronteiras de time passam por aprovação de quem é listado como responsável pelo diretório ou serviço. Isso é ownership fraco com portão de aprovação, e é a base dos arquivos de donos em repositórios grandes.

**Ownership de serviço de ponta a ponta ("quem constrói opera")**: o time que constrói um serviço também o implanta, monitora, atende incidentes e evolui, sem entregar a operação a um grupo separado. O ciclo de feedback da produção chega a quem pode corrigir a causa. Na linguagem de topologias de times, o time alinhado ao fluxo é de ciclo de vida completo (dados, back-end, front-end, testes, implantação, monitoramento) para uma capacidade de negócio, tratada como produto de longa vida (ver [05-topologias-de-times](./05-topologias-de-times.md)).

**Unidades de ownership** e o que cada uma exige:

- **Serviço**: código, configuração, implantação, contrato de API, alertas, runbook, dependências, custo de manutenção.
- **Dados**: esquema, qualidade, retenção, acesso, contratos de consumo, correção de erros. O dono do dado é quem responde pela verdade e pelo ciclo de vida (ver [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/)).
- **Biblioteca comum**: versionamento, compatibilidade, suporte a consumidores, política de contribuição. Biblioteca sem dono vira ponto de acoplamento sem responsável.

**Serviço órfão**: serviço sem dono claro. Causas: time desfeito, reorganização, serviço estável por tanto tempo que ninguém lembra quem o possui, estrutura por projeto (times temporários deixam artefatos). Organizações orientadas a produto, com times de responsabilidade contínua sobre uma área, atribuem ownership com mais facilidade.

**Padrões para código sem dono ou com muitos donos**:

- **Propriedade aberta**: todos podem alterar. Adequada a serviço quase dormente, com risco de mudanças inconsistentes.
- **Propriedade temporária**: um time assume o serviço por período limitado para fazer um conjunto de mudanças e depois devolve. Controla quem altera, mas trocas frequentes fragmentam a visão do código.
- **Custódia itinerante**: pessoas distribuídas em vários times atuam como guardiãs de serviços sem time dono, revisando mudanças. Exige tempo reservado, ferramenta de revisão e registro de quem guarda o quê.

**Evidência empírica.** Estudo em grande produto comercial (binários de dois lançamentos de um sistema operacional) mostrou que mais contribuidores de baixa participação em um componente correlaciona com mais falhas antes e depois do lançamento, mais forte que métricas clássicas de processo e de código no mesmo estudo; maior parcela do maior contribuidor correlaciona negativamente com falhas. Resultado é correlação, não causalidade, e um dos casos (falhas pós-lançamento do segundo lançamento) não foi estatisticamente significativo. Uma replicação em quatro produtos da mesma empresa, em nível de arquivo e diretório, confirmou a associação entre ownership e qualidade. Replicação em projetos de código aberto levantou dúvidas sobre a generalidade do efeito. Conclusão operacional: ownership claro tende a reduzir defeitos em contexto corporativo; o efeito em projetos abertos sem fronteira de time é menos certo.

## Regras

1. **DEVE** todo serviço, esquema de dados e biblioteca comum em produção ter exatamente um time dono registrado. Porque: responsabilidade difusa produz órfãos e atrasa correção de incidentes.
2. **DEVE** o dono ser um time, não uma pessoa. Porque: pessoa sai, adoece ou muda de área; ownership individual cria ponto único de falha (ver [17-distribuicao-de-conhecimento-em-times](./17-distribuicao-de-conhecimento-em-times.md)).
3. **DEVE** o registro de donos ser legível por máquina e viver perto do artefato (arquivo de donos no diretório do código, campo de dono em catálogo de serviços). Porque: ferramentas de revisão, alerta e roteamento de incidente consomem o registro, e registro distante do código apodrece.
4. **DEVE** o dono de um serviço assumir de ponta a ponta: implantação, monitoramento, alertas, atendimento de incidentes, correção de defeitos, atualização de dependências, evolução do contrato e descomissionamento. Porque: separar quem constrói de quem opera remove o feedback de produção de quem pode corrigir a causa. Detalhes de atendimento: [observabilidade-e-operacao](../observabilidade-e-operacao/).
5. **DEVE** autoridade acompanhar responsabilidade: quem responde por um serviço decide seu roadmap técnico, suas dependências e quando migrar. Porque: responsabilidade sem autoridade gera ressentimento e abandono.
6. **DEVE** toda transferência de ownership ter aceite explícito do time receptor e fechamento formal no registro de donos. Porque: transferência sem aceite deixa o serviço órfão de fato.
7. **DEVE** reorganização de times incluir inventário de donos afetados antes da mudança. Porque: a maior fonte de órfãos é a reorganização que move pessoas sem mover responsabilidades (ver [09-evolucao-da-estrutura-de-times](./09-evolucao-da-estrutura-de-times.md)).
8. **DEVERIA** o modelo padrão ser ownership por time com mudanças aceitas de qualquer time via revisão de um dono (fraco com portão), com ownership forte reservado a código sensível (segurança, dinheiro, núcleo de plataforma). Porque: ownership forte puro cria filas de espera; sem ownership real, ninguém responde.
9. **DEVERIA** o dono ser pequeno e nomeado por diretório ou serviço, sem listas longas. Porque: listas curtas mantêm clareza de quem decide.
10. **DEVERIA** a carga de ownership de cada time caber na sua capacidade cognitiva: limitar quantidade e complexidade de serviços por time e mover para plataforma ou time de subsistema o que excede (ver [04-carga-cognitiva-de-times](./04-carga-cognitiva-de-times.md)). Porque: time com serviços demais deixa alguns na prática sem dono.
11. **DEVERIA** fronteiras de ownership coincidirem com fronteiras de contexto de negócio e de dados, e cada dado ter um único escritor autoritativo. Porque: ownership que cruza fronteiras de módulo vira coordenação permanente (ver [03-alinhamento-entre-times-e-arquitetura](./03-alinhamento-entre-times-e-arquitetura.md)).
12. **DEVERIA** bibliotecas comuns ter dono com política de contribuição por outros times, versionamento semântico e canal de suporte. Porque: código compartilhado sem curadoria degrada e acopla times.
13. **DEVERIA** a saída de integrante dono de código disparar transferência de conhecimento imediata. Porque: dono deve entender o código que possui ou saber quem entende.
14. **DEVERIA** revisões de dono avaliarem manutenibilidade, dívida técnica e capacidade do time de sustentar a mudança, não só correção. Porque: o dono é quem paga o custo futuro.
15. **EVITAR** ownership forte puro com fronteira rígida entre módulos. Porque: mudanças simples entre fronteiras esperam fila, e a espera induz cópia de código para o módulo próprio, com divergência persistente.
16. **EVITAR** "todo mundo é dono" para serviço em produção com demanda de mudança contínua. Porque: propriedade aberta gera mudanças inconsistentes e ninguém atende o alerta.
17. **EVITAR** ownership como rito de passagem ou privilégio (donos que bloqueiam por controle). Porque: ownership é responsabilidade de curadoria, não de gargalo.
18. **EVITAR** uso de métricas de ownership como alvo de desempenho individual. Porque: são sinais de risco de qualidade e de alocação de revisão, e viram incentivo perverso se usadas para avaliar pessoas.
19. **EVITAR** transferências frequentes de propriedade temporária como solução permanente. Porque: visão do código se fragmenta a cada troca.
20. **EVITAR** estrutura de ownership por projeto para sistemas de longa vida. Porque: o time dissolve e o sistema vira órfão; prefira times de responsabilidade contínua.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Serviço em produção com mudança frequente | Um time dono com ownership de ponta a ponta | Se é estável e raro de mudar, dono mínimo com runbook e alerta ainda assim |
| Código sensível (segurança, dinheiro, núcleo de plataforma) | Ownership forte com aprovação obrigatória do dono | Ownership fraco com portão de revisão |
| Time único, pequeno, alta confiança e comunicação | Ownership coletivo do time | Ownership fraco com dono por área |
| Vários times alteram o mesmo código | Ownership fraco: dono por diretório, revisão obrigatória, contribuição aberta | Extrair o trecho compartilhado em biblioteca ou serviço com dono próprio |
| Serviço órfão e uma série de mudanças curtas necessárias | Propriedade temporária por um time, com prazo e retorno registrados | Se vai mudar sempre, atribuir dono permanente |
| Muitos órfãos pequenos, sem time disponível para absorver | Custódia itinerante com guardiões nomeados e tempo reservado | Descomissionar o que ninguém usa |
| Serviço dormente e de baixo risco | Propriedade aberta com registro "sem dono ativo" e política de contribuição | Atribuir dono se o risco ou o uso crescer |
| Serviço sem uso | Descomissionar com prazo e comunicação aos consumidores | Manter com dono e justificativa de negócio |
| Time sobrecarregado por serviços | Mover serviços para plataforma, time de subsistema ou outro time alinhado | Reduzir escopo do time |
| Biblioteca comum usada por muitos times | Time dono com contrato, versionamento e canal de suporte | Duplicar o código em cada consumidor se o acoplamento custa mais que a duplicação |
| Dado consumido por vários times | Um dono com contrato de dado publicado e responsabilidade por qualidade | Cada consumidor mantém cópia derivada com dono próprio |
| Reorganização de times | Inventariar e reatribuir donos antes de mover pessoas | Adiar a reorganização dos sistemas sem dono definido |
| Transferência de sistema entre times | Processo de transferência com critérios de aceite (ver exemplo) | Dono antigo mantém responsabilidade até o aceite |

> Nota (posição minoritária): defensores da prática de programação extrema preferem ownership coletivo a qualquer ownership individual ou por módulo, por eliminar filas e espalhar conhecimento; a fonte que o descreve (a mais citada sobre os três modelos) baseia-se em experiência, sem dados empíricos, e afirma que a escolha entre fraco e coletivo depende da dinâmica social do time. A posição dominante em organizações multi-time é ownership por time com portão de revisão.

> Nota (posição minoritária): replicação em projetos de código aberto levantou dúvidas sobre a generalidade do vínculo entre ownership e defeitos. Trate o efeito como forte em contexto de times corporativos com fronteira clara e incerto em comunidades abertas.

## Checklist

**Ao planejar**

- [ ] Cada serviço, esquema de dados e biblioteca comum previstos tem time dono nomeado.
- [ ] O registro de donos tem local definido, formato legível por máquina e responsável por mantê-lo.
- [ ] O dono recebe implantação, monitoramento, alertas, atendimento de incidente e descomissionamento.
- [ ] A quantidade de serviços por time cabe na carga cognitiva; o excedente tem destino (plataforma, subsistema).
- [ ] Fronteiras de serviço e dado coincidem com fronteiras de time; cada dado tem um escritor autoritativo.
- [ ] O modelo de ownership (forte, fraco, coletivo) está escolhido por tipo de código.
- [ ] Existe política de contribuição para quem não é dono.
- [ ] Existe plano de ownership para quando o time dono for desfeito.

**Ao revisar**

- [ ] Todo serviço em produção tem dono único e contato de plantão que responde.
- [ ] Nenhum serviço com tráfego está sem dono ou com dono desfeito.
- [ ] O registro bate com a realidade: dono ativo, aceite de ownership, pessoas ainda no time.
- [ ] Serviços sem mudança há muito tempo foram verificados quanto a dono e vulnerabilidades de dependência.
- [ ] Bibliotecas comuns têm responsável, versão e canal de suporte.
- [ ] Mudanças de times fora do dono passam por revisão do dono.
- [ ] Transferências recentes tiveram aceite, documentação, período de acompanhamento e baixa do dono antigo.
- [ ] Contribuidores de baixa participação em componente crítico tiveram revisão reforçada.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Alerta dispara e ninguém sabe quem atende | Registro de donos integrado a alertas; dono obrigatório por serviço |
| Serviço estável não muda há anos e ninguém sabe quem o possui | Auditoria periódica de donos; atribuir ou descomissionar |
| Time desfeito deixa serviços para trás | Inventário de ownership como etapa obrigatória de dissolução de time |
| Dono antigo continua sendo procurado após transferência | Baixa formal do dono antigo; redirecionar contato e alertas |
| Mudança simples espera semanas por aprovação de outro time | Trocar ownership forte por fraco com portão; SLA de revisão |
| Código copiado de outro módulo para evitar a fila | Contribuição direta ao módulo de origem; propriedade fraca |
| Muitos integrantes pouco ativos alteram o mesmo componente | Reforçar revisão dessas mudanças e orientar a contribuição com um dono experiente |
| Biblioteca comum que todos editam e ninguém mantém | Designar time dono, contrato de contribuição e versionamento |
| Dono por pessoa e essa pessoa sai | Ownership por time; transferência de conhecimento planejada |
| Lista de donos longa que ninguém lê | Listas curtas por diretório e donos realmente ativos |
| Time com dezenas de serviços, vários sem atenção | Reduzir escopo, mover serviços para plataforma ou outro time |
| Propriedade temporária que vira permanente sem decisão | Prazo, critério de saída e decisão explícita de dono permanente |
| Dado com vários escritores sem dono | Dono único, contrato de dado, fluxo de correção |
| Ownership usado como poder de veto sobre quem quer contribuir | Dono como curador com política de contribuição e prazo de resposta |
| Sistema construído por projeto e entregue a ninguém | Estrutura orientada a produto com time de responsabilidade contínua |

## Exemplo agnóstico

Registro de donos (esquema neutro), no repositório e em catálogo:

```
# arquivo de donos de um diretório: herança aditiva (donos do pai se somam)
path: services/pagamentos/
owners:  [time-pagamentos]          # um time, não pessoas
contact: canal-pagamentos, plantao-pagamentos
approval_required_for: [contrato_api, esquema_dados]

path: services/pagamentos/relatorios/
owners:  [time-financeiro-dados]    # aditivo: aprova também time-pagamentos
```

Catálogo de responsabilidades:

```
servico: conciliacao
dono: time-pagamentos
nivel_ownership: fraco_com_portao   # forte | fraco_com_portao | coletivo
opera_de_ponta_a_ponta: sim
alertas: roteados_para(plantao-pagamentos)
dados_possuidos: [tabela_conciliacoes]
bibliotecas_possuidas: [lib-moeda]
ultima_verificacao: 2026-11-15
estado: ativo | dormente | orfao | em_transferencia | em_descomissionamento
```

Verificação periódica de órfãos (pseudocódigo):

```
para cada servico no catalogo:
    se servico.dono nao existe no diretorio_de_times: marcar orfao
    se servico.ultima_verificacao > 180 dias:        solicitar reconfirmacao
    se trafego(servico) > 0 e estado == orfao:       escalar para lideranca
    se trafego(servico) == 0 por 90 dias:            propor descomissionamento
```

Transferência de ownership entre times:

```
1. Dono atual abre pedido: servico, motivo, receptor proposto, prazo.
2. Receptor revisa estado: dívida técnica, incidentes, dependências, custo.
3. Pacote de transferência: documentação, runbook, alertas, mapa de consumidores,
   histórico de decisões, acessos, dados possuídos.
4. Período de acompanhamento: receptor opera com o antigo disponível (prazo fixo).
5. Critérios de aceite: receptor atende incidentes, faz uma mudança e um deploy sem ajuda.
6. Aceite formal registrado; atualizar registro de donos, alertas e contatos.
7. Baixa do dono antigo: remover acessos e rotas de alerta.
   Até o passo 6, a responsabilidade permanece com o dono antigo.
```

## Referências

**Livros**

- Titus Winters, Tom Manshreck, Hyrum Wright, *Software Engineering at Google*, cap. 9 (Code Review), seção sobre ownership — https://abseil.io/resources/swe-book/html/ch09.html — embasa: arquivos de donos por diretório com herança aditiva, donos como zeladores, listas pequenas, aprovação do dono, transferência na saída, baixo custo de criar dono para projeto novo.
- Sam Newman, *Building Microservices* (2ª ed.), capítulo de organização e padrões organizacionais (lido por meio das páginas de padrões do autor; capítulo em si não aberto: citado por conhecimento consolidado, e as regras estão confirmadas nas páginas abertas abaixo) — https://samnewman.io/patterns/organizational/orphaned-service/ — embasa: definição e causas de serviço órfão, estrutura por projeto versus produto.
- Matthew Skelton, Manuel Pais, *Team Topologies* (não aberto: citado por conhecimento consolidado, cap. sobre times alinhados ao fluxo; confirmado pelo resumo de Fowler abaixo) — https://martinfowler.com/bliki/TeamTopologies.html — embasa: time alinhado ao fluxo é dono de capacidade de negócio de ciclo de vida completo, carga cognitiva e plataforma.

**Artigos/papers**

- Bird, Nagappan, Murphy, Gall, Devanbu, *Don't Touch My Code! Examining the Effects of Ownership on Software Quality*, FSE 2011 — https://www.microsoft.com/en-us/research/?p=161465 — embasa: associação entre contribuidores de baixa participação e falhas pré e pós-lançamento. Resumo detalhado de correlações, definições e ressalvas: https://neverworkintheory.org/2011/09/05/dont-touch-my-code.html
- Greiler, Herzig, Czerwonka, *Code Ownership and Software Quality: A Replication Study* — https://www.microsoft.com/en-us/research/publication/code-ownership-and-software-quality-a-replication-study/ — embasa: confirmação do efeito em quatro produtos, nível de arquivo e diretório, e menção à replicação em código aberto que levantou dúvidas.

**Blogs**

- Martin Fowler, *Code Ownership*, bliki — https://martinfowler.com/bliki/CodeOwnership.html — embasa: modelos forte, fraco e coletivo, filas e cópia de código no modelo forte, ausência de evidência empírica na fonte.
- Sam Newman, padrões *Temporary Service Ownership* e *Roving Custodian* — https://samnewman.io/patterns/organizational/temporary-service-ownership/ e https://samnewman.io/patterns/organizational/roving-custodian/ — embasa: tratamento de código sem dono, custos e necessidade de registro.

**Sites/guias de referência**

- Martin Fowler, *Team Topologies*, bliki — https://martinfowler.com/bliki/TeamTopologies.html — embasa: ciclo de vida completo, produto de longa vida e papel da plataforma.
