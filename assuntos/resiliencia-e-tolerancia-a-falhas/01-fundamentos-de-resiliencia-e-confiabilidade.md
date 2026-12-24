---
assunto: resiliencia-e-tolerancia-a-falhas
topico: fundamentos-de-resiliencia-e-confiabilidade
resumo: Vocabulário (defeito, erro, falha), atributos (confiabilidade, disponibilidade, robustez, resiliência), aritmética de disponibilidade e princípios de projeto que assumem a falha como estado normal.
quando_ler: ao definir uma meta de disponibilidade, ao dimensionar dependências críticas, ao decidir entre evitar falhas e recuperar-se mais rápido, ou antes de estudar qualquer padrão de resiliência.
relacionados: [resiliencia-e-tolerancia-a-falhas/02-modos-de-falha-em-sistemas-distribuidos, resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos, resiliencia-e-tolerancia-a-falhas/13-degradacao-graciosa-e-fallbacks, resiliencia-e-tolerancia-a-falhas/15-redundancia-e-dominios-de-falha, resiliencia-e-tolerancia-a-falhas/17-recuperacao-rapida-e-software-crash-only, resiliencia-e-tolerancia-a-falhas/19-recuperacao-de-desastre-rto-e-rpo, resiliencia-e-tolerancia-a-falhas/21-analise-de-modos-de-falha-e-composicao-de-padroes, observabilidade-e-operacao, planejamento-e-requisitos]
---
# Fundamentos de resiliência e confiabilidade

## Conceitos

### Cadeia defeito, erro, falha

Três palavras distintas descrevem três momentos de um mesmo encadeamento causal.

| Termo | Definição | Onde mora | Exemplo neutro |
|---|---|---|---|
| **Defeito** (*fault*) | Causa presumida ou hipotética de um erro. Pode estar **dormente** (nunca exercitado) ou **ativo** (produziu erro). | Código, configuração, hardware, operador, ambiente | Laço que não trata lista vazia; disco com setor ruim; certificado que vai expirar |
| **Erro** (*error*) | Parte do **estado interno** do sistema que se desviou do estado correto. Pode ficar latente e nunca chegar à interface. | Memória, dados, fila, cache, réplica | Contador negativo; registro duplicado; réplica divergente |
| **Falha** (*failure*) | Desvio **observável externamente** do serviço correto, em relação à especificação. | Interface do componente | Requisição respondida com erro, resposta incorreta ou ausência de resposta |

Propriedades que importam no projeto:

- **A cadeia é recursiva.** A falha de um componente é um defeito para o componente que o consome. Um timeout no cliente é uma falha da dependência e um defeito do chamador. Por isso a mesma técnica se repete em cada camada.
- **Nem todo defeito vira erro e nem todo erro vira falha.** A tolerância a falhas atua nos dois degraus: impedir que o defeito ative, e **detectar e tratar o erro antes que ele alcance a interface**.
- **Falha é relativa à especificação.** Sem um critério de "serviço correto" (incluindo latência aceitável), não há como declarar falha. Resposta lenta demais é falha quando a especificação traz prazo.
- **Defeitos podem ser de projeto, operação, físicos ou humanos; transitórios, intermitentes ou permanentes.** A estratégia muda: transitório admite retentativa; permanente exige substituição ou reparo; de projeto exige remoção.

Quatro **meios** para obter dependabilidade (termo guarda-chuva do campo): **prevenção de defeitos** (processo, revisão, rigor), **tolerância a defeitos** (detecção de erro e recuperação), **remoção de defeitos** (teste, verificação) e **previsão de defeitos** (estimar presença e consequências). Este assunto trata sobretudo do segundo meio (tolerância) e, na análise de modos de falha, do quarto (previsão): aceitar que prevenção e remoção nunca são completas e projetar para o que sobra.

### Atributos

