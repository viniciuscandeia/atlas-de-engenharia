---
assunto: resiliencia-e-tolerancia-a-falhas
topico: chaos-engineering
resumo: Verificar experimentalmente a resiliência injetando falhas controladas, com hipótese de estado estável, raio de impacto limitado e condições de aborto.
quando_ler: ao planejar a verificação da resiliência de um sistema já construído, ao desenhar um experimento de injeção de falhas ou um exercício planejado (game day), ou ao decidir se e quando experimentar em produção
relacionados: [resiliencia-e-tolerancia-a-falhas/01-fundamentos-de-resiliencia-e-confiabilidade, resiliencia-e-tolerancia-a-falhas/02-modos-de-falha-em-sistemas-distribuidos, resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/07-circuit-breaker, resiliencia-e-tolerancia-a-falhas/09-arquitetura-celular-e-reducao-do-raio-de-impacto, resiliencia-e-tolerancia-a-falhas/15-redundancia-e-dominios-de-falha, resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover, resiliencia-e-tolerancia-a-falhas/19-recuperacao-de-desastre-rto-e-rpo, resiliencia-e-tolerancia-a-falhas/21-analise-de-modos-de-falha-e-composicao-de-padroes, testes-e-qualidade, observabilidade-e-operacao]
---
# Chaos engineering e injeção de falhas

## Conceitos

**Definição.** Chaos engineering é a disciplina de executar experimentos controlados sobre um sistema para ganhar confiança de que ele suporta condições turbulentas reais. Ela trata a incerteza sistêmica de sistemas distribuídos: componentes individualmente saudáveis interagem e produzem falhas que nenhum teste de componente previu (configurações de contingência erradas, tempestades de retentativas, dependências sobrecarregadas, falhas em cascata a partir de um ponto único). Os padrões de resiliência (timeouts, retentativas, disjuntores, isolamento, redundância, failover) são hipóteses de projeto; o caos é o método que as confronta com a realidade.

**Experimento, não teste.** Um teste de falha comum verifica uma afirmação conhecida e binária ("se a instância X cair, o failover ocorre") em ambiente controlado, com resultado esperado e critério de aprovação fixo. Um experimento de caos é uma investigação sobre o comportamento observável do sistema inteiro: parte de uma hipótese sobre uma saída mensurável, compara um grupo de controle com um grupo experimental sob tráfego real e procura **refutar** a hipótese. Descobre o que não se sabe, inclusive o que ninguém pensou em escrever como caso de teste. Os dois se complementam: testes de resiliência validam comportamento esperado conhecido; experimentos exploram "desconhecidos conhecidos" (coisas que se sabe existir, mas não se entende por completo) e "desconhecidos desconhecidos".

**Ciclo (método científico).**

1. Definir o **estado estável**: uma saída mensurável que indica comportamento normal (vazão, taxa de erro, percentis de latência, métricas de negócio como pedidos concluídos por minuto), não atributos internos. Verifica-se que o sistema funciona, não como funciona.
2. Formular a **hipótese**: o estado estável se mantém tanto no grupo de controle quanto no experimental.
3. **Variar eventos do mundo real**: injetar falhas que imitam o que acontece (parada de instância, latência, erro, partição de rede, esgotamento de recurso, perda de zona ou região, resposta malformada, pico de tráfego).
4. **Tentar refutar** a hipótese procurando diferença de estado estável entre os grupos.
5. Se houver diferença, é uma fraqueza a corrigir; depois da correção, **repetir** o experimento. Se a hipótese se confirma, o experimento vira teste de regressão automatizado.

Quanto mais difícil perturbar o estado estável, maior a confiança.

**Cinco princípios avançados.** (1) Hipótese baseada em comportamento de estado estável. (2) Variar eventos do mundo real, priorizados por impacto potencial ou frequência estimada. (3) Executar em produção, porque o padrão real de tráfego é difícil de reproduzir e amostrar tráfego real é a forma confiável de capturar o caminho das requisições. (4) Automatizar para rodar continuamente, pois experimento manual é trabalhoso e insustentável. (5) Minimizar o raio de impacto: admite-se impacto negativo curto, mas o engenheiro de caos é responsável por mantê-lo mínimo e contido.

