---
assunto: testes-e-qualidade
topico: antipadroes-e-criterios-de-escolha-em-testes
resumo: "Síntese para decidir quais técnicas de teste aplicar a quais riscos e contextos, como calibrar o investimento em qualidade e como reconhecer e corrigir antipadrões de estratégia."
quando_ler: "ao definir ou revisar a estratégia de testes de um sistema, ao decidir quanto testar em protótipo, produto em crescimento ou sistema crítico, ou quando a suíte existente deixou de gerar confiança"
relacionados: [testes-e-qualidade/01-fundamentos-de-testes-e-qualidade, testes-e-qualidade/03-estrategia-de-testes-piramide-e-trofeu, testes-e-qualidade/05-anatomia-de-testes-e-test-smells, testes-e-qualidade/07-dubles-de-teste, testes-e-qualidade/17-cobertura-e-metricas-de-eficacia-de-testes, testes-e-qualidade/19-testes-flaky, testes-e-qualidade/20-suite-de-testes-em-escala, testes-e-qualidade/22-testes-em-producao, testes-e-qualidade/25-gestao-de-defeitos-e-testes-de-regressao]
---
# Antipadrões e critérios de escolha em testes e qualidade

Este tópico é a síntese para decisão. Cada técnica é detalhada em tópico próprio: veja [fundamentos](./01-fundamentos-de-testes-e-qualidade.md), [níveis e escopos](./02-niveis-e-escopos-de-teste.md), [formas de portfólio](./03-estrategia-de-testes-piramide-e-trofeu.md) e os demais irmãos citados ao longo do texto. Aqui só se decide qual combinação aplicar, quanto investir e o que evitar. Calibragem do design de código ao contexto está em [design-de-codigo](../design-de-codigo/); trade-offs arquiteturais em [arquitetura-e-estilos](../arquitetura-e-estilos/); débito técnico fora do escopo de testes em [decisoes-e-documentacao](../decisoes-e-documentacao/).

## Conceitos

**Teste é um investimento com retorno em confiança.** Cada teste custa escrita, execução e manutenção, e rende detecção de defeitos, documentação de comportamento e liberdade para mudar o código. A estratégia consiste em maximizar confiança por unidade de custo, não em maximizar número de testes nem percentual de cobertura.

**Propriedades desejáveis de um teste** (modelo de referência para avaliar qualquer teste e qualquer portfólio): isolado, composável, determinístico, rápido, fácil de escrever, legível, comportamental (reage a mudança de comportamento), insensível à estrutura (não reage a refatoração), automatizado, específico (a falha aponta a causa), preditivo (se tudo passa, o código está apto para produção) e inspirador (passar gera confiança). Nenhum teste maximiza todas. O trade-off central é entre **rapidez** e **previsibilidade**: quanto mais próximo da produção, mais lento e mais caro. Escolher técnicas é escolher qual propriedade sacrificar em cada risco.

**Tamanho e escopo são eixos distintos.** Tamanho descreve o que o teste consome (um processo, sem I/O de rede ou disco; vários processos na mesma máquina; várias máquinas). Escopo descreve quanto código ele valida (estreito, intermediário, sistema inteiro). Um teste de escopo amplo pode ser pequeno se as dependências externas forem substituídas. O tamanho determina velocidade e determinismo; o escopo determina o que a falha significa.

**Portfólio de testes** é a distribuição de testes entre níveis. Formas conhecidas (pirâmide, troféu, favo, etc.) são heurísticas de proporção, não leis. A discussão entre elas é em grande parte uma disputa de definição: "unitário" pode significar teste com colaboradores reais (sociável) ou com colaboradores substituídos (solitário), e "integração" muitas vezes descreve o primeiro. Acorde as definições do time antes de debater proporções.

**Risco guia a escolha.** O risco é probabilidade de defeito multiplicada pelo custo do defeito em produção (dinheiro, dados, segurança, reputação, vidas) e pelo custo de detectá-lo tarde. A técnica certa é a mais barata que reduz o risco relevante a um nível aceitável.

**Qualidade é responsabilidade contínua do time que constrói**, não uma etapa final. Ver [gestão de defeitos](./25-gestao-de-defeitos-e-testes-de-regressao.md) e [testes em produção](./22-testes-em-producao.md) para os mecanismos complementares.