| Atributo | Pergunta que responde | Medida típica |
|---|---|---|
| **Confiabilidade** (*reliability*) | O serviço correto continua por quanto tempo sem interrupção? | MTTF; probabilidade de operar sem falha num intervalo |
| **Disponibilidade** (*availability*) | O serviço está pronto para uso quando solicitado? | Fração de tempo (ou de requisições) com serviço correto |
| **Manutenibilidade** | Quão rápido se repara e se modifica? | MTTR; esforço de mudança |
| **Segurança operacional** (*safety*) | A falha tem consequências catastróficas? | Taxa de eventos graves |
| **Integridade** | Há alteração indevida do estado? | Ausência de corrupção |

Confiabilidade e disponibilidade não são sinônimos. Um sistema que cai por 1 segundo toda hora tem disponibilidade alta (99,97%) e confiabilidade baixa. Um sistema que roda um ano e cai um dia inteiro tem confiabilidade alta em curto prazo e disponibilidade menor que a do primeiro (99,73%).

### Robustez e resiliência

| Propriedade | Definição operacional | Postura |
|---|---|---|
| **Robustez** | Continua correto diante de perturbações **previstas** no projeto (carga até X, entrada inválida, queda de uma instância). | Antecipar e blindar. Quebra quando o evento sai do envelope previsto. |
| **Resiliência** | Capacidade de **absorver, adaptar-se e recuperar-se** de perturbações, inclusive as **não previstas**, mantendo ou restaurando um nível aceitável de serviço. | Detectar cedo, degradar com controle, recuperar rápido, aprender. |

Consequência prática: robustez é propriedade do **artefato** (verificável por testes contra cenários conhecidos); resiliência é propriedade do **sistema sociotécnico** (artefato, automação, pessoas, processos) e só se demonstra por exercício e por incidentes reais. Um sistema pode ser robusto e frágil: blindado contra tudo que o time imaginou e sem saída para o resto.

### Aritmética de disponibilidade

**Definição.** Com ciclos de funcionamento e reparo:

```
disponibilidade  A = MTTF / (MTTF + MTTR)
indisponibilidade  U = 1 - A = MTTR / (MTTF + MTTR)   (≈ MTTR / MTTF quando MTTR << MTTF)
tempo_indisponivel_no_periodo ≈ numero_de_interrupcoes × duracao_media_percebida
```

MTTF é o inverso da frequência de interrupções; MTTR deve ser medido como o usuário o percebe, do início do mau funcionamento até o retorno ao normal (inclui detecção, mobilização, diagnóstico e mitigação, não só o conserto). MTBF = MTTF + MTTR; para sistemas reparáveis é usado de forma intercambiável com MTTF quando MTTR é pequeno.

**Orçamento em tempo por "noves"** (ano de 365 dias):

| Disponibilidade | Indisponibilidade/ano | /mês (30 d) | /semana |
|---|---|---|---|
| 99% | 3,65 dias | 7,2 h | 1,68 h |
| 99,9% | 8,76 h | 43,2 min | 10,1 min |
| 99,95% | 4,38 h | 21,6 min | 5,04 min |
| 99,99% | 52,6 min | 4,32 min | 1,01 min |
| 99,999% | 5,26 min | 25,9 s | 6,05 s |

Cada nove adicional reduz o orçamento de falha por um fator de 10. Para serviços com tráfego contínuo e distribuído, medir por **fração de requisições bem-sucedidas** numa janela é mais fiel que tempo de relógio, pois quase nunca todo o serviço está fora ao mesmo tempo.

**Dependências em série (todas críticas).** O serviço só funciona se todas funcionam. Com falhas independentes:

```
A_serie = A_proprio × A_dep1 × A_dep2 × ... × A_depN
```

Aproximação útil para valores altos: as indisponibilidades **somam** (U_total ≈ U_proprio + ΣU_dep). Exemplos:

- Cinco dependências críticas a 99,9% cada, mais o próprio serviço perfeito: 0,999^5 ≈ 99,50%. Teto de ~44 h de indisponibilidade/ano.
- O serviço próprio a 99,99% com cinco dependências críticas a 99,99%: ≈ 99,94%. Nenhuma das partes é pior que o alvo e o conjunto fica 6 vezes pior.
- Um serviço **nunca** é mais disponível que a interseção de suas dependências críticas.