**Tipos de falha injetada.**

| Classe | Exemplos genéricos |
|---|---|
| Recurso de computação | encerramento de instância, de contêiner ou de nó; reinício; esgotamento de CPU, memória, disco, descritores |
| Rede | latência adicional, perda de pacotes, partição, falha de resolução de nomes, bloqueio de acesso a dependência externa por segundos a horas |
| Aplicação | erro ou exceção injetada em chamada, resposta lenta ou malformada, esgotamento de pool de conexões |
| Dependência | indisponibilidade, limitação de taxa (throttling), failover forçado de banco, expiração de credencial ou certificado |
| Infraestrutura em larga escala | perda de zona de disponibilidade, perda de região, falha de plano de controle |
| Carga | pico de tráfego, evento de escalonamento |
| Relógio e estado | deriva de relógio, dado corrompido ou atrasado |

**Injeção de falhas guiada por linhagem (LDFI).** Alternativa à injeção aleatória: parte de um resultado correto, rastreia a linhagem (tudo que precisou acontecer para produzi-lo) e raciocina de trás para frente sobre quais combinações de falhas poderiam eliminar todos os caminhos que sustentam o resultado. Cada combinação candidata vira um experimento concreto. Reduz drasticamente o número de execuções frente à injeção aleatória (ordem de grandeza, segundo o paper) e, quando não há candidatos restantes, mostra ausência de contraexemplo apenas dentro do modelo de falhas e da profundidade de execução escolhidos. É útil para priorizar quais combinações de falhas testar em sistemas com muitos caminhos redundantes.

**Exercícios planejados (game days).** Simulam um evento excepcional para validar sistema, processos e resposta da equipe: as pessoas executam de fato as ações que executariam no incidente (detecção, comunicação, escalonamento, mitigação). Combinam injeção de falhas com ensaio humano. Exercícios de recuperação de desastre ficam em [19-recuperacao-de-desastre-rto-e-rpo](./19-recuperacao-de-desastre-rto-e-rpo.md).

**Fora do escopo.** Estratégia geral de testes e testes em produção: [testes-e-qualidade](../testes-e-qualidade/). Testes de carga e desempenho: [escalabilidade-e-performance](../escalabilidade-e-performance/) e [testes-e-qualidade](../testes-e-qualidade/). Métricas, tracing e alertas para observar o experimento: [observabilidade-e-operacao](../observabilidade-e-operacao/). Recuperação de desastre: [19-recuperacao-de-desastre-rto-e-rpo](./19-recuperacao-de-desastre-rto-e-rpo.md).

## Regras