### Mapa de técnicas por risco

| Risco a mitigar | Técnica principal | Tópico |
|---|---|---|
| Lógica de negócio incorreta, regra com muitos ramos | Teste de unidade comportamental com projeto de casos (partições, limites, tabelas de decisão) | [04](./04-tecnicas-de-projeto-de-casos-de-teste.md), [05](./05-anatomia-de-testes-e-test-smells.md) |
| Propriedades que valem para vastos espaços de entrada (invariantes, serialização, ordenação) | Teste de propriedade | [15](./15-testes-de-propriedade.md) |
| Falha na fronteira com banco, fila, sistema de arquivos, serialização | Teste de integração estreito com dependência real ou fiel | [09](./09-testes-de-integracao.md), [14](./14-isolamento-hermeticidade-e-dependencias-externas.md) |
| Quebra de acordo entre serviços ou equipes | Teste de contrato | [10](./10-testes-de-contrato.md) |
| Jornada crítica de ponta a ponta (cadastro, pagamento) | Poucos testes ponta a ponta e de aceitação | [11](./11-testes-ponta-a-ponta-e-de-aceitacao.md) |
| Código legado sem testes que precisa mudar | Teste de caracterização e de aprovação, depois refatoração | [12](./12-testes-de-aprovacao-snapshot-e-caracterizacao.md), [06](./06-testabilidade.md) |
| Suíte que passa mas não detecta defeitos | Teste de mutação, revisão de asserções | [16](./16-testes-de-mutacao.md), [17](./17-cobertura-e-metricas-de-eficacia-de-testes.md) |
| Concorrência, replicação, mensagens fora de ordem | Testes de sistemas concorrentes e distribuídos | [18](./18-testes-de-sistemas-concorrentes-e-distribuidos.md) |
| Degradação sob carga, limites de capacidade | Teste de carga e desempenho | [21](./21-testes-de-carga.md) |
| Diferenças entre ambiente de teste e produção real | Testes em produção, liberação gradual, observabilidade | [22](./22-testes-em-producao.md) |
| Defeitos que ninguém previu, usabilidade, fluxos novos | Teste exploratório | [23](./23-testes-exploratorios-e-qualidade-manual.md) |
| Erros de projeto, segurança, legibilidade, risco que automação não vê | Code review | [24](./24-code-review.md) |
| Erros de tipo, formatação, uso incorreto de API | Análise estática e verificação de tipos (barata, sempre ligada) | [01](./01-fundamentos-de-testes-e-qualidade.md) |

## Regras

