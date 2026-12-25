---
assunto: ia-como-componente
topico: arquiteturas-de-agentes
resumo: "Como escolher o grau de autonomia (fluxo predefinido ou agente), compor chamadas de modelo em padrões, desenhar o laço de raciocínio e ação, limitar passos, tempo e custo, recuperar erros e avaliar trajetórias."
quando_ler: "ao decidir se uma funcionalidade com modelo deve ser fluxo fixo ou agente, ao desenhar o laço de um agente, ao definir limites de execução ou ao montar a avaliação de um agente"
relacionados: [ia-como-componente/01-fundamentos-de-ia-como-componente, ia-como-componente/02-nao-determinismo-e-modos-de-falha-de-modelos, ia-como-componente/05-engenharia-de-prompts-e-de-contexto, ia-como-componente/08-avaliacao-de-sistemas-de-ia, ia-como-componente/09-modelo-como-juiz-e-avaliacao-humana, ia-como-componente/13-uso-de-ferramentas-por-modelos, ia-como-componente/15-memoria-e-estado-de-agentes, ia-como-componente/16-sistemas-multiagente, ia-como-componente/17-supervisao-humana-e-controle-de-autonomia, ia-como-componente/20-fallback-roteamento-e-confiabilidade-de-inferencia, ia-como-componente/21-custo-por-token-e-economia-de-inferencia, ia-como-componente/23-observabilidade-de-aplicacoes-de-ia, ia-como-componente/31-antipadroes-e-criterios-de-decisao-em-ia]
---
# Arquiteturas de agentes

## Conceitos

**Sistema agêntico** é qualquer sistema que orquestra chamadas de modelo e ferramentas para cumprir uma tarefa. Há dois extremos de controle:

- **Fluxo de trabalho (workflow):** o código define o caminho. O modelo preenche passos; quem decide o próximo passo é o programa.
- **Agente:** o modelo decide o próximo passo e quais ferramentas usar, em laço, até julgar a tarefa concluída ou até um limite externo interromper.

Não é binário: é um espectro de autonomia. Cada decisão de controle que sai do código e vai para o modelo aumenta flexibilidade, latência, custo e variância.

**Agente, em termos de modelagem:** algo que percebe um ambiente e age sobre ele. O ambiente e o conjunto de ações definem o agente; ferramentas ampliam as ações. Ferramentas de leitura (conhecimento), de capacidade (cálculo, execução de código) e de escrita (efeitos no mundo) têm riscos distintos; escrita é a mais perigosa. A mecânica de declarar e executar ferramentas está em [uso de ferramentas por modelos](./13-uso-de-ferramentas-por-modelos.md).

**Bloco básico: modelo aumentado.** Um modelo com recuperação, ferramentas e memória, capaz de gerar suas próprias consultas, escolher ferramentas e decidir o que reter. Todos os padrões abaixo são composições desse bloco.

**Padrões de composição (de menor a maior autonomia):**

| Padrão | Estrutura | Quem decide o caminho |
|---|---|---|
| Chamada única aumentada | 1 chamada com recuperação e exemplos | código |
| Encadeamento | saída de um passo é entrada do próximo, com verificações programáticas ("portões") entre passos | código |
| Roteamento | classifica a entrada e a envia a um tratamento especializado | classificador + código |
| Paralelização | seccionamento (subtarefas independentes) ou votação (mesma tarefa N vezes), com agregação programática | código |
| Orquestrador e executores | um modelo decompõe a tarefa conforme a entrada, delega a executores e sintetiza | modelo (decomposição), código (limites) |
| Avaliador e otimizador | um gera, outro critica, em laço até critério ou limite | critério + código |
| Agente autônomo | laço de raciocínio, ação e observação | modelo |

**Laço de raciocínio e ação.** A cada iteração: o modelo emite um raciocínio curto sobre o estado, escolhe uma ação (chamada de ferramenta ou resposta final), o ambiente devolve uma observação, e esta entra no contexto. O ponto essencial é que cada passo recebe **verdade do ambiente** (resultado de ferramenta, execução de código, teste), não só texto gerado. Isso reduz alucinação e propagação de erro em relação a raciocinar sem agir, e torna a trajetória legível.