1. **DEVE** definir o estado estável com métricas de saída observáveis pelo cliente (taxa de sucesso, percentil de latência, vazão, métrica de negócio) antes de injetar qualquer falha. Porque: sem linha de base mensurável não há como afirmar que a hipótese se manteve ou foi refutada.
2. **DEVE** validar que o sistema está saudável antes do experimento. Porque: experimento sobre sistema já degradado não distingue o efeito da falha injetada do ruído preexistente.
3. **DEVE** escrever a hipótese explicitamente: "se {falha específica} ocorrer, o sistema {mitigação esperada} e manterá {métrica e limite}", incluindo prazos esperados de recuperação e de disparo de alertas. Porque: hipótese vaga não é refutável e esconde a mitigação que está sendo verificada.
4. **DEVE** executar apenas experimentos que o sistema deveria tolerar. Se já se sabe que vai falhar, corrigir antes. Porque: experimento sobre sistema sabidamente quebrado não gera informação nova e só causa dano.
5. **DEVE** limitar o raio de impacto: menor fração de tráfego, de instâncias ou de usuários que ainda produza sinal, começando pequena e ampliando por etapas. Porque: o objetivo é aprender, não causar incidente.
6. **DEVE** definir condições de aborto antes de iniciar: limites nas métricas de estado estável, nas métricas do componente alvo e em um monitor sintético que represente o usuário, com interrupção automática ao ultrapassar. Porque: o tempo de reação humano costuma ser maior que o de propagação do dano.
7. **DEVE** ter mecanismo de reversão testado e restaurar o sistema ao estado conhecido ao final, mesmo quando o experimento falha. Porque: faltas injetadas podem deixar o sistema em estado inesperado que a auto-recuperação não corrige.
8. **DEVE** avisar as partes interessadas (operação, confiabilidade, suporte) sobre janela, escopo e comportamento esperado, e dar a elas canal para sinalizar efeitos adversos. Porque: sem aviso, o experimento é confundido com incidente real e dispara resposta errada.
9. **DEVE** usar grupo de controle e grupo experimental comparáveis, recebendo tráfego equivalente na mesma janela. Porque: comparar com o passado confunde o efeito da falha com variações de carga.
10. **DEVE** registrar e persistir resultados (hipótese, horário, condições, métricas, observações, ações derivadas). Porque: permite analisar tendências, reproduzir e provar a melhoria.
11. **DEVE** tratar experimentos como código versionado, revisado e mantido junto do sistema. Porque: experimento que não evolui com o sistema apodrece.
12. **DEVE** transformar cada experimento cuja hipótese se confirmou em regressão automatizada, executada no pipeline de entrega e também fora dos deploys. Porque: a resiliência se degrada a cada mudança e só execução contínua a mantém verificada.
13. **DEVE** tratar cada refutação como achado com responsável, correção, e reexecução do mesmo experimento para provar a correção. Porque: achado sem fechamento não aumenta confiança.
14. **DEVERIA** priorizar falhas por frequência e impacto, usando análises pós-incidente, dependências críticas e a análise de modos de falha ([21-analise-de-modos-de-falha-e-composicao-de-padroes](./21-analise-de-modos-de-falha-e-composicao-de-padroes.md)). Porque: o orçamento de experimentação é finito e as falhas mais prováveis e danosas devem vir primeiro.
15. **DEVERIA** progredir por ambientes: primeiro um ambiente não produtivo o mais parecido possível com produção, para validar que os limites de aborto disparam e que a observabilidade captura a falha; depois produção fora do pico; depois sob carga real. Porque: reduz o risco de descobrir um defeito do próprio experimento com clientes.
16. **DEVERIA** executar em produção, com controle e experimento em implantações paralelas (canário) recebendo amostra do tráfego real, quando o raio de impacto puder ser limitado. Porque: tráfego, dados e configuração reais não são reproduzíveis fora de produção. Se tráfego real for arriscado demais, usar tráfego sintético sobre a infraestrutura de produção.
17. **DEVERIA** verificar também que os alertas disparam e que as pessoas são notificadas dentro do prazo esperado. Porque: a detecção faz parte da resiliência.
18. **DEVERIA** realizar exercícios planejados periódicos que incluam as pessoas e os procedimentos, não só as máquinas. Porque: falhas de processo (runbook desatualizado, acesso ausente, escalonamento confuso) só aparecem com humanos na execução.
19. **DEVERIA** registrar a semente aleatória ou a sequência de ações em injeções aleatórias. Porque: sem isso a falha encontrada não é reproduzível nem a correção verificável.
20. **EVITAR** ferramentas ad hoc que não conhecem o estado do sistema, não emitem logs e não oferecem reversão e condição de aborto. Porque: injeção sem rastreio e sem freio é incidente provocado.
21. **EVITAR** iniciar a prática sem observabilidade mínima e sem resiliência básica já projetada (redundância, timeouts, retentativas limitadas). Porque: sem observar não se mede a hipótese, e sem mitigações a resposta é sabida de antemão.
22. **EVITAR** injetar falha cujo efeito não possa ser contido nem revertido, ou que afete dados de forma irreversível (corrupção, exclusão), sem salvaguardas específicas. Porque: raio de impacto que não se contém invalida o princípio central.
23. **EVITAR** tratar o caos como atividade pontual ou campanha de auditoria. Porque: o valor está na repetição contínua e na incorporação ao ciclo de desenvolvimento.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O sistema não tem métricas de saída confiáveis nem alertas | Construir antes a observabilidade ([observabilidade-e-operacao](../observabilidade-e-operacao/)); não iniciar experimentos | Prosseguir para a próxima linha |
| O sistema não tem redundância nem mitigações (timeouts, retentativas, failover) e já se sabe que falha | Corrigir o projeto primeiro ([15-redundancia-e-dominios-de-falha](./15-redundancia-e-dominios-de-falha.md), [07-circuit-breaker](./07-circuit-breaker.md)) | Experimentar para descobrir o que ainda não se sabe |
| Primeira vez que a falha é injetada | Ambiente não produtivo realista, com tráfego sintético ou replicado; validar aborto e observabilidade | Reexecutar em produção com raio pequeno |
| Raio de impacto é contenível e há aborto automático e reversão testados | Experimentar em produção com controle e experimento em paralelo, fora do pico no início | Manter em ambiente não produtivo ou usar tráfego sintético em infraestrutura de produção |
| Tráfego real tem risco inaceitável (ex.: transações financeiras irreversíveis, dados regulados) | Tráfego sintético em produção, ou ambiente pré-produtivo fiel | Tráfego real amostrado |
| Há várias falhas candidatas | Priorizar por frequência × impacto; começar por perda de instância, latência e erro em dependência crítica | Seguir a ordem da análise de modos de falha |
| Espaço de combinações de falhas é grande, sistema com muitos caminhos redundantes | Considerar injeção guiada por linhagem para gerar só combinações capazes de violar o resultado | Injeção aleatória com semente registrada |
| O objetivo é validar procedimentos humanos e comunicação | Exercício planejado (game day) com roteiro, observadores e papéis | Experimento automatizado |
| Hipótese confirmada | Automatizar como regressão contínua e ampliar o raio ou a gravidade gradualmente | Registrar achado, corrigir, reexecutar |
| Falha em larga escala (zona, região) | Exercício planejado, com aviso amplo, janela definida e reversão ensaiada ([18-arquitetura-multi-regiao](./18-arquitetura-multi-regiao.md)) | Simular por perda de subconjunto de componentes da zona |
| Experimento atinge limite de aborto | Interromper, reverter, registrar como achado | Continuar até o fim planejado |

