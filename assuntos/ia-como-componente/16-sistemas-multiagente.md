---
assunto: ia-como-componente
topico: sistemas-multiagente
resumo: "Quando dividir trabalho entre vários agentes (e quando não), topologias de coordenação, delegação autossuficiente, agregação e verificação de resultados, confiança entre agentes e protocolos de comunicação."
quando_ler: "ao decidir se uma tarefa precisa de mais de um agente, ao desenhar a coordenação entre agentes ou ao escrever a instrução que um agente envia a outro"
relacionados: [ia-como-componente/13-uso-de-ferramentas-por-modelos, ia-como-componente/14-arquiteturas-de-agentes, ia-como-componente/15-memoria-e-estado-de-agentes, ia-como-componente/17-supervisao-humana-e-controle-de-autonomia, ia-como-componente/18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos, ia-como-componente/21-custo-por-token-e-economia-de-inferencia, ia-como-componente/23-observabilidade-de-aplicacoes-de-ia, concorrencia-e-estado, sistemas-distribuidos-e-consistencia, mensageria-e-processamento-assincrono]
---
# Sistemas multiagente

## Conceitos

**Agente**: laço em que um modelo decide a próxima ação, usa ferramentas (consulta, cálculo, escrita em sistemas externos) e observa o resultado até concluir ou desistir. O ambiente e o conjunto de ferramentas definem o que o agente pode fazer; o modelo planeja, e reflexão e memória sustentam o plano. Padrões de um único agente estão em [Arquiteturas de agentes](./14-arquiteturas-de-agentes.md); o contrato das ferramentas está em [Uso de ferramentas por modelos](./13-uso-de-ferramentas-por-modelos.md). Este tópico começa onde um agente passa a acionar outro.

**Sistema multiagente**: sistema em que dois ou mais agentes, cada um com seu próprio contexto (janela de entrada), prompt e conjunto de ferramentas, cooperam para um resultado. A unidade de separação é o **contexto**, não o processo: dois agentes no mesmo processo, com contextos separados, já são multiagente; um agente com muitas ferramentas, não.

**Por que dividir (motivos legítimos)**

1. **Isolamento de contexto**: a investigação ruidosa (dezenas de leituras, buscas, tentativas) fica no contexto do subagente; o coordenador recebe só o condensado. Protege a janela e a qualidade do raciocínio do coordenador.
2. **Paralelismo**: direções independentes são exploradas ao mesmo tempo, reduzindo tempo de relógio. Funciona quando o trabalho é amplo (largura), não quando é uma cadeia de decisões dependentes (profundidade).
3. **Capacidade agregada**: o desempenho em tarefas abertas acompanha em boa parte o volume de raciocínio gasto; contextos separados permitem gastar mais do que cabe em uma janela.
4. **Especialização**: prompts, ferramentas e até modelos distintos por função (modelo maior para planejar, menor para tarefas simples).
5. **Separação de privilégios**: o agente que lê conteúdo não confiável não é o que tem ferramentas de escrita; o que executa ações sensíveis não vê entrada externa bruta. Ver [Prompt injection](./18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos.md).

**Custos (sempre presentes)**

- **Consumo multiplicado**: ordem de grandeza reportada: um agente consome cerca de 4 vezes os tokens de um chat simples; um sistema multiagente, cerca de 15 vezes. A tarefa precisa valer esse custo. Ver [Custo por token](./21-custo-por-token-e-economia-de-inferencia.md).
- **Coordenação**: instruções, resultados e arbitragem viram tráfego adicional e novas fontes de erro.
- **Contexto fragmentado**: cada decisão de um agente carrega suposições implícitas; agentes sem visão das decisões dos outros produzem saídas incompatíveis.
- **Propagação e composição de erro**: erro pequeno por etapa se acumula; erro de um agente vira premissa de outro.
- **Depuração e avaliação mais difíceis**: comportamento emergente; pequena mudança no coordenador altera o comportamento de todos os subordinados.
- **Latência de sincronização**: o coordenador aguarda o mais lento.