1. **DEVE** escolher técnicas a partir do mapa de riscos do sistema, não de um modelo de portfólio pronto. Porque: o mesmo percentual por nível protege mal sistemas com riscos diferentes (cálculo financeiro versus orquestração de integrações).
2. **DEVE** garantir, como mínimo para qualquer sistema que vai a produção: análise estática ligada no pipeline, testes de unidade sobre a lógica de decisão, ao menos um teste de integração por fronteira de persistência ou mensageria, e um teste ponta a ponta (ou smoke) da jornada mais valiosa. Porque: é a menor combinação que cobre erro de lógica, erro de fronteira e sistema que nem sobe.
3. **DEVE** testar comportamento observável pela interface pública, não detalhes de implementação. Porque: teste acoplado à estrutura quebra a cada refatoração e passa a punir a melhoria do código.
4. **DEVE** empurrar cada verificação para o nível mais baixo que a detecta. Quando um teste de nível alto encontra um defeito e nenhum teste de nível baixo falha, escreva o teste de nível baixo. Porque: feedback rápido e falha específica.
5. **DEVE** transformar todo defeito escapado em teste automatizado antes de corrigir (regressão). Porque: defeito já ocorrido é a evidência mais barata de risco real.
6. **DEVE** manter a suíte rápida e determinística; teste flaky tem prioridade de correção ou quarentena imediata. Porque: perto de 1% de execuções de teste falhando sem defeito a suíte já perde valor, e o efeito no estágio é muito maior, 1 − (1 − p)^N para N testes; ver [19](./19-testes-flaky.md).
7. **DEVE** tratar código de teste com o mesmo rigor do código de produção (revisão, nomes, remoção de duplicação). Porque: suíte ruim vira passivo.
8. **DEVERIA** usar proporção aproximada por quantidade de casos de 80% pequenos, 15% médios e 5% grandes como ponto de partida, e ajustar com base em onde os defeitos escapam e no custo de execução. Porque: é um bom prior; o ajuste vem de dados do próprio sistema.
9. **DEVERIA** reduzir dublês ao necessário: substituir apenas o que é lento, não determinístico, caro ou fora do controle (relógio, rede externa, cobrança, envio de e-mail) e preferir dependências reais ou fiéis no restante. Porque: dublê em excesso verifica o dublê, não o sistema; ver [07](./07-dubles-de-teste.md).
10. **DEVERIA** usar cobertura como ferramenta de descoberta (onde nada executa) e nunca como meta global imposta. Piso medido à parte para uma classe de código de alto risco é legítimo: o caso canônico é todo tratador de erro que protege dados ou recursos exercitado ao menos uma vez com falha injetada (ver [verificação dos caminhos de erro](../erros-e-validacao/22-verificacao-dos-caminhos-de-erro.md)). Porque: a medida global vira alvo e é atingida com testes sem asserção útil; ver [17](./17-cobertura-e-metricas-de-eficacia-de-testes.md).
11. **DEVERIA** cobrir também requisitos não funcionais que o negócio quer manter (desempenho, falhas e degradação, segurança, acessibilidade) com testes ou verificações automáticas. Porque: o que importa e não tem teste regride sem aviso.
12. **DEVERIA** combinar testes automatizados com exploração manual orientada a risco. Porque: automação confirma o que já se sabe; exploração encontra o que ninguém previu.
13. **EVITAR** perseguir percentual global de cobertura (inclusive 100%) como critério de aceite; o piso por classe de alto risco da regra 10 não entra aqui. Porque: leva a testar código trivial e detalhes internos.
14. **EVITAR** duplicar o mesmo caso em vários níveis. Porque: multiplica o custo de manutenção sem aumentar a confiança.
15. **EVITAR** ambiente de homologação compartilhado como único lugar de validação. Porque: é contendido, instável, divergente da produção e esconde a causa das falhas.
16. **EVITAR** concentrar a verificação de qualidade numa etapa final separada. Porque: defeito descoberto tarde custa mais e gera atrito entre quem constrói e quem verifica.
17. **EVITAR** remover testes que protegem comportamento real só por serem lentos; mova-os para etapas posteriores do pipeline ou para execução periódica. Porque: lentidão é problema de posicionamento, não de existência.

## Decisões

### Qual combinação mínima, por risco e contexto

| Se | Faça | Senão |
|---|---|---|
| Protótipo descartável, hipótese de produto ainda não validada | Verificação estática, poucos testes de unidade nas partes que vão sobreviver, um smoke da jornada principal, exploração manual; aceite perda de cobertura | Se o protótipo vai virar produto, reclasse como produto em crescimento antes da primeira entrega a usuários reais |
| Produto em crescimento (usuários reais, time em expansão, mudanças semanais) | Portfólio com base de unidade, integrações estreitas por fronteira, contratos entre equipes, poucos ponta a ponta nas jornadas de receita, regressão para todo defeito escapado, pipeline rápido | Se a velocidade de entrega cai por medo de mudar, aumente testes de caracterização nas áreas instáveis |
| Sistema crítico (dinheiro, saúde, segurança, infraestrutura) | Tudo do caso anterior, mais testes de propriedade nas invariantes, testes de mutação na lógica crítica, testes de concorrência e falha injetada, carga, revisão obrigatória, liberação gradual com monitoração | Se o custo de um defeito é irreversível, adicione verificação formal ou revisão independente |
| Sistema com muita lógica de domínio e pouca integração | Peso maior em testes de unidade comportamental, propriedade e mutação | Se a lógica está espalhada em camadas finas, trate-o como sistema de integração |
| Sistema que é majoritariamente cola entre serviços | Peso maior em testes de integração e de contrato; poucos testes de unidade (a lógica é fina) | Se há regra de negócio embutida, extraia-a e teste-a em unidade |
| Muitos serviços, vários times | Contratos dirigidos por consumidor, testes de componente por serviço, poucos ponta a ponta, observabilidade e testes em produção para o resto | Se o time é único e os serviços são poucos, ponta a ponta limitado ao essencial basta |
| Time pequeno (1 a 5 pessoas) | Menos camadas, automação máxima do que quebra com frequência, review entre pares, exploração antes de cada entrega | Se o time cresce, introduza contratos e padrões compartilhados de teste |
| Time grande ou muitos times no mesmo repositório | Seleção de testes por impacto, orçamento de falso vermelho por estágio, propriedade de teste por equipe; ver [20](./20-suite-de-testes-em-escala.md) | Se a suíte ainda roda em minutos, mantenha simples |
| Base legada com poucos testes que precisa mudar | Antes de tocar: teste de caracterização na área, depois mude; amplie a cada alteração | Se não há ponto de entrada testável, crie uma costura mínima e teste por ela |
| Dependência externa instável ou cobrada | Dublê fiel (simulador) mais teste de contrato contra a dependência real em frequência baixa | Se o provedor oferece ambiente de teste confiável, use-o em uma camada pequena |