> Nota (posição minoritária): a posição dominante (princípios formais) defende produção como destino. Fontes de práticas de nuvem recomendam, na prática, começar em ambiente não produtivo e usar produção sob canário; as duas posições convergem: produção é o objetivo, a progressão é a rota. Há quem advogue injeção aleatória contínua e simples (instância aleatória encerrada durante o expediente) como forma de impor projeto resiliente por cultura; a posição dominante prefere experimentos com hipótese e controle, reservando aleatoriedade para descobrir combinações, com semente registrada para reprodução.

## Checklist

**Ao planejar**

- [ ] Observabilidade de saída (taxa de sucesso, latência, vazão, métrica de negócio) existe e foi confirmada como confiável.
- [ ] Mitigações de resiliência relevantes estão projetadas; sabe-se o comportamento esperado do sistema.
- [ ] Estado estável definido numericamente, com sistema saudável na linha de base.
- [ ] Hipótese escrita no formato falha → mitigação → métrica e limite, com prazos de recuperação e de alerta.
- [ ] Falha escolhida por prioridade (frequência, impacto, pós-incidentes, dependências críticas).
- [ ] Raio de impacto definido (fração de tráfego, instâncias, usuários, duração) e o menor possível.
- [ ] Condições de aborto automáticas em métricas de estado estável, do componente alvo e monitor sintético.
- [ ] Reversão testada; sistema pode voltar ao estado conhecido.
- [ ] Ambiente escolhido pela progressão (não produtivo → produção fora do pico → produção sob carga).
- [ ] Controle e experimento comparáveis definidos.
- [ ] Partes interessadas avisadas, com canal para sinalizar efeitos adversos.
- [ ] Local e forma de registro dos resultados definidos.