**Taxonomia de falhas observadas** (estudo empírico de mais de 1.600 execuções de vários frameworks, 14 modos em 3 categorias):

- *Projeto do sistema*: desobedecer a especificação da tarefa, desobedecer o papel, repetir etapas, perder histórico, desconhecer a condição de término.
- *Desalinhamento entre agentes*: reinício de conversa, não pedir esclarecimento, desvio da tarefa, retenção de informação, ignorar a entrada de outro agente, divergência entre raciocínio e ação.
- *Verificação*: encerrar cedo demais, verificação ausente ou incompleta, verificação incorreta.
As maiores fatias individuais foram repetição de etapas, divergência raciocínio-ação, desconhecimento do término e desobediência à especificação. Conclusão do estudo: muitas falhas são de **desenho organizacional**, não de capacidade do modelo; correções só de prompt dão ganho inconsistente, e mudanças estruturais (verificação, topologia, papéis) rendem mais.

**Topologias de coordenação**

| Topologia | Como funciona | Quando serve | Modo de falha típico |
|---|---|---|---|
| Agente único com subagentes de consulta | Coordenador delega perguntas estreitas; subagentes só leem e respondem; quem escreve é um só | Isolar investigação mantendo decisões centralizadas | Resposta resumida perde detalhe de que o coordenador precisava |
| Orquestrador-trabalhadores | Coordenador decompõe dinamicamente (subtarefas dependem da entrada), delega, sintetiza | Pesquisa ampla, mudanças em muitos arquivos independentes | Briefing vago: duplicação, lacunas, desvio; coordenador é gargalo e ponto único de falha |
| Paralelização por seções | Subtarefas fixas e independentes, rodadas juntas | Avaliar aspectos distintos de uma mesma entrada | Seções que na verdade se acoplam e dão resultados inconsistentes |
| Paralelização por votação | A mesma tarefa várias vezes; consolida por maioria/limiar | Reduzir variância; calibrar falso positivo/negativo | Erros correlacionados (mesmo modelo, mesmo viés): votar não corrige |
| Avaliador-otimizador | Um gera, outro critica, em laço | Critério de qualidade claro e iteração que de fato melhora | Laço sem fim, avaliador complacente ou rígido demais |
| Pipeline (cadeia de papéis) | Saída de um papel alimenta o próximo | Etapas bem definidas com contratos de saída | Erro propaga sem checagem; telefone sem fio |
| Hierárquica (coordenadores de coordenadores) | Árvore de delegação | Tarefas muito grandes com domínios separados | Perda de contexto a cada nível; custo e latência explodem |
| Conversa livre (agentes dialogam entre si) | Troca de mensagens sem fluxo fixo | Exploração, com humano no laço | Não convergência, repetição, derivação; agentes ainda negociam mal em contexto longo |
| Quadro compartilhado (blackboard) | Agentes leem/escrevem em um estado comum | Muitos especialistas contribuindo incrementalmente | Concorrência sobre o estado, conflitos de escrita |

**Protocolos entre agentes**: um agente chamado como se fosse ferramenta esconde sua capacidade de conversar em vários turnos, pedir esclarecimento e negociar. Protocolos abertos entre agentes (e entre organizações) padronizam: **descoberta** (um cartão público descreve capacidades, endpoint e exigências de autenticação), **tarefa** com estados de ciclo de vida (submetida, em andamento, concluída), **mensagens** e **artefatos** de saída, **streaming** de progresso e notificação para tarefas longas, e **opacidade** (o agente remoto expõe capacidades declaradas, não seu raciocínio, memória ou ferramentas internas). O protocolo de ferramentas (agente ↔ ferramenta/dado, funções previsíveis) e o de agentes (agente ↔ agente, multiturno) são complementares. Transporte e filas ficam em [Mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/).

## Regras