**Regra do nove extra.** Para que as dependências críticas sejam ruído e não o fator dominante, cada uma precisa de aproximadamente um nove a mais que o alvo do serviço (alvo 99,99% implica dependências a 99,999%). A conta sai do orçamento: reserve uma parte (por exemplo, metade) para o próprio serviço e divida o restante pelas N dependências críticas únicas. Um nove a mais (1/10 do orçamento cada) só fecha essa conta com até 5 dependências; acima disso, exija mais que um nove ou reduza N. Não se multiplica um nove extra por nível de profundidade na árvore de dependências: contam-se as **dependências críticas únicas**, em qualquer profundidade, e uma dependência que aparece por vários caminhos conta uma vez.

**Componentes em paralelo (redundância ativa).** O serviço funciona se pelo menos uma de N réplicas funciona. Com falhas independentes:

```
A_paralelo = 1 - (1 - A)^N        # 2 de 99%  => 1 - 0,01^2 = 99,99%
                                  # 3 de 99%  => 99,9999%
```

Para exigir **k de N** (quórum ou capacidade mínima), usa-se a distribuição binomial: A = Σ_{i=k..N} C(N,i)·A^i·(1-A)^(N-i). Redundância "N+1" só vale se a capacidade restante suporta a carga quando uma unidade cai.

**Limites do modelo paralelo (críticos).**

1. **Falhas correlacionadas.** A fórmula supõe independência. Réplicas que compartilham defeito de software, configuração, energia, rede, dependência, mudança implantada ou carga comum falham juntas. A disponibilidade efetiva é limitada pelo **componente comum**, não pela fórmula. Dois nós iguais com o mesmo defeito de código contam como um só para esse defeito.
2. **O mecanismo de failover entra em série.** Detector, roteador e orquestrador que promovem a réplica são dependências críticas e podem falhar ou agir errado. Detalhes em [detecção de falhas e failover](./16-deteccao-de-falhas-e-failover.md).
3. **Cobertura.** Redundância só ajuda no que a réplica cobre; réplica de dados propaga corrupção e remoções lógicas. Ver [redundância e domínios de falha](./15-redundancia-e-dominios-de-falha.md).
4. **Redundância acrescenta complexidade** e a complexidade traz defeitos novos. Mais componentes nem sempre aumentam o resultado líquido.

**Parciais e fragmentos.** Se o serviço é dividido em S fragmentos independentes (fatias de clientes ou de dados) e a falha de um afeta só 1/S dos usuários, o impacto de cada interrupção é ponderado por 1/S. Reduzir o **escopo** da interrupção melhora a disponibilidade percebida tanto quanto reduzir a duração. Ver [arquitetura celular](./09-arquitetura-celular-e-reducao-do-raio-de-impacto.md).

### Três alavancas: frequência, escopo, duração

Indisponibilidade ≈ (nº de interrupções) × (fração de usuários afetada) × (duração percebida). Isso dá três alavancas independentes e permutáveis:

| Alavanca | Reduz | Técnicas |
|---|---|---|
| **Frequência** (↑MTTF) | Número de interrupções | Testes, revisão, implantação progressiva, limites de mudança, remoção de dependências críticas |
| **Escopo** | Parcela afetada | Fragmentação, isolamento por cliente ou região, bulkheads, degradação graciosa |
| **Duração** (↓MTTR) | Tempo percebido | Detecção rápida, rollback com um comando, automação de recuperação, capacidade de emergência, ensaio |

### Por que reduzir o MTTR costuma render mais