### Como calibrar o investimento

| Se | Faça | Senão |
|---|---|---|
| Custo de um defeito em produção é baixo e reversível em minutos | Investir menos em teste pré-produção; reforçar detecção e reversão rápidas | Se o defeito é irreversível, investir mais antes de liberar |
| Defeitos escapam sempre da mesma região | Aumentar testes ali e rever o projeto da região | Se escapam em todo lugar, rever a estratégia, não os casos |
| A suíte demora mais que o ciclo de integração do time (minutos) | Particionar, paralelizar, mover testes largos para etapa posterior | Se já é rápida, não otimize |
| Bugs de regressão repetem | Regressão obrigatória por defeito e revisão das asserções | Se não repetem, mantenha o ritmo atual |
| Time evita refatorar por medo | Mais testes de caracterização e de comportamento | Se refatora com confiança, o nível atual basta |
| Muitos testes quebram em mudanças sem alteração de comportamento | Reduzir dublês, testar via interface pública, apagar testes de implementação | Se quebram só quando o comportamento muda, é saudável |

### Como priorizar a recuperação de uma base com pouca ou má cobertura

1. **Estabilizar a suíte existente.** Elimine ou coloque em quarentena testes flaky; sem sinal confiável, nada mais se mede.
2. **Colocar o mínimo no pipeline.** Análise estática, build e um smoke da jornada principal.
3. **Cobrir por risco, não por arquivo.** Ordene áreas por impacto de falha e frequência de mudança (histórico de defeitos e de commits). Comece pelas de maior valor.
4. **Cobrir onde se vai mudar.** Antes de qualquer alteração em código sem teste, escreva testes de caracterização do comportamento atual, mude e deixe o teste ficar. A cobertura cresce onde importa.
5. **Regressão de cada defeito novo.** Todo bug corrigido deixa um teste.
6. **Podar.** Remova testes que nunca falham, duplicam outro nível ou acoplam à implementação; a suíte menor e melhor vale mais que a grande e ignorada.
7. **Medir efeito, não volume.** Acompanhe defeitos escapados, tempo de pipeline, taxa de flakiness e tempo de recuperação, não o número de testes.

> Nota (posição minoritária): parte dos praticantes defende um portfólio com maioria de testes de integração (forma de troféu ou favo), com poucos de unidade, argumentando que integração dá o melhor equilíbrio entre confiança e custo. A posição dominante em guias de engenharia de larga escala ainda parte de maioria de testes pequenos, mas ambas convergem em: testar comportamento, reduzir dublês e medir por confiança. Adote a forma que sua realidade de ferramentas e fronteiras sustenta, e valide pelos sinais de saúde, não pelo desenho.

> Nota (posição minoritária): alguns autores sustentam que cobertura acima de cerca de 70% tem retorno decrescente e que 100% deve ser evitado; outros esperam faixas de 80% a 90% como consequência de bons testes. A divergência é de número, não de princípio: ambos rejeitam cobertura imposta como meta e aceitam cobertura baixa (abaixo de cerca de 50%) como sinal de alerta.

## Checklist

**Ao planejar**