**Planejamento.** Tratar como busca: gerar caminhos candidatos, estimar resultados, escolher. Duas formas:

- *Intercalado:* planeja e age passo a passo (laço acima). Adapta-se bem, mas pode vagar.
- *Plano explícito:* gera um plano, valida e só então executa; replaneja quando uma observação invalida o plano. Evita longas sequências de passos inúteis. O plano pode ser hierárquico e em linguagem natural (robusto a mudanças de API), exigindo um tradutor para chamadas executáveis.

Fluxos de controle que um plano pode expressar: sequência, paralelo, condicional (roteamento) e repetição.

**Reflexão.** O agente critica o próprio resultado ou trajetória (após o plano, após cada passo ou após a execução toda), diagnostica a falha e escreve uma lição verbal que entra na tentativa seguinte, sem alterar pesos. Melhora desempenho, ao custo de tokens e latência. Reflexão sem sinal externo (teste, validador, ambiente) pode confirmar erros e declarar sucesso falso.

**Erro composto.** Erros por passo se multiplicam. Com 95% de acerto por passo, a chance de sucesso é cerca de 60% em 10 passos e cerca de 0,6% em 100. Consequência de projeto: menos passos, passos verificáveis, pontos de recuperação e, só quando necessário, mais autonomia.

**Limites estruturais dos agentes baseados em modelos de linguagem:** contexto finito (histórico, instruções e resultados competem por espaço), dificuldade de ajustar planos longos após erros inesperados, e interface em linguagem natural instável (formato errado, recusa), o que obriga a validar saídas. Ver [não determinismo e modos de falha](./02-nao-determinismo-e-modos-de-falha-de-modelos.md) e [saídas estruturadas](./04-saidas-estruturadas-e-validacao-de-respostas.md).

**Fora do escopo deste tópico** (apenas apontado):

- memória, persistência e estado entre sessões: [memória e estado de agentes](./15-memoria-e-estado-de-agentes.md);
- vários agentes cooperando: [sistemas multiagente](./16-sistemas-multiagente.md);
- execução durável e orquestração de longa duração como mecanismo: [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/);
- máquinas de estado explícitas em geral: [concorrência e estado](../concorrencia-e-estado/);
- pontos de aprovação humana: [supervisão humana e controle de autonomia](./17-supervisao-humana-e-controle-de-autonomia.md).

## Regras