1. **Falhas não vão a zero.** Prevenção e remoção têm retorno decrescente: cada defeito residual custa mais para encontrar que o anterior, e mudanças (a maior fonte de interrupções, algo em torno de 70% segundo dados de operação de grande escala) continuam acontecendo. O MTTF cresce de forma cara e limitada.
2. **MTTR é uma meta alcançável por engenharia sobre causas conhecidas**: detectar, mitigar, reverter. Independe de saber a causa raiz de cada incidente futuro.
3. **A mitigação não exige diagnóstico completo.** Reverter a última mudança, desviar tráfego, reiniciar e adicionar capacidade restauram o serviço antes da causa estar entendida.
4. **Humanos são lentos e variáveis.** Automação que dispensa intervenção alcança disponibilidade maior que processo que depende de mãos; roteiros documentados reduzem o MTTR em cerca de três vezes em relação à improvisação (dado reportado por operadores de grande escala).
5. **A aritmética:** U ≈ MTTR/MTTF. Dobrar o MTTF e cortar o MTTR pela metade têm o mesmo efeito, mas cortar o MTTR de 60 min para 10 min costuma custar bem menos que sextuplicar o tempo entre falhas.
6. **Exceções:** quando a falha é **irreversível ou catastrófica** (perda de vida, perda definitiva de dados, ação externa que não se desfaz), o foco recai em evitar. Também quando o MTTR tem **piso físico** (reconstrução de grande volume de dados, propagação global) e o orçamento é menor que esse piso.

Se o orçamento de indisponibilidade é menor que um único incidente típico, nenhum esforço de MTTR basta: é necessário reduzir escopo e frequência, ou revisar a meta.

### Falha como estado normal

Em sistemas distribuídos com muitos componentes e dependências, a pergunta correta não é "se algo falhará" mas "quanto do sistema está falhando agora". Fatos que decorrem:

- **Qualquer chamada remota pode falhar em vários passos independentes** (requisição não entregue, entregue e não processada, processada e resposta perdida). Cliente, servidor e rede falham separadamente, e o **resultado pode ser desconhecido**: o timeout não informa se a operação ocorreu. Ver [modos de falha](./02-modos-de-falha-em-sistemas-distribuidos.md) e [idempotência](./06-idempotencia-conceito.md).
- **O sistema opera quase sempre parcialmente degradado.** Existem defeitos latentes em qualquer sistema complexo; eliminar todos é impraticável; as defesas em camadas e a adaptação humana mantêm o serviço funcionando apesar deles.
- **Acidentes exigem combinação de pequenas falhas.** Cada defeito isolado é insuficiente; o desastre surge quando se alinham. Por isso a resiliência é medida pela capacidade de **interromper o alinhamento** (isolamento, degradação) e não pela ausência de defeitos.
- **Não há causa raiz única.** A atribuição a uma causa simplifica a narrativa e ensina pouco: múltiplos fatores contribuintes interagem. Correções centradas em culpar indivíduos tendem a acrescentar complexidade e acoplamento.
- **Segurança é propriedade emergente do sistema**, criada continuamente por pessoas que adaptam o trabalho, não algo que se instala. Conhecimento de onde está a fronteira de desempenho aprende-se com experiência de falha.

### Metas realistas

Pontos de partida para escolher uma meta:

1. **100% é a meta errada para quase tudo.** Entre o usuário e o serviço há dispositivo, rede local, operadora e energia, coletivamente muito menos que 100% disponíveis. Diferenças menores que o ruído de fundo (taxa de erro típica de acesso entre 0,01% e 1%) são invisíveis ao usuário e não valem o custo.
2. **O custo cresce de forma não linear:** cada nove a mais pode custar ordens de grandeza a mais (redundância, capacidade ociosa, engenheiros). Compare com o valor de negócio do nove (receita×fração de tempo ganha).
3. **Exceções** (freio, marca-passo, controle de processo perigoso) tratam segurança operacional com disciplinas próprias, fora do escopo deste tópico.
4. **O teto vem das dependências.** Se as dependências críticas estão em 99,9%, prometer 99,99% sem mitigação é matematicamente inviável.
5. **A meta é uma decisão de produto**, negociada por fluxo crítico de usuário (não "o site no ar"), com custo, complexidade e operação apresentados. A definição formal de SLI, SLO e orçamento de erro está em [observabilidade e operação](../observabilidade-e-operacao/); o levantamento de atributos de qualidade e cenários está em [planejamento e requisitos](../planejamento-e-requisitos/).

