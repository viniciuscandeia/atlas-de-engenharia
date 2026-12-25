---
assunto: ia-como-componente
topico: sistemas-de-recomendacao-e-ranqueamento
resumo: "Arquitetura em funil (candidatos, ranqueamento, reordenação), escolha entre filtragem colaborativa, por conteúdo e híbrida, partida a frio, paridade de atributos entre treino e serviço, diversidade, avaliação offline × online e ciclos de realimentação."
quando_ler: "ao projetar qualquer recurso que escolhe e ordena itens para um usuário (feed, vitrine, sugestões, próximos itens) ou ao depurar um ranking que piora com o tempo apesar de boas métricas offline"
relacionados: [ia-como-componente/08-avaliacao-de-sistemas-de-ia, ia-como-componente/10-avaliacao-online-e-feedback-em-producao, ia-como-componente/11-embeddings-e-busca-vetorial, ia-como-componente/26-ciclo-de-vida-de-modelos-de-aprendizado-de-maquina, ia-como-componente/27-serving-de-modelos-em-producao, ia-como-componente/28-drift-e-monitoramento-de-modelos, ia-como-componente/29-retreinamento-e-aprendizado-continuo, ia-como-componente/30-ia-responsavel, produto-ux-e-processo, componentes-comuns-de-produto, engenharia-de-dados-e-analitica]
---
# Sistemas de recomendação e ranqueamento

## Conceitos

**Problema.** Dado um usuário (e um contexto), escolher e ordenar poucos itens de um catálogo grande, para maximizar um objetivo de produto. É um problema de **seleção sob escassez de atenção**: o usuário vê dezenas de itens entre milhões. Diferença para busca: na busca há uma consulta explícita; aqui a "consulta" é inferida do histórico e do contexto. Relevância de busca textual está em [componentes-comuns-de-produto](../componentes-comuns-de-produto/); embeddings e busca vetorial em geral estão em [11-embeddings-e-busca-vetorial](./11-embeddings-e-busca-vetorial.md).

**Funil em estágios.** Nenhum modelo preciso consegue pontuar o catálogo inteiro dentro do orçamento de latência. A arquitetura dominante é um funil, em que cada estágio troca precisão por custo:

1. **Geração de candidatos (recuperação):** reduz milhões de itens a centenas ou milhares. Modelos baratos, geralmente vários geradores em paralelo (por similaridade com o histórico, por popularidade, por contexto, por regras, por vizinhança social). Prioriza **revocação**.
2. **Ranqueamento (pontuação):** modelo mais pesado, com muitos atributos de usuário, item e contexto, pontua apenas os candidatos. Prioriza **precisão no topo** e calibra para o objetivo de negócio.
3. **Reordenação:** aplica restrições e objetivos que o modelo de pontuação não captura: remover itens já vistos ou rejeitados, diversidade, frescor, equidade, regras de negócio, limites de exposição.

**Famílias de técnica.**

- **Filtragem colaborativa:** aprende de padrões de interação entre usuários e itens (quem consumiu o quê). Explora semelhança entre usuários e entre itens ao mesmo tempo, gera descobertas inesperadas e não exige engenharia manual de atributos. Fraqueza: sem interações não há sinal (partida a frio) e tende a favorecer itens populares.
- **Baseada em conteúdo:** compara atributos do item com o perfil do usuário. Não depende de outros usuários, escala bem por usuário e atende interesses de nicho. Fraqueza: qualidade limitada pelos atributos (muito conhecimento de domínio) e pouca capacidade de ampliar interesses.
- **Híbrida:** combina as duas, em geral usando atributos de conteúdo como entrada de um modelo que também aprende com interações.
- **Fatoração de matriz e variantes:** representam usuário e item como vetores num espaço latente de baixa dimensão; a afinidade é o produto interno. Aceitam vieses de usuário e de item, feedback implícito com pesos de confiança e efeitos temporais.
- **Modelo de duas torres:** uma rede produz o vetor do usuário/contexto a partir de atributos, outra produz o vetor do item a partir de atributos; a pontuação é o produto interno. Generaliza a fatoração de matriz, aceita atributos laterais e permite recuperação por vizinhos aproximados sobre vetores de itens pré-computados.