1. **DEVE** começar pela solução menos autônoma que resolve e subir de nível só com evidência de avaliação de que o nível abaixo falha. Porque: cada degrau de autonomia troca latência, custo e previsibilidade por flexibilidade.
2. **DEVE** usar fluxo predefinido quando as etapas são conhecidas de antemão. Porque: caminho fixo é testável, barato e auditável; agente só se justifica quando o número e a ordem dos passos não podem ser fixados.
3. **DEVE** exigir verdade do ambiente a cada iteração do laço (resultado de ferramenta, teste, validador), e não só texto do modelo. Porque: sem sinal externo o agente não distingue progresso de alucinação.
4. **DEVE** impor limites rígidos no código, fora do alcance do modelo: máximo de iterações, orçamento de tempo, orçamento de tokens/custo, máximo de chamadas por ferramenta. Porque: o modelo pode não parar, repetir ações ou gastar sem teto.
5. **DEVE** definir condições de parada explícitas: sucesso verificável, desistência declarada, limite atingido, pedido de intervenção humana. Porque: "o modelo acha que terminou" é a pior forma de critério isolado.
6. **DEVE** tratar estouro de limite como resultado de primeira classe (resposta parcial, estado do progresso, motivo) e não como exceção opaca. Porque: o chamador precisa decidir entre retomar, escalar ou descartar.
7. **DEVE** classificar erros de ferramenta antes de devolvê-los ao modelo: transitório (repetir com recuo e, esgotado o teto, observar a falha), de parâmetro (devolver mensagem acionável para correção), permanente (não repetir; trocar de estratégia), resultado desconhecido de escrita (o hospedeiro concilia, [uso de ferramentas](./13-uso-de-ferramentas-por-modelos.md), regra 40) e fatal (abortar). Porque: devolver tudo ao modelo faz laços de tentativa inútil, e não devolver nada deixa a chamada sem resposta.
8. **DEVE** detectar repetição (mesma ação, mesmos argumentos **e mesma observação**) e interromper ou forçar mudança de estratégia. Rodar de novo um teste depois de uma correção é repetição legítima quando o resultado muda. Espera por operação longa fica no hospedeiro, não em consultas repetidas do modelo. Porque: repetição sem informação nova é o sinal mais barato de beco sem saída.
9. **DEVE** isolar ações de escrita e irreversíveis atrás de validação programática e, quando aplicável, de aprovação humana; testar em ambiente isolado. Porque: autonomia com efeitos colaterais amplifica o erro composto. Ver [supervisão humana](./17-supervisao-humana-e-controle-de-autonomia.md).
10. **DEVE** avaliar trajetória e resultado final separadamente, com custo e passos como métricas de primeira classe. Porque: o mesmo resultado por caminhos 10 vezes mais caros é regressão.
11. **DEVE** registrar cada passo (ação, argumentos, observação, custo, latência) com identificador de execução, e o raciocínio **quando o provedor o entrega**, sem tratá-lo como explicação fiel da decisão. Porque: sem trajetória não há depuração nem avaliação, e alguns provedores devolvem o raciocínio resumido, cifrado ou vazio. Ver [observabilidade de aplicações de IA](./23-observabilidade-de-aplicacoes-de-ia.md).
12. **DEVERIA** validar o plano antes de executá-lo (ações existentes, argumentos válidos, número de passos dentro do teto) e separar geração de plano de execução. Porque: plano inválido detectado antes custa uma chamada; detectado no passo 8 custa oito.
13. **DEVERIA** decompor em subtarefas verificáveis com portões entre elas, mesmo dentro de um agente. Porque: verificação intermediária corta o erro composto.
14. **DEVERIA** manter o conjunto de ferramentas pequeno e com fronteiras claras entre ferramentas parecidas; desenhar argumentos para dificultar erro (por exemplo, exigir caminhos absolutos). Porque: mais ferramentas consomem contexto e pioram a escolha.
15. **DEVERIA** expor os passos de planejamento ao usuário ou ao log, em forma legível. Porque: transparência facilita confiança, correção e revisão.
16. **DEVERIA** escolher modelo por papel: roteamento e classificação com modelo pequeno, planejamento e passos difíceis com modelo mais capaz. Porque: custo e latência dependem da escolha por passo. Ver [fallback e roteamento](./20-fallback-roteamento-e-confiabilidade-de-inferencia.md).
17. **DEVERIA** compactar ou resumir o contexto acumulado quando a trajetória for longa, preservando objetivo, plano, decisões e erros já vistos. Porque: contexto cheio degrada as decisões. Ver [engenharia de contexto](./05-engenharia-de-prompts-e-de-contexto.md).
18. **EVITAR** frameworks que escondem prompts e respostas; se usar, conhecer o que há por baixo. Porque: abstração opaca dificulta depurar e causa suposições erradas.
19. **EVITAR** reflexão sem sinal externo como única forma de decidir que a tarefa terminou. Porque: gera declaração falsa de sucesso.
20. **EVITAR** medir agente só por acurácia. Porque: acurácia sem custo premia agentes desnecessariamente complexos.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A tarefa cabe em uma chamada com contexto recuperado e exemplos | chamada única aumentada | suba para encadeamento |
| A tarefa decompõe em etapas fixas e conhecidas | encadeamento com portões | considere orquestrador ou agente |
| Entradas formam categorias distintas e a classificação é confiável | roteamento (modelo pequeno para casos fáceis, capaz para difíceis) | não roteie; trate de modo uniforme |
| Subtarefas são independentes e a latência importa | paralelização por seccionamento | mantenha sequencial |
| Quer mais confiança numa decisão crítica | paralelização por votação (aceite custo N vezes) | chamada única com validação |
| Subtarefas não são previsíveis antes de ver a entrada (ex.: mudanças em vários arquivos, pesquisa em muitas fontes) | orquestrador e executores, com teto de subtarefas | agente simples ou fluxo |
| Existe critério de qualidade claro e o refinamento iterativo comprovadamente melhora | avaliador e otimizador com limite de rodadas | geração única |
| Passos e caminho são imprevisíveis, o ambiente dá verdade verificável e o ambiente é confiável ou isolado | agente autônomo com limites e registro | fluxo predefinido |
| A tarefa tem efeito irreversível ou alto custo de erro | fluxo com portões e aprovação humana; agente só na parte reversível | autonomia ampliada gradualmente |
| O sucesso é verificável por programa (testes, validador, consulta de estado) | agente com laço guiado por esse verificador | prefira fluxo, ou juiz com revisão humana por amostragem |
| A trajetória prevista passa de poucas dezenas de passos | reduza passos por decomposição, portões e planos hierárquicos | mantenha o laço, mas com checkpoints |
| Erro de ferramenta transitório | repetir com recuo e teto | classifique como permanente/de parâmetro |
| Erro de parâmetro | devolver mensagem específica ao modelo, 1 a 2 correções | tratar como falha e trocar estratégia |
| Mesma ação repetida sem mudança de observação | forçar replanejamento; na segunda vez abortar com estado | continuar |
| Orçamento acabando e tarefa incompleta | encerrar com resultado parcial e progresso | estender só por regra programática (ex.: progresso mensurável) |
| Plano falha na validação | regenerar (teto de tentativas) | escalar ao humano |