## Regras

1. **DEVE** distinguir defeito, erro e falha em análises, requisitos e código de tratamento. Porque: tratamento difere por degrau (prevenir ativação, detectar e conter erro, mascarar falha); misturar os termos leva a corrigir sintomas.
2. **DEVE** definir "serviço correto" (incluindo prazo de resposta) para cada fluxo crítico antes de falar em disponibilidade. Porque: sem critério de correção não existe falha mensurável.
3. **DEVE** calcular o teto de disponibilidade a partir das dependências críticas únicas antes de prometer uma meta. Porque: o serviço não supera a interseção de suas dependências críticas.
4. **DEVE** tratar cada dependência crítica como consumidora do orçamento de indisponibilidade: separar a parte do próprio serviço (por exemplo, metade), dividir o restante por N e exigir de cada dependência essa cota, ou mitigar (até 5 dependências, equivale a cerca de um nove a mais que o alvo). Porque: dependências somam indisponibilidade e dominam o resultado.
5. **DEVE** mitigar toda dependência que não atinge o nível exigido (cache de capacidade, falhar aberto quando seguro, degradação graciosa, desacoplamento por fila) ou revisar a meta publicada. Porque: o descompasso será corrigido por um incidente se não for corrigido por projeto.
6. **DEVE** tratar a falha como evento normal em todo código que atravessa rede, disco ou processo: assumir que qualquer chamada falha, tem prazo e pode ter resultado desconhecido. Porque: em escala, falhas parciais ocorrem continuamente.
7. **DEVE** medir MTTR de ponta a ponta como o usuário percebe (detecção + mobilização + diagnóstico + mitigação). Porque: otimizar só a fase de conserto ignora a maior parte do tempo perdido.
8. **DEVE** priorizar mecanismos de mitigação que independam do diagnóstico (rollback, desvio de tráfego, reinício, capacidade de emergência). Porque: restauram serviço antes de entender a causa.
9. **DEVERIA** distribuir o esforço entre as três alavancas (frequência, escopo, duração) e escolher a mais barata para o orçamento, em vez de buscar apenas mais tempo entre falhas. Porque: MTTR e escopo costumam render mais por unidade de esforço.
10. **DEVERIA** classificar os componentes em críticos e degradáveis e investir resiliência proporcional à criticidade. Porque: superprojetar o não crítico desperdiça orçamento e adiciona complexidade.
11. **DEVERIA** reduzir o número de dependências críticas e de componentes no caminho crítico antes de acrescentar redundância. Porque: cada componente é um ponto de falha; remover é mais seguro que duplicar.
12. **DEVERIA** automatizar a recuperação e dispensar intervenção humana para falhas conhecidas, mantendo roteiros testados para o restante. Porque: humanos adicionam atraso e variância ao MTTR.
13. **DEVERIA** verificar a independência antes de contar redundância em paralelo (código, configuração, energia, rede, implantação, dependência comum). Porque: falha correlacionada anula o ganho calculado.
14. **DEVERIA** ensaiar falhas e recuperação em ambiente real ou próximo do real, em vez de confiar apenas em testes contra cenários previstos. Porque: resiliência só se demonstra por exercício; ver [chaos engineering](./20-chaos-engineering.md).
15. **EVITAR** metas de 100% ou "sempre no ar". Porque: custo desproporcional, benefício invisível ao usuário e incentivo contra mudanças.
16. **EVITAR** somar nove extra por nível de profundidade na árvore de dependências. Porque: conta-se cada dependência crítica única uma vez, independentemente do nível.
17. **EVITAR** atribuir incidentes a "erro humano" ou a uma causa raiz única como conclusão final. Porque: oculta fatores sistêmicos e leva a correções que adicionam acoplamento.
18. **EVITAR** tratar redundância como substituto de isolamento, observabilidade e teste de recuperação. Porque: réplicas propagam o mesmo defeito, e o failover é ele próprio uma dependência.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Orçamento anual é menor que 2-3 incidentes típicos | Reduzir escopo (fragmentação, isolamento) e frequência (implantação progressiva); revisar meta | Concentrar esforço em reduzir MTTR |
| Falha é reversível e mitigável sem diagnóstico (mudança, capacidade, instância ruim) | Investir em detecção rápida, rollback de um passo, automação | Investir em prevenção e verificação formal antes da liberação |
| Dependência crítica com disponibilidade abaixo do necessário | Mitigar (cache de capacidade, degradação, desacoplamento assíncrono) ou renegociar meta | Aceitar a dependência como está |
| Componente crítico de caminho único | Adicionar redundância independente e testar o failover | Se é degradável, manter simples e isolar |
| Redundância ativa entre réplicas | Garantir domínios de falha distintos e implantação escalonada | Não contar a redundância no cálculo |
| Consequência da falha é irreversível ou perigosa | Prevenir e contar com camadas independentes de proteção | Priorizar recuperação rápida |
| Meta pedida acima do teto das dependências | Mostrar o cálculo ao dono do produto e oferecer opções de custo | Seguir com a meta se a conta fecha |
| Escolher entre meta de tempo ou de requisições | Requisições bem-sucedidas em janela, para serviços contínuos e fragmentados | Tempo de relógio para serviços com janela de uso bem definida |