**Feedback explícito × implícito.** Notas e curtidas são raras e enviesadas por autosseleção. Cliques, tempo de consumo, compras e ignorados são abundantes, mas ruidosos: ausência de interação não significa rejeição, pode ser que o item nunca foi exibido. Trate sinais implícitos com pesos de confiança, não como rótulos verdadeiros.

**Superfície de decisão.** O objetivo real raramente é "clique". Otimizar clique favorece isca; tempo de consumo ponderado ou valor de longo prazo alinha melhor, mas é mais difícil de medir. A função objetivo final costuma ser uma combinação simples de previsões (probabilidade de clique, tempo esperado, probabilidade de conversão, penalidade de dano), ajustada por experimentos.

**Dois laços de tempo.** O treino e a geração de artefatos (vetores de itens, índice de vizinhos, tabelas de atributos) rodam em lote. A requisição online só consulta artefatos, monta atributos do momento e executa os estágios. A divisão offline/online é a espinha dorsal da arquitetura; serving genérico de modelos está em [27-serving-de-modelos-em-producao](./27-serving-de-modelos-em-producao.md).

**Realimentação.** O sistema decide o que o usuário vê; o usuário só interage com o que vê; os logs de interação treinam o próximo modelo. Esse laço fechado cria viés de exposição, de posição e homogeneização (seção Regras 18 a 24).

## Regras

**Arquitetura e estágios**

1. **DEVE** estruturar o sistema em funil (candidatos, pontuação, reordenação) quando o catálogo excede o que um modelo pesado pontua no orçamento de latência. Porque: custo de pontuação cresce linearmente com o número de itens e a latência da requisição é limitada.
2. **DEVERIA** usar vários geradores de candidatos complementares (similaridade, popularidade, recência, contexto) e deduplicar antes da pontuação. Porque: um único gerador impõe um teto de revocação e um viés único; o ranqueador não resgata o que a recuperação não trouxe.
3. **DEVE** medir revocação dos candidatos separadamente da qualidade do ranqueamento. Porque: erros de recuperação são invisíveis nas métricas do estágio seguinte.
4. **DEVE** manter a reordenação como estágio explícito, fora do modelo de pontuação, para filtros, diversidade e regras. Porque: regras de negócio mudam por semana, modelos por mês; acoplar as duas coisas impede alterar uma sem retreinar a outra.
5. **EVITAR** começar por modelo sofisticado. Começar com popularidade segmentada e recuperação por similaridade simples, medir, e só então adicionar pontuação aprendida. Porque: a linha de base simples é frequentemente difícil de superar e dá o ponto de comparação para todo o resto.
6. **DEVERIA** avaliar se recomendações pré-computadas em lote bastam antes de montar recuperação em tempo real. Porque: lote é mais barato, mais fácil de testar e de reverter; tempo real só vale quando contexto imediato muda muito a melhor resposta.

**Escolha de técnica e partida a frio**

7. **DEVE** tratar partida a frio de usuário e de item como requisito de projeto, com caminho próprio. Porque: ambos ocorrem sempre em produto vivo e a filtragem colaborativa pura não tem o que dizer sobre eles.
8. **DEVERIA** representar itens e usuários também por atributos (conteúdo, demografia grosseira, contexto de sessão), não só por identificador. Porque: atributos dão um vetor inicial razoável sem histórico; identificadores treinados só existem para quem esteve no treino.
9. **DEVERIA** reservar parte do tráfego a exploração controlada de itens novos (cota de exposição mínima, com registro da propensão). Porque: sem exposição, um item novo nunca acumula interações e continua frio; sem registro da propensão, os dados são inutilizáveis para correção de viés.
10. **EVITAR** impor um modelo de embedding por identificador para entidades que mudam por hora (itens efêmeros, sessões). Porque: o vetor chega tarde ao índice; use vetor derivado de atributos.