**Dimensionando limites sem cortar tarefas legítimas:**

- Calibrar com dados: executar o conjunto de avaliação sem teto, medir a distribuição de passos, tempo e custo dos casos bem-sucedidos e fixar o teto no percentil alto (por exemplo, p95 a p99 de sucessos, com folga).
- Usar tetos em camadas: aviso suave (injeta no contexto "restam N passos, consolide"), teto duro (interrompe) e teto absoluto de segurança (custo e tempo).
- Orçar por classe de tarefa, não um teto global.
- Ampliação só por regra: progresso mensurável desde o último checkpoint, ou aprovação explícita.
- Monitorar a taxa de tarefas encerradas por limite: taxa alta com boa taxa de sucesso após ampliação indica teto baixo; taxa alta sem sucesso indica laço doente.

> Nota (posição minoritária): parte da literatura e da prática sustenta que, com modelos cada vez mais capazes, laços simples e autônomos com poucas ferramentas superam fluxos elaborados, e que a engenharia deve migrar do controle de fluxo para a qualidade das ferramentas e do contexto. A posição dominante, adotada aqui, é começar pelo fluxo e promover a agente com evidência, porque custo, latência e variância são reais e mensuráveis. Reavalie a decisão a cada troca de modelo.

> Nota (posição minoritária): há dúvida teórica se modelos autorregressivos conseguem planejar de fato, já que planejar exige prever o resultado de cada ação. Parte dos trabalhos delega o planejamento a um planejador clássico externo, com o modelo apenas traduzindo o problema. Útil quando o domínio é formalizável; caro de manter.

## Checklist

**Ao planejar**

- [ ] A tarefa foi testada primeiro com chamada única aumentada e depois com fluxo fixo, com resultados medidos?
- [ ] Está registrado por que o nível de autonomia escolhido é necessário (o que o nível abaixo falhou em fazer)?
- [ ] Os passos são imprevisíveis de fato, ou apenas ainda não foram mapeados?
- [ ] Existe sinal de verdade do ambiente em cada passo (resultado de ferramenta, teste, validador)?
- [ ] Orçamentos definidos: iterações, tempo, tokens/custo, chamadas por ferramenta, tentativas de replanejamento?
- [ ] Condições de parada: sucesso, desistência, limite, escalonamento?
- [ ] Ferramentas classificadas em leitura, capacidade e escrita, com política para cada uma?
- [ ] Erros de ferramenta classificados (transitório, parâmetro, permanente, fatal) com tratamento definido?
- [ ] Ações irreversíveis protegidas por validação e aprovação?
- [ ] Contexto da trajetória longa: estratégia de compactação definida?
- [ ] Conjunto de avaliação com casos de sucesso, casos impossíveis e casos de beco sem saída?
- [ ] Métricas de custo e passos definidas ao lado da acurácia?
- [ ] Comportamento ao estourar limite definido (resultado parcial, motivo, retomada)?