- [ ] Os riscos do sistema estão listados (lógica, fronteiras, integração entre equipes, jornadas críticas, não funcionais) com impacto estimado.
- [ ] Cada risco tem ao menos uma técnica atribuída e um nível alvo.
- [ ] O estágio do produto (protótipo, crescimento, crítico) está explícito e o investimento foi calibrado a ele.
- [ ] O time concordou nas definições de "unitário", "integração" e "ponta a ponta".
- [ ] Há tamanho máximo, orçamento de tempo de execução e orçamento de falso vermelho por etapa do pipeline.
- [ ] Dependências externas têm estratégia definida (real, fiel, dublê, contrato).
- [ ] Existe caminho para exercitar o sistema sem ambiente compartilhado.
- [ ] A estratégia prevê como defeitos escapados viram testes.
- [ ] Requisitos não funcionais relevantes têm verificação automática.
- [ ] Está definido o que será verificado manualmente por exploração, e por quem.

**Ao revisar**

- [ ] Cada teste novo verifica comportamento observável e falharia se o comportamento quebrasse.
- [ ] Nenhum teste duplica caso já coberto em nível mais baixo.
- [ ] Dublês são usados apenas para o que é lento, não determinístico ou fora de controle.
- [ ] Nenhum teste lento ou flaky foi adicionado sem plano de correção.
- [ ] Os testes passam sozinhos, em qualquer ordem e em paralelo.
- [ ] Mudança de comportamento atualiza testes; refatoração pura não exige atualizar testes.
- [ ] A cobertura global é usada para achar lacunas, não para aprovar; os tratadores de erro têm piso próprio, medido à parte.
- [ ] Defeito corrigido veio com teste de regressão.
- [ ] A suíte recente foi avaliada por sinais de saúde (ver Antipadrões).

## Antipadrões

### Estratégia

| Sinal observável | Correção |
|---|---|
| **Portfólio invertido (cone de sorvete):** maioria dos testes é de interface ou ponta a ponta, quase nada de unidade ou integração; pipeline lento, falhas difíceis de diagnosticar | Para cada teste largo que pega defeito, criar o teste de nível baixo equivalente; só então reduzir os largos; tornar a lógica testável isoladamente (ver [06](./06-testabilidade.md)) |
| **Ampulheta:** muitos testes de unidade e muitos ponta a ponta, quase nenhum no meio; defeitos de integração só aparecem no fim | Introduzir testes de integração estreitos por fronteira; reduzir acoplamento que impede instanciar dependências reais |
| **Cobertura como meta:** número exigido em política, testes sem asserção ou que só executam código, getters e construtores testados "para bater" | Suspender a meta global; usar cobertura para localizar lacunas; manter só pisos por classe de alto risco; auditar asserções e aplicar mutação em amostra |
| **Mocks em excesso:** o teste repete a implementação via verificações de chamadas; refatoração quebra dezenas de testes; defeito de integração escapa com suíte verde | Testar via interface pública; trocar dublês por dependências reais ou fiéis; manter dublê só na fronteira externa |
| **Suíte lenta e ignorada:** pipeline demora o suficiente para o time fazer outra coisa; falhas são rerodadas até passar; passa-se a integrar sem esperar | Definir orçamento de tempo; paralelizar; mover testes largos para etapas posteriores; corrigir causa da lentidão; ver [20](./20-suite-de-testes-em-escala.md) |
| **Dependência de homologação compartilhada:** testes só rodam em ambiente comum; fila para usar; dados contaminados; "funciona em homologação, quebra em produção" | Ambiente efêmero por mudança ou por time; dependências simuladas com contrato; testes em produção com liberação gradual; ver [14](./14-isolamento-hermeticidade-e-dependencias-externas.md), [22](./22-testes-em-producao.md) |
| **Qualidade terceirizada a uma etapa final:** grupo separado verifica depois do desenvolvimento; defeitos voltam em lote; construtores não escrevem testes | Mover verificação para dentro do time; quem constrói escreve os testes; verificação final restrita a exploração e risco residual; ver [23](./23-testes-exploratorios-e-qualidade-manual.md) |
| **Testes que nunca falham:** sem asserção real, asserção trivialmente verdadeira, exceção engolida, teste desativado "temporariamente" | Aplicar mutação ou introduzir falha deliberada para ver o teste falhar; remover ou reescrever; proibir testes sem asserção |
| **Duplicação entre níveis:** o mesmo caso repetido em unidade, integração e ponta a ponta | Manter o caso no nível mais baixo suficiente; nível alto cobre só o que o baixo não alcança |
| **Teste de implementação:** teste de método privado, de ordem interna de chamadas, de estrutura | Reescrever pelo comportamento observável; apagar o que não protege comportamento |
| **Automatizar tudo, sem exploração:** nenhuma verificação manual; defeitos de usabilidade e de fluxo novo chegam ao usuário | Reservar exploração por risco antes de entregas relevantes; transformar achados em testes automáticos |
| **Estratégia fixa independente do estágio:** protótipo com cobertura de sistema crítico, ou sistema crítico com cobertura de protótipo | Reclassificar o estágio e recalibrar; ver tabela de decisões |
| **Teste dependente de ordem ou de estado compartilhado:** passam isolados e falham em conjunto | Dar a cada teste seus próprios dados e limpeza; ver [13](./13-dados-de-teste.md) |
| **Teste de código trivial:** testes de acessores e de código sem decisão | Remover; testar a regra que usa esses dados |