1. **DEVE** começar pela solução mais simples (uma chamada otimizada, depois um agente único) e só adotar multiagente quando uma medição mostrar que a solução simples não basta. Porque: agentes trocam custo e latência por desempenho, e o ganho só compensa quando as alternativas falham.
2. **DEVE** justificar cada agente adicional por pelo menos um dos motivos: isolamento de contexto, paralelismo real, especialização com ganho medido ou separação de privilégios. Porque: "mais ferramentas" resolve-se com melhor desenho de ferramentas, não com mais agentes.
3. **DEVE** estimar o consumo de tokens do desenho multiagente e comparar com o valor da tarefa antes de construir. Porque: multiplicadores da ordem de 15 vezes inviabilizam tarefas de baixo valor.
4. **EVITAR** multiagente para tarefas de forte interdependência (a maioria da escrita de código, edição coerente de um artefato único, decisões encadeadas). Porque: as decisões ficam dispersas, as suposições conflitam e o merge final falha. Nota minoritária abaixo.
5. **DEVE** dar a cada subagente um briefing autossuficiente: objetivo, formato de saída, ferramentas e fontes permitidas, fronteiras da tarefa (o que não fazer, o que os irmãos cobrem), critério de parada e orçamento. Porque: subagente não vê a conversa do coordenador; instrução vaga gera duplicação, lacunas e interpretação errada.
6. **DEVE** passar ao subagente os fatos e decisões já tomados que afetam o trabalho (restrições, suposições, escolhas de estilo, o que já foi tentado), não só o texto da tarefa. Porque: ações carregam decisões implícitas; contextos divergentes produzem saídas incompatíveis.
7. **DEVE** embutir regras de dimensionamento de esforço no prompt do coordenador (consulta simples: um agente e poucas chamadas; comparação: poucos subagentes; complexa: mais subagentes com responsabilidades divididas) e impor um teto rígido de agentes, profundidade e iterações no código. Porque: coordenadores tendem a criar agentes demais para tarefas simples e a não parar.
8. **DEVE** definir condição de término explícita e verificável por agente e para o sistema, com limite de turnos, tempo e custo. Porque: desconhecer o término e repetir etapas estão entre as falhas mais frequentes.
9. **DEVE** exigir saída em formato estruturado e validável, com campos para evidências, confiança e lacunas ("não encontrei"). Porque: permite checagem mecânica e impede que ausência de resultado vire invenção. Ver [Saídas estruturadas](./04-saidas-estruturadas-e-validacao-de-respostas.md).
10. **DEVE** verificar saídas em mais de um nível: formato e esquema (determinístico), checagem contra fonte ou execução (testes, consulta, citação), e objetivo geral da tarefa. Porque: verificadores superficiais (compila, tem o formato) deixam passar resultado que não cumpre o objetivo; verificação ausente ou incorreta é categoria própria de falha.
11. **DEVERIA** usar verificador independente do produtor (outro contexto, outro prompt, quando possível outro modelo ou checagem não baseada em modelo). Porque: o mesmo modelo com o mesmo viés tende a aprovar o próprio erro. Ver [Modelo como juiz](./09-modelo-como-juiz-e-avaliacao-humana.md).
12. **DEVE** tratar a saída de um agente como entrada não confiável para quem a consome: validar esquema, não executar instruções contidas nela, não ampliar privilégios por causa dela. Porque: o subagente pode ter lido conteúdo adversarial; a injeção atravessa agentes como atravessa ferramentas.
13. **DEVE** aplicar privilégio mínimo por agente: cada um recebe só as ferramentas e credenciais da sua função; quem lê conteúdo externo não tem ações de escrita sensíveis. Porque: limita o raio de dano de um agente comprometido ou enganado.
14. **DEVE** exigir aprovação humana ou verificação determinística antes de ações irreversíveis ou de alto impacto, mesmo quando solicitadas por outro agente. Porque: nenhum acordo entre agentes substitui autorização. Ver [Supervisão humana](./17-supervisao-humana-e-controle-de-autonomia.md).
15. **DEVERIA** passar resultados volumosos por referência (artefato em armazenamento externo, com identificador) e devolver ao coordenador só resumo mais referência. Porque: evita o telefone sem fio de reescritas e reduz tokens.
16. **DEVERIA** manter o plano e o estado do coordenador fora da janela (memória persistente) e permitir retomar de checkpoints. Porque: contexto longo é truncado e erro em sistema com estado composto obriga a retomar, não reiniciar. Ver [Memória e estado de agentes](./15-memoria-e-estado-de-agentes.md).
17. **DEVE** tratar falha de subagente como caso normal: timeout, nova tentativa limitada, resultado parcial rotulado, degradação explícita. Porque: um subagente lento ou falho não pode travar nem corromper silenciosamente a síntese.
18. **DEVE** registrar, por execução, a árvore de delegação: quem delegou o quê, com qual briefing, quais ferramentas, custo e resultado. Porque: sem isso a depuração é impossível; registre estrutura e decisões, e proteja conteúdo sensível. Ver [Observabilidade](./23-observabilidade-de-aplicacoes-de-ia.md).
19. **DEVE** avaliar o sistema por resultado final e por processo razoável, não por sequência fixa de passos, com conjunto pequeno de casos realistas no início e revisão humana contínua. Porque: existem vários caminhos válidos; avaliadores automáticos deixam passar viés de seleção de fontes e casos de borda. Ver [Avaliação de sistemas de IA](./08-avaliacao-de-sistemas-de-ia.md).
20. **EVITAR** conversa livre entre agentes em produção sem limite de turnos, árbitro e critério de convergência. Porque: agentes ainda negociam e chegam a consenso mal em contexto longo.
21. **EVITAR** escritas concorrentes de agentes paralelos sobre o mesmo artefato. Porque: conflitos de decisão e de edição; prefira um único escritor ou partições disjuntas. Mecânica de concorrência em [Concorrência e estado](../concorrencia-e-estado/).
22. **DEVERIA** versionar em conjunto prompts, ferramentas, topologia e modelos do sistema, e implantar novas versões sem interromper execuções em andamento (migração gradual). Porque: pequenas mudanças no coordenador mudam o comportamento de todo o sistema e execuções longas não podem trocar de versão no meio. Ver [Versionamento de prompts e modelos](./07-versionamento-de-prompts-e-modelos.md).
23. **DEVERIA** adotar protocolo padronizado de agente a agente quando os agentes pertencem a equipes ou organizações diferentes, com autenticação, descoberta de capacidades e estados de tarefa; dentro de um mesmo sistema, contratos internos tipados bastam. Porque: padroniza a integração sem expor internos e evita acoplamento ponto a ponto.
24. **EVITAR** reimplementar sagas ou coordenação transacional com agentes. Porque: consistência entre etapas com efeitos colaterais é problema de [Sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/); agentes decidem, o motor determinístico garante a atomicidade e a compensação.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A tarefa cabe em uma chamada com boa recuperação e exemplos | Chamada única | Considere fluxo de passos fixos |
| Passos conhecidos de antemão | Fluxo (workflow) determinístico em código, chamadas de modelo nos passos | Agente único com ferramentas |
| O problema é "muitas ferramentas" | Melhore descrições e fronteiras das ferramentas; roteie por seleção de ferramentas | Considere especialização por agente |
| A investigação polui o contexto, mas a decisão é única | Subagentes de consulta somente leitura, um escritor | Agente único com compressão de histórico |
| Direções independentes, tarefa ampla, valor alto | Orquestrador-trabalhadores com paralelismo | Agente único sequencial |
| Subtarefas dependem do que se descobre | Orquestrador dinâmico | Paralelização por seções fixas |
| Existe critério de qualidade claro e iteração melhora | Avaliador-otimizador com teto de rodadas | Verificação única |
| Precisa reduzir variância ou calibrar erro | Votação, com diversidade real (prompts, modelos, amostras) | Verificação por checagem externa |
| Tarefa exige coesão de um artefato único | Agente único; subagentes só leem | Particione em módulos com contratos fixos |
| Um agente lê conteúdo externo e outro age | Separe privilégios; valide o que passa entre eles | Agente único com ações sensíveis atrás de aprovação |
| Agentes de organizações diferentes | Protocolo padronizado entre agentes, com autenticação | Chamada interna tipada |
| Resultado do subagente é grande | Artefato por referência + resumo | Retorno inline estruturado |
| Coordenador espera subagentes | Execução síncrona por lote, com timeout | Assíncrona só se precisar de direção em andamento e se o custo de estado e erros for aceito |
| Tarefa de baixo valor ou latência crítica | Não use multiagente | Aceite o custo apenas com ganho medido |