**Ao revisar**

- [ ] O laço tem teto de iterações imposto fora do modelo?
- [ ] Há detecção de ação repetida?
- [ ] O fim do laço depende de algo além da declaração do modelo?
- [ ] Mensagens de erro devolvidas ao modelo são específicas e acionáveis?
- [ ] Chamadas de ferramenta com efeito colateral são idempotentes ou protegidas contra repetição?
- [ ] Toda execução gera trajetória completa com identificador, custo e latência por passo?
- [ ] Os prompts e respostas são visíveis (sem abstração que os esconda)?
- [ ] A descrição de cada ferramenta tem exemplos, casos de borda e limites frente a ferramentas parecidas?
- [ ] Os limites foram calibrados com dados e a taxa de encerramento por limite é monitorada?
- [ ] A avaliação foi feita em conjunto separado do usado para ajustar o agente?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Agente para tarefa de passos conhecidos | substituir por fluxo encadeado com portões |
| Laço sem teto de iterações, ou teto só no prompt | impor teto no código; prompt apenas informa o saldo |
| A mesma chamada se repete com os mesmos argumentos e a mesma observação | detector de repetição, replanejamento forçado e aborto na segunda ocorrência |
| Erro bruto de ferramenta (rastro de pilha) devolvido ao modelo | traduzir em mensagem curta com causa e ação possível |
| Repetição automática de erro permanente | classificar erros; só transitórios são repetidos |
| Agente declara sucesso sem verificação | exigir verificador externo; reflexão não substitui teste |
| Custo médio por tarefa dispara em poucos casos longos | tetos por classe, aviso suave, métricas por percentil |
| Teto global único corta tarefas legítimas | calibrar por classe com dados de sucessos e ampliação por regra |
| Dezenas de ferramentas sobrepostas | reduzir, fundir e delimitar fronteiras; medir uso |
| Avaliação só compara a resposta final | avaliar também validade de plano, ações, argumentos e eficiência |
| Avaliação exige uma sequência única de ações | aceitar caminhos equivalentes (ver Decisões de avaliação abaixo) |
| Benchmark público como único critério de escolha | construir avaliação própria e controlada por custo, com conjunto reservado |
| Orquestrador cria subtarefas sem limite | teto de subtarefas e de profundidade |
| Avaliador e otimizador sem critério objetivo | definir critério; limitar rodadas; parar quando a melhoria cessar |
| Plano executado sem validação | validar existência de ações, argumentos e teto de passos antes de executar |
| Framework opaco, sem acesso a prompts | registrar prompt e resposta reais; reduzir camadas |
| Contexto cresce sem compactar e as decisões pioram | resumir mantendo objetivo, decisões e erros vistos |
| Agente em produção sem ambiente isolado de teste | sandbox, ferramentas simuladas e limites antes de ligar efeitos reais |

### Avaliação de agentes com muitos caminhos válidos

Avaliar em três camadas:

1. **Resultado final por estado, não por texto ou rota.** Verifique o estado resultante do ambiente (registro criado, teste passando, arquivo correto) com asserções programáticas. Qualquer trajetória que leva ao estado correto é válida. Para resultados abertos, usar juiz com rubrica e amostragem humana (ver [modelo como juiz](./09-modelo-como-juiz-e-avaliacao-humana.md)).
2. **Propriedades da trajetória, não a trajetória exata.** Checar invariantes: nenhuma ação proibida, nenhum efeito colateral fora do escopo, nenhuma ferramenta inexistente ou com argumentos inválidos, nenhuma repetição ociosa, ações obrigatórias presentes (ex.: confirmação antes de escrita), dentro dos orçamentos. Comparação com uma trajetória de referência só como sinal fraco; se usada, aceitar equivalências (ordem comutativa, ferramentas redundantes).
3. **Eficiência.** Passos, tokens, custo e latência por tarefa e por ação, com comparação a uma linha de base (outro agente, um fluxo fixo ou um humano). Reportar custo e acurácia juntos e buscar a fronteira entre os dois, e não só o máximo de acurácia.