### Sinais de alerta de que a suíte deixou de gerar confiança

| Sinal observável | Correção |
|---|---|
| Time rerroda o pipeline "até passar" | Medir taxa de intermitência; quarentena e correção; ver [19](./19-testes-flaky.md) |
| Vermelho é ignorado ou desligado para entregar | Tornar o pipeline bloqueante e curto; corrigir ou remover o teste, nunca ignorar |
| Defeitos graves chegam a produção com suíte verde | Fazer análise por defeito: qual teste faltou e em que nível; adicionar regressão e rever o mapa de riscos |
| Medo de refatorar ou de mudar código | Adicionar testes de caracterização e de comportamento nas áreas temidas |
| Mudanças simples exigem editar muitos testes | Reduzir acoplamento à implementação e dublês; apagar duplicação |
| Falha de teste não aponta a causa | Aumentar especificidade: testes menores, uma razão para falhar |
| Tempo do pipeline cresce mais rápido que o código | Orçamento de tempo, seleção por impacto, mover testes largos |
| Cobertura alta e defeitos frequentes | Auditar asserções; mutação em amostra; rever o que a cobertura mede |
| Cobertura muito baixa (abaixo de cerca de 50%) | Plano de recuperação por risco (ver Decisões) |
| Testes são ignorados por serem difíceis de entender | Melhorar legibilidade e nomes; revisar como código de produção |
| Equipe não confia em ambiente de teste | Ambiente efêmero e hermético; ver [14](./14-isolamento-hermeticidade-e-dependencias-externas.md) |

## Exemplo agnóstico

Pseudocódigo de uma tabela de decisão de estratégia, preenchida para um sistema fictício de pagamentos de pequeno porte em estágio de crescimento. A ideia é registrar riscos, técnicas e orçamento em um artefato revisável.

```
estrategia_de_testes:
  sistema: servico_de_pagamentos
  estagio: crescimento
  criticidade: alta_em_dinheiro, media_em_disponibilidade
  time: 8 pessoas, 2 equipes

  riscos:
    - id: R1  descricao: calculo_de_taxas_incorreto          impacto: alto   frequencia_de_mudanca: media
    - id: R2  descricao: perda_ou_duplicacao_de_cobranca     impacto: alto   frequencia_de_mudanca: baixa
    - id: R3  descricao: quebra_de_contrato_com_cliente_api   impacto: alto   frequencia_de_mudanca: alta
    - id: R4  descricao: falha_na_persistencia_ou_migracao    impacto: alto   frequencia_de_mudanca: media
    - id: R5  descricao: degradacao_sob_pico_de_fim_de_mes    impacto: medio  frequencia_de_mudanca: baixa
    - id: R6  descricao: fluxo_de_checkout_quebrado           impacto: alto   frequencia_de_mudanca: media

  controles:
    R1: unidade_comportamental + propriedade (invariantes: soma_das_partes == total)  + mutacao_em_amostra
    R2: integracao_estreita (persistencia real, idempotencia) + teste_de_concorrencia + monitoracao_em_producao
    R3: contrato_dirigido_por_consumidor (bloqueia publicacao)
    R4: integracao_estreita com banco real efemero + ensaio_de_migracao
    R5: carga_semanal_em_ambiente_efemero + alerta_de_saturacao
    R6: 2 testes_ponta_a_ponta (cadastro e pagamento) + exploracao_antes_de_entrega

  orcamento:
    pipeline_por_commit: ate 10 minutos (unidade + integracao + contrato)
    etapa_posterior: ate 40 minutos (ponta_a_ponta + carga reduzida)
    falso_vermelho_por_commit: ate 1% das execucoes do estagio vermelhas sem defeito
      limite_por_teste: orcamento / N  (500 testes -> 0,002%; a 1% por teste so 0,7% das execucoes sairiam verdes)
      acao: quarentena no primeiro resultado divergente confirmado para o mesmo codigo

  regras_de_processo:
    - todo defeito escapado gera teste_de_regressao no nivel mais baixo possivel
    - cobertura usada apenas para listar arquivos de logica sem execucao; sem limiar global de aprovacao
    - piso a parte: todo tratador de erro que protege dinheiro ou dado duravel roda ao menos uma vez com falha injetada
    - duplas_de_dublê_somente_para: relogio, provedor_de_cartao_externo, envio_de_email

  revisao_trimestral:
    - taxa de defeitos escapados por area
    - tempo do pipeline e percentual de reexecucoes
    - testes que nao falharam em N meses -> candidatos a poda ou auditoria por mutacao
```

