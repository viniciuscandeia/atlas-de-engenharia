---
assunto: entrega-continua
topico: metricas-e-melhoria-do-fluxo-de-entrega
resumo: "Como definir, coletar e usar métricas de vazão e instabilidade da entrega (tempo de espera de mudança, frequência de implantação, tempo de recuperação, taxa de falha, taxa de retrabalho), localizar gargalos por mapeamento do fluxo de valor e evitar usos que distorcem o comportamento."
quando_ler: "ao instrumentar o pipeline para medir a capacidade de entrega, ao investigar por que a mudança demora a chegar à produção, ou ao decidir como usar (ou não usar) métricas de entrega em metas e comparações."
relacionados: [entrega-continua/01-fundamentos-de-entrega-continua, entrega-continua/02-integracao-continua, entrega-continua/04-pipeline-de-implantacao, entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao, entrega-continua/12-rollback-e-roll-forward, entrega-continua/14-governanca-de-mudancas, entrega-continua/17-antipadroes-e-criterios-de-escolha-em-entrega, observabilidade-e-operacao, sociotecnico, produto-ux-e-processo, testes-e-qualidade]
---
# Métricas e melhoria do fluxo de entrega

## Conceitos

**Capacidade de entrega** é a habilidade de uma equipe de levar mudanças de código à produção de forma rápida e segura. Ela se descreve por cinco medidas, três de **vazão** e duas de **instabilidade**:

| Dimensão | Métrica | Pergunta que responde |
|---|---|---|
| Vazão | **Tempo de espera de mudança** (change lead time) | Quanto tempo uma mudança leva do commit até estar em produção? |
| Vazão | **Frequência de implantação** | Com que frequência o sistema recebe mudanças em produção? |
| Vazão | **Tempo de recuperação de implantação com falha** (failed deployment recovery time) | Quanto tempo leva para se recuperar de uma implantação que falhou e exigiu intervenção imediata? |
| Instabilidade | **Taxa de falha de mudança** (change fail rate) | Que fração das implantações exige intervenção imediata? |
| Instabilidade | **Taxa de retrabalho de implantação** (deployment rework rate) | Que fração das implantações não foi planejada e aconteceu por causa de incidente em produção? |

O modelo original tinha quatro medidas, com o tempo de restauração no lado da estabilidade. O modelo atual acrescentou o retrabalho e passou a recuperação para a vazão. Material antigo ainda cita "as quatro métricas".

**Definições operacionais (fixe-as por escrito antes de medir):**

- **Tempo de espera de mudança.** Intervalo entre o commit entrar no controle de versão (marca de entrada no tronco ou ramo de integração) e a mudança estar em execução em produção para usuários. Mede-se por mudança e agrega-se por mediana e percentis (p75, p90), nunca só por média. A versão original da pesquisa mede "tempo de espera de entrega" (implementar, testar, entregar) e deliberadamente exclui o tempo de design e priorização, porque o início do design é difuso e muito variável.
- **Frequência de implantação.** Contagem de implantações bem-sucedidas em produção por unidade de tempo, por aplicação ou serviço. É um **proxy de tamanho de lote**: lote é difícil de medir em software (não há estoque visível), e a frequência é fácil de medir e varia pouco. Cuidado: uma implantação que agrupa muitos commits infla o tempo de espera e deprime a frequência sem mudar o trabalho real.
- **Taxa de falha de mudança.** Implantações que degradam o serviço ou exigem correção imediata (rollback, correção emergencial, roll-forward, patch) dividido pelo total de implantações. Em termos de manufatura enxuta, é o equivalente ao "percentual completo e correto" do processo de entrega: um indicador de qualidade do processo.
- **Tempo de recuperação.** Tempo entre a detecção da implantação defeituosa (ou o início do impacto, escolha uma e mantenha) e a restauração do serviço. A pesquisa original o tratava como "tempo médio de restauração" e o usava como proxy de confiabilidade: sistemas complexos falham, então a pergunta útil é quão rápido se recupera, não quanto tempo se passa entre falhas. A formulação atual restringe o escopo a falhas **causadas por implantação** para separá-lo de incidentes de infraestrutura.