**Ao revisar**

- [ ] A hipótese era refutável e as métricas capturaram a diferença entre controle e experimento?
- [ ] Os limites de aborto dispararam como esperado (ou foram validados em ambiente não produtivo)?
- [ ] Os alertas dispararam no prazo e as pessoas certas foram notificadas?
- [ ] O sistema voltou ao estado conhecido ao final?
- [ ] Cada refutação virou item com responsável e prazo, e foi reexecutada após a correção?
- [ ] Experimentos confirmados foram automatizados e entraram no pipeline e em execução periódica?
- [ ] Resultados foram persistidos, com condições e dados para análise de tendência?
- [ ] O experimento ficou versionado como código e atualizado com o sistema?
- [ ] A próxima falha da fila de prioridades foi escolhida com base nos achados?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Projeta-se resiliência, mas nunca se verifica o sistema inteiro sob falha | Introduzir experimentos por prioridade e automatizar regressões |
| "Derrubar um servidor para ver o que acontece" sem hipótese nem métrica | Escrever estado estável e hipótese antes de agir |
| Experimento sem condição de aborto nem reversão | Adicionar limites automáticos e reversão antes de executar |
| Experimentar em sistema sabidamente quebrado | Corrigir o defeito conhecido; caos serve para o desconhecido |
| Nunca experimentar sob carga e condições reais | Progressão até produção com canário ou tráfego sintético |
| Experimentos são scripts soltos, sem versionamento nem manutenção | Tratar experimentos como código, no repositório e no pipeline |
| Executa-se apenas em campanhas anuais ou só em game days | Automatizar execução contínua e manter game days para o fator humano |
| Escolha de falhas por curiosidade ou intuição, ignorando incidentes passados | Priorizar por frequência e impacto, usando pós-incidentes |
| Estado estável definido por métricas internas (CPU, filas) em vez de saída | Usar métricas visíveis ao cliente e de negócio; internas apenas como diagnóstico |
| Equipes de suporte e operação são surpreendidas pelo experimento | Comunicar janela, escopo e comportamento esperado |
| Resultados não registrados ou achados sem dono | Registrar sempre; abrir item rastreável e reexecutar após a correção |
| Experimento deixa o sistema degradado ao final | Reversão ensaiada, verificação do estado final e playbook de restauração |
| Injeção aleatória não reproduzível | Registrar semente ou sequência de ações |
| Garantia afirmada após "nada quebrar" em uma rodada | Declarar o modelo de falhas e a profundidade cobertos; limites do que foi provado |

## Exemplo agnóstico

Descrição de experimento versionada (pseudocódigo declarativo), com hipótese, raio de impacto e aborto:

```
experimento "perda-de-20-por-cento-das-instancias-do-servico-de-pedidos":
  estado_estavel:
    metricas:
      taxa_sucesso_pedidos:    >= 99.0 %      # janela de 1 min
      latencia_p99_criar_pedido: <= 100 ms
      pedidos_concluidos_por_min: >= 0.95 * linha_de_base
    pre_condicao: sistema saudavel por 15 min (sem alertas ativos)

  hipotese: >
    Se 20 % das instancias do servico de pedidos forem encerradas,
    o balanceador remove-as pelas verificacoes de saude, o orquestrador
    repoe a capacidade em ate 5 min e o estado estavel se mantem;
    o alerta de capacidade dispara em ate 3 min.

  escopo:
    ambiente: producao                # antes: pre_producao com tráfego replicado
    janela: fora_do_pico
    raio: grupo_experimental = 5 % do trafego; grupo_controle = 5 % equivalente
    duracao_max: 15 min

  falha:
    tipo: encerrar_instancias
    alvo: 20 % das instancias do grupo_experimental
    seed: 4172                        # para reproduzir a selecao

  abortar_se:                         # avaliado a cada 10 s, qualquer uma
    - taxa_sucesso_pedidos (global) < 98.5 %
    - latencia_p99_criar_pedido (global) > 250 ms
    - monitor_sintetico_do_usuario falhando 3 vezes seguidas
    - taxa_erro_do_componente_alvo > limite_de_seguranca
  ao_abortar_ou_terminar:
    - restaurar capacidade ao estado anterior
    - registrar resultado em repositorio_de_resultados

  comunicacao: avisar operacao e suporte, canal_de_aborto = "chat-incidentes"

executar(experimento):
  assert estado_estavel.pre_condicao
  linha_base = medir(controle, experimento, 10 min)
  injetar(falha)
  enquanto relogio < duracao_max:
    se qualquer(abortar_se): abortar(); marcar("refutada"); sair
    comparar(controle, experimento)        # diferenca significativa => refutada
  reverter(falha)
  verificar(estado_estavel em ambos os grupos)
  resultado = "confirmada" se sem diferenca e prazos de recuperacao e alerta cumpridos
  registrar(resultado, metricas, observacoes)
  se resultado == "confirmada": promover_a_regressao_automatica()
  senao: abrir_item_de_correcao(responsavel, prazo); reexecutar_apos_correcao()
```