## Referências

**Livros**

- Titus Winters, Tom Manshreck, Hyrum Wright, *Software Engineering at Google*, cap. 11 "Testing Overview" (texto aberto pelos autores) — https://abseil.io/resources/swe-book/html/ch11.html — embasa: tamanho versus escopo, proporção de 80/15/5 como ponto de partida, antipadrões cone de sorvete e ampulheta, testes flaky e perda de valor perto de 1% (a fonte não define a unidade nem um limite por teste), cobertura como indicador e não meta, regra "se gostou, coloque um teste", testes frágeis e mocks.
- Vladimir Khorikov, *Unit Testing Principles, Practices, and Patterns* (página oficial da editora; sumário detalhado não aberto) — https://www.manning.com/books/unit-testing — embasa: avaliação de testes por critérios gerais, antipadrões de teste, teste frágil e falso positivo, comportamento observável versus detalhe de implementação, uso de testes de integração, remoção de testes inúteis.
- Michael Feathers, *Working Effectively with Legacy Code* (não aberto: citado por conhecimento consolidado, caps. sobre testes de caracterização e costuras) — embasa: regra de caracterizar antes de mudar código legado sem testes; confirmada pelo guia de pirâmide prática, que prescreve transformar bugs encontrados em testes automatizados (ver Blogs).
- Cem Kaner, James Bach, Bret Pettichord, *Lessons Learned in Software Testing* (não aberto: citado por conhecimento consolidado, caps. sobre estratégia de testes e testes exploratórios) — embasa: teste orientado a risco e complemento exploratório; confirmado pelo guia de pirâmide prática, que recomenda exploração manual como complemento (ver Blogs).

**Artigos/papers**

- Ham Vocke, "The Practical Test Pyramid" (Thoughtworks, artigo técnico) — https://martinfowler.com/articles/practical-test-pyramid.html — embasa: regras de decisão de nível (empurrar para baixo, defeito achado em nível alto exige teste baixo), duplicação entre níveis, ice cream cone, código trivial, testes de contrato, ordenação do pipeline por rapidez.

**Blogs**

- Martin Fowler, "On the Diverse And Fantastical Shapes of Testing" — https://martinfowler.com/articles/2021-test-shapes.html — embasa: formas de portfólio como disputa de definição (sociável versus solitário), foco na qualidade dos testes em vez de proporções.
- Kent C. Dodds, "Write tests. Not too many. Mostly integration." — https://kentcdodds.com/blog/write-tests — embasa: posição minoritária do troféu, confiança como critério, antipadrões de mock em excesso e teste de detalhes de implementação, cobertura 100% com retorno decrescente.
- Kent Beck, "Test Desiderata" — https://testdesiderata.com/ — embasa: as 12 propriedades desejáveis e o trade-off entre rapidez e previsibilidade.
- Martin Fowler, "Test Coverage" — https://martinfowler.com/bliki/TestCoverage.html — embasa: cobertura como ferramenta e não meta, faixas de referência e sinais de suíte saudável.

**Sites/guias de referência**

- Google Testing Blog, "Test Sizes" — https://testing.googleblog.com/2010/12/test-sizes.html — embasa: classificação por tamanho (apenas a página de comentários foi legível; o conteúdo foi confirmado pelo capítulo do livro acima).