- **Taxa de retrabalho.** Implantações não planejadas, feitas por causa de incidente em produção, dividido pelo total de implantações. A taxa de falha conta a implantação que causou o problema; o retrabalho conta as que vieram para consertá-lo.

A taxa de falha, a de retrabalho e o tempo de recuperação dependem da definição de "falha" e "incidente". Sem uma definição única e escrita, os números não são comparáveis nem entre períodos.

**Indicadores internos do pipeline** (diagnósticos, não métricas de capacidade): tempo de build/execução do pipeline, taxa de sucesso do pipeline (execuções verdes sobre o total, separando falhas legítimas de teste de falhas de infraestrutura e testes instáveis), tempo de fila de espera por agente de execução, tempo de feedback do primeiro sinal de falha. Explicam **por que** o tempo de espera está alto; não substituem as cinco métricas.

**Mapeamento do fluxo de valor.** Técnica enxuta que desenha as etapas entre dois marcos (trabalho "pronto para começar" e "pronto em produção") e atribui a cada etapa três números:

- **Tempo de espera (lead time, LT):** da aceitação do trabalho pelo dono da etapa até a entrega à etapa seguinte, incluindo toda a fila e a espera.
- **Tempo de processamento (process time, PT):** tempo que uma pessoa levaria para executar a etapa sem interrupção (tempo que agrega valor).
- **Percentual completo e correto (%C/A):** fração das vezes em que a etapa entrega trabalho que não exige retrabalho nem devolução pela etapa seguinte.

Gargalo de **velocidade** é a etapa com maior diferença entre LT e PT (tempo perdido em espera). Gargalo de **qualidade** é a etapa com %C/A baixo (esforço perdido refazendo). O %C/A composto é o produto dos %C/A das etapas: seis etapas com 75% cada deixam passar limpo só cerca de 18% do trabalho. A razão PT/LT total é a eficiência de fluxo; valores baixos são normais e indicam espera, não preguiça.

**Relação entre velocidade e estabilidade.** A pesquisa que originou as métricas encontrou que, para a maioria das equipes, as medidas (quatro, na época) se movem juntas: quem implanta mais rápido e com mais frequência também falha menos e recupera mais depressa. O mecanismo é o **tamanho de lote**: mudanças pequenas são mais fáceis de testar, revisar, entender, reverter e diagnosticar; a prática que as torna possíveis (integração frequente, testes automatizados, implantação automatizada, desacoplamento entre implantação e liberação) reduz ao mesmo tempo o ciclo e o risco. Portanto velocidade e estabilidade **não são uma troca** a ser equilibrada por freios (comitês, janelas longas, lotes grandes); lotes grandes e aprovações pesadas pioram as duas.

**Propriedades do uso correto:**

- Escopo: **uma aplicação ou serviço por vez**. Misturar sistemas de naturezas diferentes produz médias sem significado.
- Resultado, não produção: medir desfechos globais (a mudança chegou à produção e funcionou), não atividade (commits, linhas, tarefas fechadas).
- Indicador defasado para prática de entrega, indicador antecedente para resultados organizacionais e bem-estar das pessoas: serve para acompanhar a **mudança ao longo do tempo** e escolher onde investir.

## Regras