> Nota (posição minoritária e divergência): uma corrente defende que o padrão deve ser um agente único linear com compressão de histórico, e que dividir trabalho entre agentes que decidem em paralelo gera sistemas frágeis, porque decisões dispersas e contexto incompleto produzem conflito. A posição dominante em pesquisa aberta e ampla é multiagente com orquestrador e subagentes, porém restrita a trabalho largo, paralelizável e de alto valor. As duas concordam no essencial: compartilhar contexto, tornar decisões explícitas e evitar escritas paralelas sobre o mesmo resultado. Adote a regra 4 e a decisão de agente único como padrão quando em dúvida.

> Nota (limite das evidências): a taxonomia de falhas vem de estudos sobre frameworks e benchmarks específicos; as proporções variam por tarefa. Números de custo (4x e 15x) e de ganho (dezenas de pontos percentuais em pesquisa ampla) são ordens de grandeza de uma implementação, não constantes; meça no seu caso.

## Checklist

**Ao planejar**

- [ ] A versão com agente único foi medida e falhou por motivo identificado (contexto, tempo, ferramentas, privilégio)?
- [ ] Cada agente tem justificativa por um dos motivos legítimos, com métrica de sucesso?
- [ ] Custo estimado de tokens e latência fim a fim cabem no valor da tarefa?
- [ ] Topologia escolhida, com teto de agentes, profundidade, turnos, tempo e custo?
- [ ] Modelo do briefing de delegação definido (objetivo, formato, ferramentas, fronteiras, término, orçamento)?
- [ ] Fluxo de contexto: o que o coordenador repassa, o que é referência, onde fica o estado?
- [ ] Quem é o único escritor de cada artefato?
- [ ] Mapa de privilégios por agente e pontos de aprovação humana?
- [ ] Estratégia de verificação em vários níveis e de consolidação de conflitos entre resultados?
- [ ] Tratamento de falha parcial, timeout e retomada por checkpoint?
- [ ] Plano de avaliação (casos realistas, rubrica, revisão humana) e de observabilidade da árvore de delegação?