> Nota (posição minoritária): a aritmética por MTBF/MTTR supõe falhas independentes e distribuição estável. Parte da literatura de engenharia de resiliência sustenta que a probabilidade média descreve mal sistemas complexos, nos quais a segurança emerge da adaptação contínua das pessoas, e que métricas de médias escondem a variabilidade. Adote a aritmética para dimensionar e comparar opções, e a visão sociotécnica para decidir o que ensaiar, observar e aprender.

> Nota (posição minoritária): alguns autores preferem medir indisponibilidade por impacto ponderado (usuários e fluxos afetados) em vez de tempo. É a mesma conta com escopo explícito: use-a quando o serviço é fragmentado.

## Checklist

**Ao planejar**

- [ ] Os fluxos críticos de usuário estão listados, com definição de serviço correto (incluindo latência)?
- [ ] A meta de disponibilidade por fluxo foi negociada com o dono do produto, com custo e complexidade explícitos?
- [ ] As dependências críticas únicas foram listadas (incluindo transitivas) e contadas uma vez cada?
- [ ] O teto de disponibilidade foi calculado a partir delas e é compatível com a meta?
- [ ] Cada dependência abaixo do nove extra tem mitigação ou a meta foi revisada?
- [ ] O orçamento de indisponibilidade foi decomposto em frequência × escopo × duração e as alavancas escolhidas?
- [ ] O MTTR-alvo é compatível com o orçamento (detecção + mobilização + mitigação)?
- [ ] Componentes foram classificados em críticos e degradáveis?
- [ ] A independência das réplicas foi verificada (código, configuração, rede, energia, implantação)?
- [ ] O que acontece com cada dependência indisponível está definido (falhar fechado, aberto, degradar)?

**Ao revisar**