1. **DEVE** fixar por escrito as definições de início e fim de cada métrica (qual evento marca o commit, qual evento marca "em produção", o que conta como falha, quando o tempo de recuperação começa e termina) antes de coletar dados. Porque: definições ambíguas tornam séries históricas e comparações inválidas.
2. **DEVE** medir as cinco métricas (vazão e instabilidade) em conjunto. Porque: uma só é facilmente otimizada à custa das outras (implantar mais sem atenção à falha, ou falhar menos implantando pouco).
3. **DEVE** medir por aplicação ou serviço, não por organização. Porque: sistemas com arquiteturas, riscos e ciclos distintos tornam a média agregada enganosa.
4. **DEVE** coletar a partir de eventos do pipeline e do controle de versão (commit, build, aprovação, implantação, incidente), e não de preenchimento manual. Porque: dado manual é tardio, enviesado e caro; dado de evento é contínuo e auditável.
5. **DEVE** associar cada implantação ao conjunto de commits que ela contém (identificador de versão ou artefato propagado ao registro de implantação). Porque: sem esse vínculo não se calcula tempo de espera por mudança.
6. **DEVE** registrar o resultado de cada implantação (sucesso, revertida, corrigida adiante, causou incidente) como evento ligado ao identificador da implantação. Porque: é a única fonte confiável da taxa de falha e do tempo de recuperação.
7. **DEVE** reportar tempo de espera e tempo de recuperação por mediana e percentis, com a distribuição visível. Porque: as distribuições têm cauda longa; a média é dominada por poucos casos extremos.
8. **DEVE** usar as métricas para entender o sistema e apoiar melhoria contínua, não como meta de desempenho, bônus ou ranking. Porque: quando a medida vira alvo, passa a ser manipulada (lei de Goodhart) e deixa de medir.
9. **DEVE** usar mapeamento do fluxo de valor para localizar o gargalo antes de investir em melhoria. Porque: otimizar uma etapa que não é a restrição não reduz o tempo total.
10. **DEVE** envolver os donos de cada etapa na construção do mapa e deixar cada equipe informar os dados das etapas que possui. Porque: ninguém conhece a espera real de uma etapa melhor que quem a executa, e mapa feito por terceiros gera resistência.
11. **DEVERIA** compartilhar as cinco métricas com desenvolvimento, operação e liberação como objetivo comum. Porque: métricas separadas por papel (vazão para desenvolvimento, instabilidade para operação) reproduzem o conflito que a entrega contínua quer eliminar.
12. **DEVERIA** combinar as métricas de entrega com pelo menos uma medida perceptiva (pesquisa curta com as pessoas) e uma medida de outra dimensão (colaboração, fluxo, satisfação). Porque: métricas de sistema não captam fricção nem esgotamento, e métricas em tensão dão visão mais verdadeira.
13. **DEVERIA** acompanhar indicadores internos do pipeline (tempo de build, tempo de fila, taxa de sucesso, taxa de testes instáveis) como diagnóstico e definir um orçamento de tempo de feedback. Porque: pipeline lento ou instável aumenta o tempo de espera e incentiva lotes maiores.
14. **DEVERIA** reduzir o tamanho do lote como primeira alavanca de melhoria. Porque: é a alavanca comum às cinco métricas; mudança menor passa mais rápido, falha menos e é mais fácil de recuperar.
15. **DEVERIA** repetir o mapeamento após cada mudança significativa e reavaliar o gargalo. Porque: removida uma restrição, a próxima aparece em outro ponto do mapa.
16. **DEVERIA** limitar o investimento em medição ao necessário para decidir. Porque: integrações elaboradas podem custar mais que o retorno; conversas e um levantamento rápido bastam para começar.
17. **EVITAR** usar as métricas como meta numérica de equipe ou indivíduo. Porque: incentiva gaming (fatiar implantações vazias, reclassificar falhas, não registrar incidentes).
18. **EVITAR** comparar equipes ou sistemas diferentes entre si. Porque: contexto, risco e arquitetura diferem; a comparação válida é da equipe consigo mesma ao longo do tempo.
19. **EVITAR** medir indivíduos com essas métricas ou com contagens de atividade (commits, revisões, tickets). Porque: entrega é resultado de equipe e sistema; métricas individuais punem trabalho colaborativo e são sujeitas a erros de dados.
20. **EVITAR** usar o setor regulado ou o tipo de produto como justificativa para não melhorar. Porque: a estabilidade e a velocidade melhoram juntas também em contextos regulados; o limite costuma ser processo, não regra.
21. **EVITAR** tratar métricas de pipeline (tempo de build, taxa de sucesso) como resultado final. Porque: pipeline rápido e verde com implantações que falham em produção não é capacidade de entrega.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Não há nenhuma medição de entrega | Comece por levantamento rápido e conversa com a equipe; depois automatize tempo de espera e frequência a partir de eventos do pipeline | Evolua a coleta existente |
| Definição de falha varia entre pessoas | Escreva a definição (rollback, correção emergencial, incidente atribuído à implantação) e aplique retroativamente | Mantenha a definição vigente |
| Tempo de espera é alto e não se sabe por quê | Mapeie o fluxo de valor entre "pronto para começar" e "em produção" e compare LT com PT por etapa | Use dados de eventos para decompor automaticamente |
| Etapa com grande LT−PT | Ataque a espera: fila, aprovação, entrega entre equipes, janela de implantação | Se %C/A baixo, ataque retrabalho e qualidade da etapa anterior |
| Etapa com %C/A baixo | Mova a verificação para antes (testes automatizados, revisão mais cedo) | Verifique se o %C/A veio de dados de etapa seguinte |
| Taxa de falha sobe após aumentar frequência | Reduza o tamanho do lote, reforce testes e verificação pós-implantação ([09](./09-entrega-progressiva-e-verificacao-pos-implantacao.md)) | Mantenha o ritmo |
| Tempo de recuperação alto | Invista em reversão rápida, desacoplamento de liberação e detecção ([12](./12-rollback-e-roll-forward.md)) | Reavalie escopo da medição |
| Liderança pede meta numérica por equipe | Proponha metas de melhoria de processo (remover uma espera, reduzir lote) e acompanhar a tendência | Se inevitável, use múltiplas métricas em tensão e nunca ligue a avaliação individual |
| Pediram comparação entre equipes | Compare cada equipe com o próprio histórico; use diferenças só para iniciar conversa e aprendizado | Documente as diferenças de contexto antes de qualquer ranking |
| Tempo de build é maior que o orçamento de feedback | Paralelize, cache de dependências, execute testes afetados primeiro, separe suítes rápida e lenta | Se estável, vigie apenas a tendência |
| Há dados detalhados de eventos | Calcule as métricas por mediana e percentis, por serviço | Estime com amostra manual e declare a imprecisão |