**Atributos e paridade treino/serviço**

11. **DEVE** calcular cada atributo por uma única definição compartilhada entre treino e serviço (repositório de atributos, ou biblioteca única de transformação). Porque: duas implementações divergem silenciosamente e geram desvio entre treino e serviço, o defeito mais comum e mais caro de diagnosticar.
12. **DEVE** montar os atributos de treino **como eram no instante do evento** (consulta pontual no tempo), nunca com valores atuais. Porque: usar o estado de hoje para explicar uma interação de ontem vaza informação do futuro e infla métricas offline.
13. **DEVERIA** separar atributos de consulta (calculados uma vez por requisição: histórico do usuário, contexto) de atributos de item-impressão (calculados por candidato). Porque: reduz custo por requisição e deixa claro o que pode vir de cache.
14. **DEVERIA** incluir a "idade do exemplo" (tempo entre o evento e o momento do treino) como atributo e zerá-la no serviço. Porque: modelos treinados com histórico tendem a favorecer o passado; conteúdo recente costuma ter valor desproporcional e o atributo corrige a tendência.
15. **DEVE** escolher o rótulo de treino reproduzindo o que será previsto em produção: prever a **próxima** interação a partir do passado, não uma interação aleatória retirada do meio do histórico. Porque: usar eventos posteriores como entrada vaza o futuro e ignora padrões assimétricos de consumo (série em ordem, "depois de A vem B, não o inverso").
16. **DEVERIA** limitar quantas amostras cada usuário contribui ao treino. Porque: usuários muito ativos dominam a perda e o modelo aprende o comportamento deles, não da população.
17. **EVITAR** que um atributo carregue quase literalmente o rótulo (ex.: a última consulta que levou diretamente ao item). Porque: o modelo reproduz a origem do clique em vez de aprender preferência; retire ou mascare atributos que entregam o alvo.

**Realimentação, viés e exposição**

18. **DEVE** registrar em cada log de exibição: o que foi mostrado, em que posição, com que pontuação, por qual versão de modelo e, se houve exploração, a probabilidade de exibição. Porque: sem registro de exposição não há como separar "não gostou" de "não viu" nem como corrigir viés depois.
19. **DEVE** tratar não-interação como sinal fraco e dependente da exposição. Porque: itens nunca exibidos entram no treino como negativos falsos e a política corrente se auto-confirma.
20. **DEVERIA** corrigir viés de posição (peso inverso pela probabilidade de exame da posição, ou posição como atributo de treino, removida no serviço). Porque: itens no topo recebem mais cliques por estarem no topo.
21. **DEVERIA** manter uma parcela pequena de tráfego com exibição aleatória ou aleatorizada, usada para treino de correção e para avaliação não enviesada. Porque: é a única fonte de dados livre do viés da política corrente.
22. **DEVERIA** usar ponderação pelo inverso da propensão (com versão normalizada e truncamento de pesos) em treino e avaliação contrafactual, **só** em eventos de política com sorteio registrado, em que todo item avaliado tinha probabilidade positiva de aparecer. Porque: corrige o viés de exposição; em ordem determinística a propensão é 0 ou 1 e o peso não corrige nada. O estimador puro tem variância alta quando propensões são pequenas, e a normalização e o truncamento a reduzem ao custo de algum viés.
23. **DEVE** monitorar concentração: distribuição de consumo entre itens, cobertura do catálogo, similaridade média entre usuários, diversidade por usuário. Porque: o laço fechado homogeneíza o comportamento e não aumenta a utilidade, e isso não aparece em métrica de acurácia média.
24. **EVITAR** retreinar continuamente só com dados gerados pelo sistema corrente, sem exploração nem correção. Porque: cada ciclo aumenta a homogeneização e a perda de utilidade, distribuída de forma desigual (usuários de nicho perdem mais).