**Ao revisar**

- [ ] Algum agente pode ser removido sem perda medida de qualidade?
- [ ] Briefings são compreensíveis sem acesso à conversa do coordenador?
- [ ] Saídas de agentes são validadas por esquema e tratadas como não confiáveis?
- [ ] Há como o sistema parar sozinho em todos os caminhos (laços, repetição, espera)?
- [ ] Dois agentes escrevem no mesmo recurso? Há partição ou trava?
- [ ] Afirmações da síntese rastreiam até evidência de um subagente?
- [ ] Ações irreversíveis passam por aprovação ou checagem determinística independente de agentes?
- [ ] Custo e latência por tarefa são monitorados, com alerta de explosão?
- [ ] Mudança de prompt, ferramenta ou modelo roda no conjunto de avaliação antes de ir a produção?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Um agente por "papel" de organização (analista, gerente, revisor) sem ganho medido | Colapse em agente único com etapas; mantenha só agentes com motivo legítimo |
| Dezenas de subagentes para pergunta simples | Regras de esforço no prompt e teto rígido em código |
| Subagentes duplicam busca ou tratam recortes diferentes do mesmo tema | Divisão explícita de fronteiras no briefing; briefing com objetivo, formato e limites |
| Briefing de uma linha | Modelo de briefing completo, com contexto relevante e critério de pronto |
| Subagentes paralelos produzem partes incompatíveis (estilo, premissas, interfaces) | Decisões compartilhadas no briefing, contrato de interface ou agente único |
| Coordenador resume sem verificar; "tudo certo" sem evidência | Verificação independente e rastreio de afirmações a evidências |
| Mesmo modelo gera e aprova | Verificador em contexto separado ou checagem determinística |
| Conversa entre agentes que não termina ou se repete | Máximo de turnos, árbitro, condição de término e detecção de repetição |
| Resultado intermediário reescrito em cada salto | Artefato por referência; passagem do original, não de paráfrase |
| Saída de agente tratada como instrução | Dados não confiáveis: validar, delimitar e nunca executar o que contém |
| Todos os agentes com as mesmas credenciais amplas | Privilégio mínimo por agente; separar leitura de conteúdo externo e escrita |
| Agente remoto invocado como se fosse função síncrona simples | Modelar tarefa com estados, tempo limite, cancelamento e resultado parcial |
| Falha de um subagente derruba ou é ignorada em silêncio | Falha explícita, nova tentativa limitada, lacuna declarada na síntese |
| Sistema reiniciado do zero após erro em tarefa longa | Checkpoints e retomada |
| Avaliação por sequência fixa de passos | Avaliação por resultado final e processo razoável |
| Voto de várias amostras do mesmo modelo tratado como prova | Diversidade real ou verificação externa; votação não corrige viés comum |