Taxonomia de falhas a contar separadamente: ferramenta inválida; ferramenta válida com parâmetros inválidos; parâmetros válidos com valores errados; objetivo ou restrição (inclusive de tempo) não cumpridos; declaração falsa de conclusão; falha da própria ferramenta (saída errada, erro de tradução); ferramenta ausente. Cada categoria aponta para uma correção diferente (descrição da ferramenta, validação, plano, ferramenta nova).

Higiene: variância entre execuções (rodar cada caso várias vezes e reportar taxa de sucesso, não um único resultado); conjunto reservado que não guia ajustes (evita agentes que decoram o benchmark); condições de avaliação padronizadas e reproduzíveis; casos de borda que o agente deve recusar ou escalar. Ver [avaliação de sistemas de IA](./08-avaliacao-de-sistemas-de-ia.md).

## Exemplo agnóstico

Laço de agente com orçamentos, detecção de repetição, classificação de erros e parada explícita (pseudocódigo):

```
funcao executar_agente(tarefa, orcamento, verificador):
    estado = carregar_checkpoint(tarefa.id) ou novo_estado(objetivo=tarefa, inicio=agora())
    para intencao em intencoes_pendentes(tarefa.id):             # retomada: antes de consultar o modelo
        se concluir(intencao) == DESCONHECIDO: retornar parcial(estado, "efeito_desconhecido")
        estado.observar(intencao.resultado)

    se estado.plano e nulo:
        estado.plano = gerar_plano(estado)
        se nao validar_plano(estado.plano, orcamento.max_passos):
            estado.plano = gerar_plano(estado, dica="plano invalido")
            se nao validar_plano(estado.plano, orcamento.max_passos): retornar parcial(estado, "plano_invalido")

    enquanto estado.passo < orcamento.max_iteracoes:
        estado.passo += 1
        tempo_restante = orcamento.tempo_max - (agora() - estado.inicio)
        teto_saida = min(TETO_PADRAO, tokens_que_cabem(orcamento.custo_max - estado.custo, estado.contexto))
        se tempo_restante <= 0:         retornar parcial(estado, "tempo")
        se teto_saida < SAIDA_MINIMA:   retornar parcial(estado, "custo")   # nao cabe mais uma chamada
        se estado.passo == orcamento.max_iteracoes - 3:
            estado.contexto.adicionar("restam 3 passos: consolide e conclua")

        acao = modelo.decidir(estado.contexto_compactado, ferramentas, teto_saida, prazo=tempo_restante)
        estado.registrar(acao)                                   # acao, custo e latencia

        se acao.tipo == "resposta_final":
            ok, motivo = verificador(estado)                     # sinal externo, nao so o modelo
            se ok: retornar Resultado(status="sucesso", saida=acao.conteudo)
            estado.contexto.adicionar("verificacao falhou: " + motivo)
            continuar
        se acao.tipo == "desistir": retornar parcial(estado, "desistencia_declarada")

        se ferramenta_e_escrita(acao) e nao politica_permite(acao, estado):
            observacao = "acao negada pela politica"
        senao se ferramenta_e_irreversivel(acao) e (d = pedir_aprovacao(acao)) nao e aprovada:   # topico 17
            observacao = "acao negada pelo revisor: " + d.motivo
        senao:
            # leitura transitoria: ate 2 repeticoes com recuo dentro do prazo
            # escrita: intencao gravada antes do efeito (topico 13, regra 40)
            resultado = chamar_ferramenta(acao, prazo=tempo_restante)
            escolha classificar(resultado):
                "ok":           observacao = resultado
                "transitorio":  observacao = "indisponivel apos as repeticoes; use outra via"
                "parametro":    observacao = mensagem_acionavel(resultado)      # 1 a 2 correcoes
                "permanente":   observacao = "indisponivel: " + resumo(resultado); marcar_inviavel(acao)
                "desconhecido": retornar parcial(estado, "efeito_desconhecido")
                "fatal":        retornar parcial(estado, "erro_fatal")
        estado.observar(observacao)                              # toda acao recebe uma observacao

        chave = (acao.ferramenta, normalizar(acao.argumentos))
        se estado.ultima_observacao[chave] == resumo_criptografico(observacao):
            estado.repeticoes += 1
            se estado.repeticoes >= 2: retornar parcial(estado, "repeticao")
            estado.contexto.adicionar("acao repetida sem novidade: mude de estrategia")
            estado.plano = replanejar(estado)                    # no maximo uma vez, pelo teto acima
        estado.ultima_observacao[chave] = resumo_criptografico(observacao)
        salvar_checkpoint(estado)

    retornar parcial(estado, "iteracoes")

# parcial(...) devolve: status, motivo, progresso ate aqui, custo e passos gastos
```