**Diversidade, novidade e regras**

25. **DEVERIA** aplicar diversidade na reordenação com algoritmo explícito (seleção gulosa que penaliza semelhança com itens já escolhidos, cotas por categoria, espaçamento mínimo), com um parâmetro de troca relevância × diversidade. Porque: o ranqueador pontua itens independentemente e tende a empilhar quase-duplicados.
26. **DEVE** aplicar filtros rígidos (itens indisponíveis, proibidos, já consumidos, bloqueados pelo usuário, restrições legais) como etapa determinística pós-pontuação e também, quando barato, antes dela. Porque: modelo aprendido não garante restrições; uma violação é falha de produto, não de acurácia.
27. **DEVERIA** expressar regras de negócio como ajuste de pontuação com limites ou como cotas, não como substituição da ordem. Porque: sobrescritas totais destroem a relevância sem que ninguém perceba o custo.
28. **DEVERIA** medir o custo em relevância de cada regra (execução com e sem a regra, no mesmo tráfego). Porque: regras acumulam e ninguém as remove sem evidência.
29. **EVITAR** perseguir novidade como substituto de qualidade. Porque: itens novos têm incerteza alta; use exploração com limite de exposição e promoção por mérito observado.

**Avaliação**

30. **DEVE** avaliar como ranqueamento (métricas de topo-N como precisão, revocação, ganho acumulado normalizado), não como previsão de nota. Porque: o produto entrega listas ordenadas; erro médio de nota não prevê qualidade do topo.
31. **DEVE** montar o conjunto de teste offline respeitando o tempo (treinar no passado, testar no futuro) e não por amostragem aleatória de interações. Porque: partição aleatória vaza padrões temporais e superestima o resultado.
32. **DEVE** tratar métrica offline como filtro de candidatos a experimento, nunca como decisão de lançamento. Porque: o log foi gerado por outra política; métricas offline premiam modelos parecidos com ela e nem sempre se correlacionam com resultado online.
33. **DEVERIA** acompanhar métricas além da acurácia: cobertura, diversidade, novidade, serendipidade, concentração, e desempenho por segmento de usuário. Porque: médias escondem perdas desiguais.
34. **DEVE** decidir lançamento por experimento controlado online com métrica primária definida antes (veja [10-avaliacao-online-e-feedback-em-producao](./10-avaliacao-online-e-feedback-em-producao.md) e [produto-ux-e-processo](../produto-ux-e-processo/) para o método de experimentação). Porque: só experimento mede o efeito do sistema sobre o comportamento.
35. **DEVERIA** separar, na análise de experimento, efeito de curto prazo de efeito de longo prazo (retenção, satisfação declarada). Porque: otimizar o curto prazo pode corroer o longo.

**Latência e cache**