## Exemplo agnóstico

Pesquisa ampla com orquestrador, subagentes paralelos, artefatos por referência e verificação.

```
função pesquisar(pergunta, orçamento):                   # orçamento é debitado por cada chamada
    plano = coordenador.planejar(pergunta)               # decompõe em direções independentes
    memória.salvar("plano", plano)                       # fora da janela do coordenador
    n = dimensionar(plano.complexidade)                  # regra de esforço; limitado por TETO_AGENTES
    direções = plano.direções[0 : min(n, TETO_AGENTES)]
    reserva = orçamento.separar(CUSTO_SÍNTESE)           # a síntese sempre tem com que rodar

    achados = {}                                         # por direção; rodada nova acrescenta, não descarta
    para rodada em 1..MAX_RODADAS:
        achados = fundir(achados, executar_rodada(direções, plano, orçamento))
        conflitos = detectar_conflitos(achados)          # mesma pergunta, respostas divergentes
        se conflitos vazio ou orçamento.esgotado(): parar
        direções = direções_para(conflitos)              # só os pontos em conflito, com as duas evidências

    lacunas = direções_sem_resposta(plano, achados)
    síntese = coordenador.sintetizar(verificadas(achados), lacunas, conflitos, reserva)
    se não verificar_objetivo(síntese, pergunta):        # nível alto: responde à pergunta original?
        síntese.estado = INCOMPLETA                      # devolve com as lacunas, sem fingir resposta
    registrar_traço(árvore_de_delegação, custos, achados)
    retornar síntese                                     # inclui lacunas e confiança

função executar_rodada(direções, plano, orçamento):
    briefings = []
    para d em direções:
        briefings.adicionar({
            objetivo:      d.pergunta,
            contexto:      plano.fatos_relevantes + plano.decisões + d.o_que_já_foi_tentado,
            fronteiras:    "não cubra: " + outras_direções(d) + "; período: " + d.período,
            ferramentas:   ["busca", "leitura"],           # somente leitura, privilégio mínimo
            formato_saida: ESQUEMA_ACHADOS,                # {afirmações[{texto, evidência_ref, confiança}], lacunas[]}
            parada:        "fontes primárias suficientes ou " + LIMITE_CHAMADAS + " chamadas",
            orçamento:     orçamento.fração(d)
        })

    resultados = executar_em_paralelo(briefings, timeout=T)   # um lote; coordenador espera
    válidos = []
    para r em resultados:
        se r.falhou ou r.estourou_timeout:
            registrar_lacuna(r.direção); continuar          # falha parcial rotulada, não silenciosa
        se não validar_esquema(r.saida, ESQUEMA_ACHADOS):
            r = reenviar_uma_vez(r.briefing)
            se r inválido: registrar_lacuna(r.direção); continuar
        r.saida.conteúdo = tratar_como_dados_nao_confiaveis(r.saida)  # sem executar instruções embutidas
        válidos.adicionar(r)

    # artefatos grandes ficam no armazenamento; o coordenador vê resumo + referência
    para r em válidos: artefatos.guardar(r.id, r.saida.detalhe)

    verificador = agente_independente(contexto_limpo, ferramentas=["leitura"])
    para a em todas_as_afirmações(válidos):
        a.verificada = verificador.checar(a.texto, artefatos.ler(a.evidência_ref))
    retornar válidos
```