Progressão sugerida para a mesma falha: (1) ambiente não produtivo realista, validando aborto e observabilidade; (2) produção fora do pico com raio pequeno; (3) raio maior ou gravidade maior (50 % das instâncias, depois perda de zona em exercício planejado); (4) execução contínua no pipeline.

## Referências

**Livros**

- Beyer et al. (org.), *Site Reliability Engineering*, cap. 17 "Testing for Reliability" — https://sre.google/sre-book/testing-reliability/ — embasa: testes em produção, de configuração, de estresse e canário; testes estatísticos e de caos aleatório com semente ou sequência registrada para reprodução; sondas em produção.
- Casey Rosenthal e Nora Jones, *Chaos Engineering: System Resiliency in Practice*, cap. 3 "Overview of Principles" (páginas do livro na editora retornaram acesso negado; título, capítulos e definição de princípios corroborados por resultado de busca e pelo site dos princípios) (não aberto: citado por conhecimento consolidado) — embasa: distinção entre experimento e teste, cinco princípios avançados, conceito de desconhecidos conhecidos e desconhecidos; a regra vem confirmada também pelo site dos princípios e pelo guia de confiabilidade abaixo.

**Artigos/papers**

- Basiri et al., *Chaos Engineering*, IEEE Software, 2016 — https://arxiv.org/abs/1702.05843 — embasa: definição da disciplina como experimentação para verificar a confiabilidade de sistemas distribuídos (lido apenas o resumo).
- Alvaro, Rosen, Hellerstein, *Lineage-driven Fault Injection*, SIGMOD 2015 — https://mwhittaker.github.io/papers/html/alvaro2015lineage.html (notas de leitura de terceiro, não o paper original) — embasa: raciocínio de trás para frente a partir do resultado correto, provenance, resolução por satisfatibilidade, garantia limitada ao modelo de falhas e à profundidade.

**Blogs**

- Adrian Colyer, *The Morning Paper*, "Lineage-driven Fault Injection" — https://blog.acolyer.org/2015/03/26/lineage-driven-fault-injection/ — embasa: ciclo de passos direto e reverso, comparação com injeção aleatória (ordem de grandeza menos execuções) e limites (linguagem, profundidade limitada, termination).

**Sites/guias de referência**

- Principles of Chaos Engineering — https://principlesofchaos.org/ — embasa: definição, processo experimental em quatro passos, cinco princípios avançados.
- AWS Well-Architected Framework, Reliability Pillar, REL12-BP04 "Test resiliency using chaos engineering" — https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_testing_resiliency_failure_injection_resiliency.html — embasa: anti-padrões, formato da hipótese, priorização por frequência e impacto, progressão de ambientes, canário com controle e experimento, condições de aborto, reversão, comunicação, registro de resultados, regressão no pipeline, game days.

> Não abertos (acesso negado): Netflix Tech Blog (Simian Army, ChAP), ACM Queue (Resilience Engineering: Learning to Embrace Failure), páginas do livro na editora. Conteúdo desses itens não foi usado como fonte.