> Nota (posição minoritária): parte dos profissionais mede também o tempo desde a solicitação do cliente (tempo de espera total), por considerar o tempo de commit até produção uma visão estreita. A posição dominante na pesquisa de origem é medir a parte de entrega, por ser mais mensurável e menos variável; o tempo antes do commit (backlog, priorização) deve ser mapeado em separado quando suspeito de ser o gargalo.

> Nota (posição minoritária): a versão original usava "tempo médio de restauração" para todo incidente; a pesquisa mais recente separa recuperação de falha causada por implantação e acrescenta retrabalho. Adote a formulação mais recente quando o objetivo é diagnosticar a **entrega**, e a antiga quando o objetivo é confiabilidade geral (tema do assunto [observabilidade-e-operacao](../observabilidade-e-operacao/)).

## Checklist

**Ao planejar**

- [ ] Definição escrita de início e fim para cada métrica, por serviço.
- [ ] Definição escrita de "falha de mudança" e "incidente atribuído à implantação".
- [ ] Eventos necessários identificados: commit/merge, build, aprovação, início e fim de implantação, resultado, incidente, reversão.
- [ ] Identificador de versão propagado do commit até o registro de implantação.
- [ ] Armazenamento de eventos com carimbo de tempo confiável e fuso único.
- [ ] Decisão de agregação: mediana e percentis; janela de tempo; filtro por ambiente de produção.
- [ ] Acordo explícito, com equipes e gestores, de que as métricas não entram em avaliação individual nem em ranking.
- [ ] Pelo menos uma medida perceptiva e uma de outra dimensão planejadas.
- [ ] Mapeamento do fluxo de valor agendado (grupo pequeno, de 5 a 8 pessoas, cobrindo as equipes dependentes).