Ação sensível pedida por um agente:

```
função executar_ação_sensível(pedido_de_agente):
    se não política.permite(pedido_de_agente.ação, pedido_de_agente.origem): recusar
    se ação é irreversível ou de alto impacto: 
        se aprovação_humana(pedido_de_agente) != APROVADO: registrar; recusar     # nunca basta outro agente concordar
    executar com credencial de delegação de escopo mínimo; registrar    # sequência completa no tópico 17
```

## Referências

**Livros**

- Chip Huyen, *AI Engineering: Building Applications with Foundation Models* (O'Reilly, 2025), capítulo sobre RAG e agentes — https://github.com/chiphuyen/aie-book/blob/main/chapter-summaries.md — embasa: definição de agente por ambiente e ferramentas, planejamento, reflexão, memória e riscos de segurança; o resumo oficial do capítulo não trata de multiagente. A página da editora retornou acesso negado (não aberto: citado por conhecimento consolidado quanto ao capítulo; o conteúdo usado aqui está confirmado pelo resumo oficial e pelo texto do mesmo autor abaixo).

**Artigos/papers**

- Cemri et al., *Why Do Multi-Agent LLM Systems Fail?* — https://arxiv.org/abs/2503.13657 e https://arxiv.org/html/2503.13657 — embasa: taxonomia de 14 modos de falha em 3 categorias, prevalências, intervenções (verificação em vários níveis, topologia, papéis) e a leitura de falhas como desenho organizacional.
- Wu et al., *AutoGen: Enabling Next-Gen LLM Applications via Multi-Agent Conversation* — https://arxiv.org/abs/2308.08155 — embasa: agentes conversáveis, programação de conversas, humano no laço.

**Blogs**

- Anthropic, *How we built our multi-agent research system* — https://www.anthropic.com/engineering/multi-agent-research-system — embasa: orquestrador-trabalhadores, briefing de delegação, regras de esforço, custo (4x e 15x), falhas observadas, avaliação, checkpoints, artefatos por referência, gargalo síncrono, implantação gradual.
- Anthropic, *Building effective agents* — https://www.anthropic.com/engineering/building-effective-agents — embasa: workflows versus agentes, paralelização (seções e votação), avaliador-otimizador, começar pelo simples, desenho de interface de ferramentas.
- Cognition, *Don't Build Multi-Agents* — https://cognition.com/blog/dont-build-multi-agents — embasa: posição minoritária (agente único linear, compartilhar contexto, decisões implícitas, falha de subagentes paralelos).
- Chip Huyen, *Agents* — https://huyenchip.com/2025/01/07/agents.html — embasa: ferramentas, planejamento, reflexão, modos de falha e avaliação de agentes, agentes compostos por componentes.

**Sites/guias de referência**

- Documentação do protocolo A2A, *What is A2A?* — https://a2a-protocol.org/latest/topics/what-is-a2a/ — embasa: protocolo aberto entre agentes (cartão de agente, tarefas, mensagens, artefatos, opacidade, autenticação, streaming) e relação com protocolo de ferramentas.