- [ ] Nenhuma chamada remota assume sucesso: há prazo, tratamento de resultado desconhecido e política de retentativa?
- [ ] O failover, o detector e o balanceador foram tratados como dependências críticas no cálculo?
- [ ] Existe mitigação sem diagnóstico (rollback, desvio, reinício, capacidade) para os incidentes mais prováveis?
- [ ] O MTTR é medido de ponta a ponta e acompanhado?
- [ ] Os incidentes passados foram analisados como combinação de fatores, sem parar em "erro humano"?
- [ ] Há ensaio periódico de falha e recuperação, não só teste de cenário previsto?
- [ ] A complexidade adicionada por redundância foi justificada contra o ganho calculado?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Meta "100%" ou "nunca pode cair" | Meta por fluxo com nove justificado e orçamento de erro negociado |
| Meta 99,99% com cinco dependências críticas a 99,9% | Calcular o teto; mitigar as dependências ou revisar a meta |
| Contar redundância em paralelo com réplicas que compartilham defeito, configuração, implantação ou dependência | Isolar domínios de falha e implantar de forma escalonada; contar o componente comum em série |
| Toda a energia em evitar falhas; nenhum plano de recuperação testado | Distribuir entre frequência, escopo e duração; ensaiar recuperação |
| MTTR medido só como "tempo de conserto" | Medir da primeira degradação percebida até o retorno ao normal |
| Recuperação que depende de diagnosticar a causa | Mitigações genéricas (reversão, desvio, reinício) acionáveis antes do diagnóstico |
| Cada dependência tratada como confiável "porque o fornecedor garante" | Orçar a dependência no teto e prever o comportamento sem ela |
| Pós-incidente que termina em "erro humano" ou "causa raiz: X" | Mapear fatores contribuintes e condições do sistema; corrigir o ambiente |
| Duplicar componentes sem simplificar o caminho crítico | Remover dependências e componentes antes de duplicar |
| Failover automático nunca exercitado | Exercitar periodicamente, em condições reais |
| Fração de requisições com sucesso medida na média global, escondendo fragmento quase indisponível | Medir por fragmento ou cliente e ponderar impacto |
| Teste só do caminho feliz e de cenários previstos | Injeção de falha, combinações e ensaios de recuperação |

## Exemplo agnóstico

Cálculo de viabilidade de uma meta de 99,99% para um serviço com cinco dependências críticas únicas e cinco fragmentos independentes:

```
alvo                      = 99,99%                          -> orcamento_ano = 0,01% × 525.600 min ≈ 53 min
dependencias_criticas     = 5, cada uma prometendo 99,999%  -> orcamento_dependencias = 5 × 0,001% × 525.600 ≈ 26 min
orcamento_proprio         = 53 - 26 = 27 min

interrupcoes_esperadas_no_ano:
    1 total (impacto 100%)  + 3 parciais (1 fragmento = 20% cada)
    impacto_agregado        = 1 × 1,0 + 3 × 0,2 = 1,6

tempo_maximo_de_recuperacao_por_interrupcao = 27 / 1,6 ≈ 17 min
    - deteccao e alerta             :  2 min
    - mobilizacao do responsavel    :  5 min
    - mitigacao efetiva (restante)  : 10 min

conclusao: se mitigar em 10 min e inviavel, escolher outra alavanca:
    - fragmentar mais (1 fragmento = 10%)     -> impacto_agregado = 1,3 -> 20 min disponiveis
    - reduzir frequencia (implantacao progressiva, revisao de mudanca)
    - mitigar uma dependencia (cache de capacidade) -> libera orcamento para o proprio servico
    - ou revisar a meta para 99,95%
```

Pseudocódigo de verificação de teto (série e paralelo):

```
funcao teto_serie(a_proprio, deps):          # deps = disponibilidades das dependencias criticas unicas
    retorne a_proprio × produto(deps)

funcao paralelo(a, n):                       # n replicas realmente independentes
    retorne 1 - (1 - a)^n

funcao viavel(meta, a_proprio, deps):
    retorne teto_serie(a_proprio, deps) >= meta

teto_serie(0,99995, [0,99999]*5) = 0,99995 × 0,99995 ≈ 0,99990  # cabe no limite: orcamento proprio de ~26 min/ano
teto_serie(0,9999, [0,99999]*5)  = 0,9999 × 0,99995 ≈ 0,99985   # nao cabe: o proprio servico ja consome o orcamento inteiro
teto_serie(0,9999, [0,999]*5)    = 0,9999 × 0,99501 ≈ 0,99491   # nao cabe: mitigar ou revisar a meta
```

Esqueleto de chamada que assume a falha como normal:

```
funcao chamar_dependencia(req, prazo):
    se circuito_aberto(dep) ou sem_orcamento_de_prazo(prazo):
        retorne resposta_degradada(req)        # cache, valor padrao ou omissao do recurso opcional
    resultado = executar(req, timeout = min(prazo_restante, limite_da_dep))
    se resultado == DESCONHECIDO:
        retorne reconciliar_ou_reenviar_idempotente(req)
    se resultado.erro:
        retorne resposta_degradada(req)
    retorne resultado
```