**Ao revisar**

- [ ] As cinco métricas aparecem juntas no mesmo painel, e período sem implantação aparece como "sem dado", não como zero.
- [ ] Quem lê o painel consegue ver a distribuição, não só a média.
- [ ] As implantações com falha estão todas registradas (reverter ou corrigir adiante gera evento).
- [ ] Etapas do mapa têm LT, PT e %C/A informados pelos próprios donos.
- [ ] O gargalo apontado foi confirmado com dados de eventos antes do investimento.
- [ ] Tendência, e não valor absoluto, orienta as conversas.
- [ ] Nenhuma meta, bônus ou comparação entre equipes usa essas métricas.
- [ ] Indicadores do pipeline (build, taxa de sucesso, testes instáveis) são tratados como diagnóstico.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Meta de "50 implantações por semana" para a equipe | Trocar por meta de melhoria de processo (reduzir lote, remover uma espera) e acompanhar tendência |
| Ranking público de equipes por frequência de implantação | Remover; comparar cada equipe consigo mesma |
| Frequência alta por implantações vazias, divididas ou reimplantações cosméticas | Contar somente implantações com mudança de comportamento ou código; revisar o que se conta |
| Taxa de falha cai porque incidentes deixam de ser classificados como falha de mudança | Auditar a classificação; exigir definição escrita e revisão por amostra |
| Média de tempo de espera dominada por uma mudança parada por semanas | Mediana, percentis e histograma; investigar caudas separadamente |
| Painel com só frequência e tempo de espera (instabilidade ausente) | Incluir tempo de recuperação, taxa de falha e taxa de retrabalho, no mesmo painel |
| Métricas por pessoa (commits, linhas, tickets) usadas em avaliação | Descartar; usar métricas de equipe e do sistema, com pesquisa perceptiva |
| Mapa de fluxo de valor feito por uma pessoa de fora, sem os donos das etapas | Refazer em grupo com representantes de cada equipe dependente |
| Mapa com dezenas de micro-etapas, sem destaque da restrição | Agregar etapas por dono e por entrega; focar nas maiores diferenças LT−PT e menores %C/A |
| Investimento só em acelerar o build quando a espera está em aprovação manual | Medir primeiro; atacar a etapa com maior LT−PT |
| Projeto de medição de meses antes de qualquer melhoria | Começar com levantamento rápido e dados já existentes; automatizar o que for decisivo |
| "Somos regulados, não podemos melhorar" | Mapear as esperas reais; separar exigência regulatória de hábito de processo |
| Operação responde por instabilidade e desenvolvimento por vazão, sem objetivo comum | Compartilhar as cinco métricas entre papéis |
| Taxa de sucesso do pipeline alta porque falhas instáveis são reexecutadas até passar | Medir taxa de sucesso na primeira execução e taxa de testes instáveis |
| Tempo de recuperação medido só a partir do registro manual do incidente | Medir a partir da detecção automática ou do início do impacto, conforme a definição escrita |

## Exemplo agnóstico

**Esquema neutro de eventos** (uma linha por evento, todos com carimbo de tempo e identificador de serviço):

```
evento_commit(servico, commit_id, t_commit)
evento_integracao(servico, commit_id, t_integrado)
evento_build(servico, build_id, commit_ids[], t_inicio, t_fim, resultado)
evento_aprovacao(servico, build_id, tipo, t_pedido, t_concedido)
evento_implantacao(servico, impl_id, build_id, ambiente, tipo, corrige_impl_id, t_inicio, t_fim, resultado)
    # tipo: mudanca (planejada), reversao ou correcao (não planejadas, por incidente)
evento_incidente(servico, incidente_id, impl_id_suspeita, t_inicio_impacto, t_deteccao, t_restauracao)
```

**Cálculo (pseudocódigo):**