36. **DEVE** definir um orçamento de latência por estágio e uma resposta degradada para cada estágio que estoure (lista pré-computada, popularidade segmentada). Porque: recomendação é um recurso de conveniência; a tela tem que carregar sem ele. Mais em [20-fallback-roteamento-e-confiabilidade-de-inferencia](./20-fallback-roteamento-e-confiabilidade-de-inferencia.md).
37. **DEVERIA** pré-computar vetores de itens e o índice de vizinhos aproximados offline, e calcular só o vetor do usuário online. Porque: a parte cara é amortizada pelo lote.
38. **DEVERIA** fazer cache de listas por usuário/segmento com validade curta, invalidar ao ocorrer evento forte (compra, bloqueio, consumo) e reaplicar filtros rígidos e de exibição já vista **depois** de ler o cache. Porque: cache de lista pronta reapresenta item indisponível ou já consumido.
39. **EVITAR** cache que congela a ordem entre páginas ou sessões sem registro de exposição coerente. Porque: o item mostrado deve ser o item registrado; divergência quebra a correção de viés e a avaliação.
40. **DEVE** versionar modelo, índice e tabelas de atributos como um conjunto implantável, com reversão simultânea. Porque: índice de vetores gerado por uma versão de modelo é inválido para outra. Ver [07-versionamento-de-prompts-e-modelos](./07-versionamento-de-prompts-e-modelos.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Catálogo pequeno (centenas) e latência folgada | Pontuar o catálogo inteiro com um único modelo, filtros e reordenação depois | Funil: geradores de candidatos + ranqueamento + reordenação |
| Pouca interação, itens com bons atributos | Baseada em conteúdo, com popularidade segmentada como apoio | Filtragem colaborativa ou híbrida |
| Muita interação e itens sem atributos ricos | Filtragem colaborativa (fatoração com vieses e confiança) | Híbrida com atributos laterais |
| Usuários e itens novos com frequência, atributos disponíveis | Modelo de duas torres sobre atributos (vetor para quem nunca esteve no treino) | Fatoração por identificador mais caminho de partida a frio separado |
| Usuário novo sem nenhum dado | Popularidade por contexto (região, dispositivo, horário) + onboarding de preferências + exploração rápida | Perfil de conteúdo inicial e ajuste por poucas interações |
| Item novo sem interações | Vetor por conteúdo + cota de exposição mínima com propensão registrada | Aguardar interações só se o catálogo for estável e raro em novidades |
| Contexto imediato muda muito a melhor resposta | Recuperação e atributos em tempo real | Lote com atualização periódica, mais barato e mais fácil de testar |
| Atributo muda em segundos e influencia ranking | Atributo em tempo real servido por armazenamento de baixa latência, mesma definição do treino | Atributo em lote com validade explícita |
| Lista fica repetitiva | Reordenação com penalidade de semelhança e cotas | Aumentar geradores de candidatos antes de mexer no ranqueador |
| Regra de negócio exige posição fixa (patrocínio, obrigação legal) | Slots reservados, rotulados e fora do ranqueador, medindo o custo em relevância | Ajuste de pontuação limitado |
| Métrica offline sobe e métrica online não | Investigar vazamento de futuro, viés de exposição, rótulo diferente do objetivo; reavaliar com dados aleatorizados | Avançar para experimento |
| Concentração de consumo cresce ciclo a ciclo | Mais exploração, ponderação pela propensão, retreino com dados aleatorizados | Manter e monitorar |
| Itens atrasados (cache) reaparecem indisponíveis | Aplicar filtros rígidos depois do cache | Reduzir validade do cache |
| Equipe pequena, primeiro lançamento | Popularidade segmentada + similaridade de itens em lote + reordenação com filtros | Só evoluir após medir ganho incremental |

> Nota (posição minoritária): parte da literatura acadêmica ainda avalia por erro de previsão de nota (herança de competições de nota média). A posição dominante em produção, adotada aqui, é avaliar por ranqueamento de topo-N e por experimento online. Outra divergência: alguns autores consideram a fatoração por identificador suficiente se há dados abundantes e não veem necessidade de duas torres; para produto com partida a frio frequente, a posição dominante adotada aqui prefere modelos sobre atributos.

> Nota (posição minoritária): há quem defenda unir recuperação e pontuação num único modelo grande, sem funil. Funciona em catálogos pequenos ou com muito orçamento de inferência; no caso geral o funil continua sendo a prática.

## Checklist

**Ao planejar**
- [ ] Objetivo de produto explícito e traduzido em sinal mensurável (além do clique); sinal de dano (esconder, denunciar) incluído.
- [ ] Linha de base simples definida (popularidade segmentada) e medida antes de qualquer modelo.
- [ ] Funil definido: geradores de candidatos, ponto de corte, ranqueador, reordenação, filtros rígidos.
- [ ] Orçamento de latência por estágio e resposta degradada para cada um.
- [ ] Caminhos de partida a frio de usuário e de item descritos, com exploração e cota de exposição.
- [ ] Atributos catalogados com uma definição compartilhada entre treino e serviço e consulta pontual no tempo.
- [ ] Rótulo e partição de treino/teste respeitam o tempo; atributos que entregam o alvo identificados.
- [ ] Log de exibição planejado: item, posição, pontuação, versão, propensão, contexto.
- [ ] Parcela de tráfego aleatorizada reservada para avaliação e correção de viés.
- [ ] Métricas: topo-N offline, cobertura, diversidade, concentração, por segmento; métrica primária do experimento.
- [ ] Versões de modelo, índice e atributos tratadas como conjunto implantável.
- [ ] Política de privacidade aplicada ao histórico usado como atributo (ver [25-privacidade-e-governanca-de-dados-em-ia](./25-privacidade-e-governanca-de-dados-em-ia.md)).

**Ao revisar**
- [ ] Revocação dos candidatos medida separadamente da qualidade do ranqueamento.
- [ ] Nenhum atributo de treino usa informação posterior ao evento; teste offline é temporal.
- [ ] Comparação treino × serviço: distribuição dos atributos é equivalente (alarme de desvio).
- [ ] Itens indisponíveis, bloqueados ou já consumidos nunca chegam à tela, mesmo via cache.
- [ ] Cada regra de negócio tem dono, motivo e custo de relevância medido.
- [ ] Cobertura do catálogo, concentração e similaridade entre usuários acompanhadas ao longo dos ciclos de retreino.
- [ ] Itens novos recebem exposição mínima e a propensão é registrada.
- [ ] Degradação testada: o que a tela mostra se cada estágio falhar ou atrasar.
- [ ] Desempenho olhado por segmento (novos × antigos, nicho × massa), não só em média.
- [ ] Resultado offline nunca usado sozinho para lançar.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Métrica offline excelente e métrica online neutra ou negativa | Verificar vazamento do futuro, partição não temporal, viés de exposição; reavaliar com dados aleatorizados; só lançar via experimento |
| Mesmos itens para todos, concentração crescente | Mais geradores, exploração, ponderação pela propensão, diversidade na reordenação; monitorar cobertura |
| Modelo piora a cada retreino que usa só logs próprios | Incluir tráfego aleatorizado, corrigir exposição, limitar peso do passado recente da política |
| Atributo com valor bom no treino e vazio no serviço | Definição única de atributo; testes de paridade; consulta pontual no tempo |
| Item novo nunca aparece | Cota de exposição, vetor por conteúdo, geradores baseados em recência |
| Lista cheia de quase-duplicados | Reordenação com penalidade de semelhança; cotas por categoria |
| Regras de negócio acumuladas sobrescrevem a ordem | Ajuste limitado de pontuação; medir custo; revisar regras com dono e prazo |
| Otimizar clique e colher isca | Objetivo ponderado por consumo efetivo e sinal de dano; revisar métrica primária |
| Item indisponível reaparece na tela | Filtros rígidos depois do cache e da pontuação |
| Usuários muito ativos dominam o modelo | Limitar amostras por usuário; reponderar |
| Todos os usuários novos veem a mesma coisa por semanas | Exploração rápida, onboarding de preferências, atributos de contexto |
| Índice de vizinhos não corresponde ao modelo em produção | Versionar e implantar modelo, índice e atributos em conjunto; reversão conjunta |
| Recomendação indisponível derruba a tela | Resposta degradada pré-computada e tempo limite por estágio |
| Rótulo "não clicou" tratado como "não gostou" | Tratar como sinal fraco dependente da exposição; registrar exibições |
| Modelo único gigante pontuando todo o catálogo | Funil; recuperação barata, pontuação cara só nos candidatos |

## Exemplo agnóstico

Pseudocódigo da requisição e do ciclo de aprendizado.

```
# --- caminho online ---
func recomendar(usuario, contexto, n):
    atributos_consulta = repositorio_atributos.ler(usuario, contexto)   # mesma definição do treino

    # 1. candidatos (vários geradores, em paralelo, com tempo limite)
    c1 = indice_vizinhos.buscar(vetor_usuario(atributos_consulta), k=500)
    c2 = populares_segmentados(contexto, k=200)
    c3 = recentes_do_contexto(contexto, k=100)
    c4 = itens_novos_com_cota(k=50)                                 # exploração; entrar aqui não é ser exibido
    candidatos = deduplicar(c1 + c2 + c3 + c4)
    candidatos = filtros_rigidos(candidatos, usuario)               # indisponível, bloqueado, já visto

    # 2. pontuação
    para cada item em candidatos:
        x = juntar(atributos_consulta, atributos_item(item), contexto)
        item.p_interacao = modelo.prever(x)
        item.p_dano      = modelo_dano.prever(x)
        item.pontuacao   = item.p_interacao * valor_esperado(item) - peso_dano * item.p_dano

    # 3. reordenação
    lista = []
    restantes = cópia(candidatos)
    enquanto len(lista) < n e restantes nao vazio:                   # cada volta remove um item: sempre termina
        melhor = argmax(restantes, item.pontuacao - lambda * semelhanca_max(item, lista))  # relevância x diversidade
        restantes.remover(melhor)
        se respeita_cotas(lista, melhor): lista.adicionar(melhor)
    propensoes = nulo                                                # ordem determinística: sem propensão utilizável

    # fatia pequena e estável de usuários recebe ordem aleatória entre os melhores
    se hash(usuario, id_do_experimento) em fatia_aleatorizada (1%):
        base = primeiros K itens elegíveis, por pontuação; K > n
        lista = sortear_sem_reposicao(base, n)                       # todo item de base: n/K de ser exibido
        propensoes = n / K                                           # e 1/K por posição; com menos de K elegíveis, K = len(base)

    retornar finalizar(usuario, lista, propensoes)

# única saída, também para a lista degradada
func finalizar(usuario, lista, propensoes):
    lista = filtros_rigidos(aplicar_slots_reservados(lista), usuario)   # filtro depois dos slots; pode sair menor que n
                                                                        # slot entra em posição extra: não tira item sorteado nem muda a propensão
    registrar_exibicao(usuario, lista, posicoes, pontuacoes, versao_modelo, propensoes, origem_de_cada_item)
    retornar lista

# em estouro de tempo de qualquer estágio: finalizar(usuario, lista_pre_computada(segmento), nulo)

# --- ciclo offline ---
func treinar_e_publicar():
    eventos = log_exposicao_e_interacao(periodo)
    para cada evento:
        x = atributos_no_instante(evento.t)                 # consulta pontual no tempo; sem vazamento
        x.idade_do_exemplo = agora - evento.t               # zerado no serviço
        peso = 1                                            # log determinístico: não há propensão a inverter
        se evento.propensao != nulo:                        # só a fatia aleatorizada, sem itens de slot
            peso = 1 / max(evento.propensao, piso)          # com truncamento; também estima o efeito da posição
        rotulo = proxima_interacao_apos(evento.t)           # prever o futuro, não evento do meio
    modelo = treinar(amostras, limite_por_usuario)
    avaliar_offline(modelo, teste_posterior_no_tempo)        # topo-N, cobertura, concentração
    vetores = gerar_vetores_itens(modelo); indice = construir_indice(vetores)
    publicar_como_conjunto(modelo, indice, tabelas_atributos)  # reversão conjunta
    iniciar_experimento_online(modelo)                        # decisão de lançamento aqui
```

## Referências

**Livros**
- Falk, Kim, *Practical Recommender Systems* (Manning, 2019), capítulos sobre partida a frio, filtragem colaborativa e por conteúdo, avaliação, híbridos e learning to rank — https://www.manning.com/books/practical-recommender-systems — embasa: coleta de comportamento, famílias de técnica, problemas de escala. Página oficial aberta; texto dos capítulos não aberto: capítulos citados por conhecimento consolidado, confirmados pelas fontes abertas abaixo.
- Leskovec, Rajaraman, Ullman, *Mining of Massive Datasets*, cap. 9 (sistemas de recomendação) — (não aberto: citado por conhecimento consolidado; sites do livro e do capítulo inacessíveis) — embasa: matriz de utilidade, abordagem por conteúdo, filtragem colaborativa usuário-usuário e item-item, decomposição UV; as regras correspondentes são confirmadas por Koren et al. e Google abaixo.
- Ricci, Rokach, Shapira (eds.), *Recommender Systems Handbook* — (não aberto: citado por conhecimento consolidado; página da editora inacessível) — embasa: avaliação, diversidade, novidade e serendipidade como dimensões além da acurácia; confirmado por Chaney et al. abaixo.

**Artigos/papers**
- Covington, Adams, Sargin, *Deep Neural Networks for YouTube Recommendations* (RecSys 2016) — https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/45530.pdf (resumo em https://research.google/pubs/deep-neural-networks-for-youtube-recommendations/) — embasa: funil de dois estágios, recuperação como classificação com amostragem de negativos e busca de vizinhos aproximados, idade do exemplo, previsão de interação futura (não evento do meio), atributos demográficos para novos usuários, tempo de consumo ponderado no ranqueamento, métricas offline versus testes online não correlacionados.
- Koren, Bell, Volinsky, *Matrix Factorization Techniques for Recommender Systems* (IEEE Computer, 2009) — https://datajobs.com/data-science-repo/Recommender-Systems-%5BNetflix%5D.pdf — embasa: fatoração latente, vieses de usuário e item, feedback implícito, confiança, dinâmica temporal, partida a frio com fontes adicionais.
- Chaney, Stewart, Engelhardt, *How Algorithmic Confounding in Recommendation Systems Increases Homogeneity and Decreases Utility* (RecSys 2018) — https://arxiv.org/abs/1710.11214 (texto em https://arxiv.org/pdf/1710.11214) — embasa: ciclo de realimentação, homogeneização, perda de utilidade desigual, avaliação por topo-N, ponderação como mitigação, métricas de diversidade.
- Correção por propensão em recomendação (preprint de workshop, 2025) — https://arxiv.org/html/2509.00333v1 — embasa: viés de exposição em feedback implícito, ponderação pelo inverso da propensão, variância alta, versão normalizada, tamanho efetivo da amostra, incerteza por reamostragem.

**Blogs**
- Eugene Yan, *System Design for Discovery* — https://eugeneyan.com/writing/system-design-for-discovery/ — embasa: divisão offline/online, recuperação e ranqueamento, repositório de atributos para reduzir desvio entre treino e serviço, começar simples e avaliar se lote basta.

**Sites/guias de referência**
- Google Developers, *Recommendation Systems: Overview* — https://developers.google.com/machine-learning/recommendation/overview/types — embasa: geração de candidatos, pontuação e reordenação (frescor, diversidade, equidade).
- Google Developers, *Collaborative Filtering* — https://developers.google.com/machine-learning/recommendation/collaborative/basics — embasa: vantagens da filtragem colaborativa (semelhança simultânea, serendipidade, atributos aprendidos).
- Google Developers, *Content-based Filtering: Advantages and Disadvantages* — https://developers.google.com/machine-learning/recommendation/content-based/summary — embasa: vantagens e limites da abordagem por conteúdo.
- Google Developers, *Deep Neural Network Models* — https://developers.google.com/machine-learning/recommendation/dnn/softmax — embasa: modelo de duas torres como generalização da fatoração, atributos laterais, viés de popularidade do produto interno.