Os padrões usados no esqueleto (prazo, retentativa, disjuntor, degradação) são tratados em [timeouts e propagação de prazos](./04-timeouts-e-propagacao-de-prazos.md), [retentativas](./05-retentativas-backoff-e-jitter.md), [circuit breaker](./07-circuit-breaker.md) e [degradação graciosa](./13-degradacao-graciosa-e-fallbacks.md).

## Referências

**Livros**

- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering: How Google Runs Production Systems*, caps. "Introduction" e "Embracing Risk" — https://sre.google/sre-book/introduction/ e https://sre.google/sre-book/embracing-risk/ — embasa: MTTF/MTTR como determinantes da confiabilidade; automação e roteiros reduzem o MTTR; 100% como meta errada; custo não linear de cada nove; disponibilidade por requisições; mudança como fonte dominante de interrupções (~70%); orçamento de erro como decisão de produto.
- Nygard, *Release It! Design and Deploy Production-Ready Software*, 2ª ed., parte "Create Stability" — https://pragprog.com/titles/mnee2/release-it-second-edition/ — embasa: catálogo de antipadrões de estabilidade e falhas em cascata como tema central; padrões de estabilidade (timeouts, bulkheads, fail-fast, load shedding) citados no sumário. Só a página da editora foi aberta; o conteúdo dos capítulos é citado por conhecimento consolidado (não aberto: citado por conhecimento consolidado, caps. 3 e 4), e as regras aqui derivadas dele coincidem com as demais fontes abertas.

**Artigos/papers**

- Treynor, Dahlin, Rau, Beyer, "The Calculus of Service Availability", ACM Queue, 2017 — https://sre.google/static/pdf/calculus_of.pdf (cópia oficial do PDF, aberta via https://static.googleusercontent.com/media/sre.google/en//static/pdf/calculus_of.pdf) — embasa: A = MTTF/(MTTF+MTTR); regra do nove extra; contagem de dependências críticas únicas (1/N); as três alavancas (frequência, escopo, duração); exemplo numérico de 99,99%; capacidade de cache e degradação como mitigação.
- Cook, "How Complex Systems Fail" — https://how.complexsystems.fail/ — embasa: operação permanentemente degradada, defeitos latentes, ausência de causa raiz única, viés retrospectivo, segurança como propriedade sistêmica e adaptação humana.
- Avizienis, Laprie, Randell, Landwehr, "Basic Concepts and Taxonomy of Dependable and Secure Computing", IEEE TDSC, 2004 — https://drum.lib.umd.edu/handle/1903/6459?show=full (registro com resumo; texto integral não acessível nas cópias testadas) — embasa: atributos da dependabilidade e os quatro meios (prevenção, tolerância, remoção e previsão de defeitos); as definições de defeito, erro e falha, com defeito dormante ou ativo e a recursividade da cadeia, seguem o conhecimento consolidado do artigo e coincidem com o resumo aberto.

**Blogs**

- Amazon Builders' Library, "Challenges with distributed systems" — https://builder.aws.com/content/3F08f7GPFiZMCgXD8gny6OjxR0Z/challenges-with-distributed-systems (redirecionamento de https://aws.amazon.com/builders-library/challenges-with-distributed-systems/) — embasa: falhas independentes de cliente, servidor e rede; resultado desconhecido de chamadas remotas; bugs latentes que se propagam pela rede; testar combinações de falhas; saúde por correção e não só por velocidade.

**Sites/guias de referência**

- Azure Architecture Center / Well-Architected, "Reliability design principles" — https://learn.microsoft.com/en-us/azure/well-architected/reliability/principles — embasa: projetar para requisitos de negócio por fluxo crítico, distinguir caminho crítico de componentes degradáveis, redundância em camadas, projetar para recuperação, autocura, simular falhas, simplicidade.