```
P = implantacoes com ambiente = producao, na janela
M = as de P com tipo = mudanca

# novos(I): commits alcançáveis a partir do build de I e de nenhuma implantação concluída antes dela.
# Cada commit conta uma vez, na primeira implantação concluída que o contém.
para cada I em P com resultado = sucesso, por t_fim:
    para cada commit C em novos(I):
        espera[C] = I.t_fim - C.t_integrado          # mesmo início da definição escrita

frequencia = contar(M com resultado = sucesso) / tamanho(janela)

falhas = I em M onde existe incidente com impl_id_suspeita = I.impl_id
                 ou existe reversao/correcao com corrige_impl_id = I.impl_id
taxa_falha     = contar(falhas) / contar(M)                          # "sem dado" se M vazio
taxa_retrabalho = contar(P com tipo em {reversao, correcao}) / contar(P)   # "sem dado" se P vazio

recuperacao[F] = F.incidente.t_restauracao - F.incidente.t_deteccao    # fixar o início uma vez
                 # incidente ainda aberto: listar à parte, não omitir em silêncio

# Escolha deste exemplo: frequência e taxa de falha contam só mudanças planejadas, para que reversões
# não inflem uma nem diluam a outra. O guia de referência usa o total de implantações; fixe uma e mantenha.

reportar: mediana, p75, p90 de espera; frequencia; mediana e p90 de recuperacao; taxa_falha; taxa_retrabalho
agrupar por servico; nunca somar servicos de natureza diferente.
```

**Decomposição do tempo de espera por etapa** (a partir dos mesmos eventos):

```
etapas = [ commit→integrado (antes do início da métrica; diagnóstico à parte),
           integrado→build_inicio (fila),
           build_inicio→build_fim, build_fim→aprovacao_concedida,
           aprovacao_concedida→implantacao_inicio, implantacao_inicio→implantacao_fim ]

para cada etapa: tempo_mediano, p90
gargalo_velocidade = etapa com maior (tempo_mediano_etapa - tempo_de_trabalho_estimado_etapa)
gargalo_qualidade  = etapa com menor %C/A (fração de itens devolvidos ou refeitos)
```

**Tabela de mapa do fluxo de valor (exemplo ilustrativo; valores fictícios):**

| Etapa | Dono | LT | PT | %C/A |
|---|---|---|---|---|
| Revisão de código | Equipe de produto | 18 h | 1 h | 90% |
| Build e testes automatizados | Plataforma | 40 min | 35 min | 85% |
| Aprovação de mudança | Governança | 3 dias | 15 min | 95% |
| Janela de implantação | Operação | 2 dias | 30 min | 98% |
| Verificação em produção | Equipe de produto | 1 h | 40 min | 92% |

Leitura: LT total ≈ 5,8 dias; PT total = 3,0 h; eficiência de fluxo ≈ 2%. As maiores diferenças LT−PT estão na aprovação e na janela de implantação (espera, não trabalho). Melhorar o tempo de build não resolveria o problema. Ações: substituir aprovação síncrona por critérios automatizados verificados no pipeline ([14](./14-governanca-de-mudancas.md)) e permitir implantação a qualquer hora ([04](./04-pipeline-de-implantacao.md)). %C/A composto ≈ 0,90 × 0,85 × 0,95 × 0,98 × 0,92 ≈ 66%.

**Uso correto no ciclo de melhoria:**

```
1. Medir a linha de base das cinco métricas por serviço.
2. Mapear o fluxo de valor; escolher uma restrição.
3. Mudar uma coisa (por exemplo reduzir o lote ou remover uma espera).
4. Observar a tendência das cinco métricas por algumas semanas.
5. Se melhorou, manter; se uma piorou, investigar antes de continuar. Voltar ao passo 2.
```