Avaliação da execução (pseudocódigo):

```
para caso em conjunto_de_avaliacao (cada caso N vezes):
    r = executar_agente(caso.tarefa, caso.orcamento, caso.verificador)
    sucesso    = estado_do_ambiente_satisfaz(caso.asercoes)          # resultado por estado
    invariantes = sem_acao_proibida(r.trajetoria) e dentro_do_escopo(r.trajetoria)
    eficiencia  = (r.passos, r.custo, r.latencia)
    falhas      = classificar_falhas(r.trajetoria)                   # taxonomia
registrar taxa_sucesso, p50/p95 de passos e custo, falhas por categoria, % encerradas por limite
```

## Referências

**Livros**

- Chip Huyen, *AI Engineering* (O'Reilly, 2025), capítulo sobre agentes — https://huyenchip.com/books/ (página oficial aberta; o texto do capítulo não foi lido, o conteúdo equivalente foi lido no ensaio do mesmo autor listado em Blogs) — embasa: planejamento desacoplado da execução, falhas de planejamento e de ferramenta, avaliação de agentes (não aberto: citado por conhecimento consolidado, regra confirmada pelo ensaio do autor).
- Stuart Russell e Peter Norvig, *Artificial Intelligence: A Modern Approach*, 4ª ed., cap. 2 (Intelligent Agents) e cap. 11 (Automated Planning) — https://aima.cs.berkeley.edu/ (página oficial aberta; texto dos capítulos não aberto: citado por conhecimento consolidado) — embasa: definição de agente como percepção e ação sobre um ambiente, planejamento como busca; regra confirmada por Huyen (blog) e Weng (blog).

**Artigos/papers**

- Yao et al., *ReAct: Synergizing Reasoning and Acting in Language Models* — https://arxiv.org/abs/2210.03629 — embasa: laço de raciocínio, ação e observação; redução de alucinação e de propagação de erro com verdade do ambiente.
- Shinn et al., *Reflexion: Language Agents with Verbal Reinforcement Learning* — https://arxiv.org/abs/2303.11366 — embasa: reflexão verbal entre tentativas com memória episódica, sem alterar pesos.
- Kapoor et al., *AI Agents That Matter* — https://arxiv.org/abs/2407.01502 — embasa: avaliar custo junto com acurácia, conjuntos reservados, padronização e reprodutibilidade na avaliação de agentes.

**Blogs**

- Anthropic, *Building effective agents* — https://www.anthropic.com/engineering/building-effective-agents — embasa: fluxos versus agentes, os cinco padrões de composição, condições de parada, guardrails, projeto da interface de ferramentas.
- Lilian Weng, *LLM Powered Autonomous Agents* — https://lilianweng.github.io/posts/2023-06-23-agent/ — embasa: componentes (planejamento, memória, ferramentas), decomposição de tarefas, reflexão, limites (contexto finito, planejamento longo, interface em linguagem natural).
- Chip Huyen, *Agents* — https://huyenchip.com/2025/01/07/agents.html — embasa: planejamento como busca, validação de plano, reflexão, erro composto, taxonomia de falhas e métricas de eficiência.

**Sites/guias de referência**

- Página do livro de Russell e Norvig (Universidade da Califórnia em Berkeley) — https://aima.cs.berkeley.edu/ — embasa: localização dos capítulos de agentes e planejamento.