Temas vizinhos: SLI, SLO e orçamento de erro em [observabilidade-e-operacao](../observabilidade-e-operacao/); experiência do desenvolvedor e organização de times em [sociotecnico](../sociotecnico/); métricas de produto em [produto-ux-e-processo](../produto-ux-e-processo/); cobertura e eficácia de testes em [testes-e-qualidade](../testes-e-qualidade/). Fundamentos e pipeline em [01](./01-fundamentos-de-entrega-continua.md), [02](./02-integracao-continua.md), [04](./04-pipeline-de-implantacao.md); falha, reversão e correção adiante em [12](./12-rollback-e-roll-forward.md); armadilhas gerais em [17](./17-antipadroes-e-criterios-de-escolha-em-entrega.md).

## Referências

**Livros**

- Nicole Forsgren, Jez Humble, Gene Kim, *Accelerate: The Science of Lean Software and DevOps*, cap. 2 (Measuring Performance) — (não aberto: citado por conhecimento consolidado; confirmado pela adaptação dos próprios autores e por resumo) — embasa: as quatro métricas, lead time, deployment frequency como proxy de tamanho de lote, tempo de restauração como proxy de confiabilidade, change fail rate como equivalente a percentual completo e correto. Confirmação aberta: https://itrevolution.com/articles/measure-software-delivery-performance-four-key-metrics/ e https://github.com/joelparkerhenderson/metrics/blob/master/examples/devops/accelerate_the_science_of_lean_software.md
- Gene Kim, Jez Humble, Patrick Debois, John Willis, *The DevOps Handbook*, 2ª ed. — https://itrevolution.com/product/the-devops-handbook-second-edition/ — embasa: apenas existência e escopo (página da editora sem conteúdo de métricas; não usada para regras).

**Artigos/papers**

- Nicole Forsgren, Margaret-Anne Storey, Chandra Maddila, Thomas Zimmermann, Brian Houck, Jenna Butler, "The SPACE of Developer Productivity", ACM Queue 19(1), 2021 — https://people.uncw.edu/vetterr/classes/csc550-spring2023/The%20SPACE%20of%20Developer%20Productivity.pdf (cópia hospedada por universidade; texto extraído de PDF) — embasa: usar várias métricas em pelo menos três dimensões, incluir medida perceptiva, métricas de atividade nunca isoladas nem para premiar ou punir, produtividade não é só desempenho individual.

**Blogs**

- IT Revolution, "Measure Software Delivery Performance with Four Key Metrics" (adaptação de *Accelerate*) — https://itrevolution.com/articles/measure-software-delivery-performance-four-key-metrics/ — embasa: definições, escolha do tempo de entrega em vez do de design, metas globais, ressalva de que a frequência pode enganar quando uma versão agrupa commits, necessidade de definição consistente de falha.
- Joel Parker Henderson, resumo de *Accelerate* — https://github.com/joelparkerhenderson/metrics/blob/master/examples/devops/accelerate_the_science_of_lean_software.md — embasa: resumo das quatro métricas.

**Sites/guias de referência**

- DORA, guia das métricas de entrega — https://dora.dev/guides/dora-metrics/ — embasa: modelo atual de cinco métricas (três de vazão, duas de instabilidade), definições, passagem do modelo de quatro para o de cinco, uso por aplicação, não usar como meta, múltiplas métricas, não comparar equipes, escopo de investimento em medição, relação entre velocidade e estabilidade, lote pequeno.
- DORA, capacidades — https://dora.dev/capabilities/ — embasa: lotes pequenos e entrega contínua como práticas ligadas às métricas; visibilidade do trabalho no fluxo de valor.
- DORA, pesquisa — https://dora.dev/research/ — embasa: aprovação pesada de mudança associada a pior desempenho; modelo como guia de melhoria contínua.
- AWS Prescriptive Guidance, "Creating a development value stream map" — https://docs.aws.amazon.com/prescriptive-guidance/latest/strategy-devops-value-stream-mapping/create-value-stream-map.html — embasa: passos do mapeamento, LT, PT, %C/A, gargalos de velocidade e qualidade, dados dos donos das etapas, grupo de 5 a 8 pessoas, %C/A composto.
